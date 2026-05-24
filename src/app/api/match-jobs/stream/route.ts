import { NextRequest, NextResponse } from "next/server";
import { analyzeCv, matchJob } from "@/lib/ai-job-matcher";
import { fetchJobsForQueries } from "@/lib/apify-client";
import {
  rankTopMatches,
  selectJobsForAi,
  type Job,
  type MatchResult,
  type RankedResults,
} from "@/lib/job-matching";
import {
  buildJobSearchPlan,
  mergeJobs,
  type SearchOptions,
  type Workplace,
} from "@/lib/job-search-strategy";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

type CvAnalysis = Awaited<ReturnType<typeof analyzeCv>>;

type StreamEvent =
  | { type: "status"; step: string; message: string; detail?: string }
  | {
      type: "analysis";
      skills: string[];
      roles: string[];
      seniority: CvAnalysis["seniority"];
      domains: string[];
    }
  | {
      type: "search";
      keywords: string[];
      experience: "entry" | "junior" | "mid" | "senior" | "lead";
      location: string;
      workplace: Workplace;
      limit: number;
    }
  | { type: "stats"; fetched?: number; filtered?: number; matched?: number; totalToMatch?: number }
  | { type: "job"; matched: number; total: number; job: Job & MatchResult }
  | {
      type: "result";
      stats: { fetched: number; filtered: number; matched: number };
      jobs: RankedResults["topJobs"];
      maybeJobs: RankedResults["maybeJobs"];
    }
  | { type: "error"; message: string };

function write(controller: ReadableStreamDefaultController<Uint8Array>, event: StreamEvent) {
  controller.enqueue(new TextEncoder().encode(`${JSON.stringify(event)}\n`));
}

function log(runId: string, message: string, data?: Record<string, unknown>) {
  const suffix = data ? ` ${JSON.stringify(data)}` : "";
  console.log(`[job-search:${runId}] ${message}${suffix}`);
}

function getSearchOptions(body: unknown): SearchOptions {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const rawOptions =
    record.searchOptions && typeof record.searchOptions === "object"
      ? (record.searchOptions as Record<string, unknown>)
      : {};
  const workplace = rawOptions.workplace;
  const rawLimit = typeof rawOptions.limit === "number" ? rawOptions.limit : 50;
  const rawSeniority = rawOptions.seniorityOverride;
  const seniorityOverride =
    rawSeniority === "entry" || rawSeniority === "junior" || rawSeniority === "mid" ||
    rawSeniority === "senior" || rawSeniority === "lead"
      ? rawSeniority
      : null;

  return {
    location:
      typeof rawOptions.location === "string" && rawOptions.location.trim()
        ? rawOptions.location.trim()
        : "Israel",
    workplace:
      workplace === "all" || workplace === "remote" || workplace === "hybrid" || workplace === "office"
        ? workplace
        : "hybrid",
    limit: Math.max(10, Math.min(100, Math.round(rawLimit))),
    seniorityOverride,
  };
}

async function matchWithProgress(
  jobs: Job[],
  cvAnalysis: CvAnalysis,
  cvText: string,
  controller: ReadableStreamDefaultController<Uint8Array>,
  runId: string
) {
  const results = new Array<Job & MatchResult>();
  let nextIndex = 0;
  let completed = 0;
  const limit = Math.min(5, jobs.length);

  async function worker() {
    while (nextIndex < jobs.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;

      const job = jobs[currentIndex];
      log(runId, "matching job", {
        index: currentIndex + 1,
        total: jobs.length,
        title: job.title,
        company: job.company,
      });

      const match = await matchJob(job, cvAnalysis, cvText);
      const matchedJob = { ...job, ...match };
      results.push(matchedJob);
      completed += 1;

      log(runId, "matched job", {
        completed,
        total: jobs.length,
        score: Math.round(match.score * 100),
        title: job.title,
      });

      write(controller, {
        type: "job",
        matched: completed,
        total: jobs.length,
        job: matchedJob,
      });
    }
  }

  if (limit === 0) return results;

  await Promise.all(Array.from({ length: limit }, () => worker()));
  return results;
}

export async function POST(req: NextRequest) {
  const runId = Date.now().toString(36);
  console.log(`[job-search:${runId}] POST received`);

  let body: unknown;
  try {
    console.log(`[job-search:${runId}] reading request body`);
    const rawBody = await req.text();
    console.log(`[job-search:${runId}] request body read`, { chars: rawBody.length });
    body = JSON.parse(rawBody) as unknown;
    console.log(`[job-search:${runId}] request body parsed`);
  } catch (err) {
    console.log(`[job-search:${runId}] invalid JSON body`, {
      error: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const cvText =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).cvText === "string"
      ? ((body as Record<string, unknown>).cvText as string).trim()
      : "";

  if (!cvText) {
    console.log(`[job-search:${runId}] missing cvText`);
    return NextResponse.json({ error: "Body must contain a non-empty 'cvText' string" }, { status: 400 });
  }

  const searchOptions = getSearchOptions(body);
  log(runId, "started", { cvChars: cvText.length });
  log(runId, "search options", searchOptions);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        write(controller, {
          type: "status",
          step: "cv",
          message: "מנתח את קורות החיים",
          detail: "מחלץ כישורים, מילות חיפוש, תחומים ורמת ניסיון כדי לבנות חיפוש מדויק יותר.",
        });

        const rawCvAnalysis = await analyzeCv(cvText);
        const cvAnalysis = searchOptions.seniorityOverride
          ? { ...rawCvAnalysis, seniority: searchOptions.seniorityOverride }
          : rawCvAnalysis;

        log(runId, "cv analyzed", {
          skills: cvAnalysis.skills.slice(0, 10),
          roles: cvAnalysis.targetRoles,
          seniority: cvAnalysis.seniority,
          seniorityOverride: searchOptions.seniorityOverride ?? null,
          domains: cvAnalysis.domains,
        });

        write(controller, {
          type: "analysis",
          skills: cvAnalysis.skills.slice(0, 12),
          roles: cvAnalysis.targetRoles.slice(0, 5),
          seniority: cvAnalysis.seniority,
          domains: cvAnalysis.domains.slice(0, 6),
        });

        const plan = buildJobSearchPlan(cvAnalysis, searchOptions.limit);

        write(controller, {
          type: "search",
          keywords: plan.keywords,
          experience: plan.experience,
          location: searchOptions.location,
          workplace: searchOptions.workplace,
          limit: searchOptions.limit,
        });

        write(controller, {
          type: "status",
          step: "fetch",
          message: "מושך משרות מ-Apify",
          detail: `מחפש עד ${searchOptions.limit} משרות באזור ${searchOptions.location}, במצב ${searchOptions.workplace}.`,
        });

        log(runId, "fetching Apify jobs", { queries: plan.keywords, experience: plan.experience, ...searchOptions });
        let jobs = await fetchJobsForQueries(plan.keywords, {
          location: searchOptions.location,
          workplace: searchOptions.workplace,
          experience: plan.experience,
          limit: searchOptions.limit,
        });

        if (jobs.length < 8 && searchOptions.workplace !== "all") {
          write(controller, {
            type: "status",
            step: "fallback",
            message: "מרחיב את החיפוש",
            detail: "נמצאו מעט משרות, לכן מריץ ניסיון נוסף באותו אזור עם כל סוגי העבודה.",
          });
          log(runId, "fallback Apify search", {
            reason: "few jobs",
            currentJobs: jobs.length,
            location: searchOptions.location,
            workplace: "all",
          });
          const fallbackJobs = await fetchJobsForQueries(plan.keywords, {
            location: searchOptions.location,
            workplace: "all",
            experience: plan.experience,
            limit: Math.max(20, Math.ceil(searchOptions.limit / 2)),
          });
          jobs = mergeJobs(jobs, fallbackJobs).slice(0, searchOptions.limit);
          log(runId, "fallback merged jobs", { fetched: jobs.length });
        }

        log(runId, "Apify returned jobs", { fetched: jobs.length });
        write(controller, { type: "stats", fetched: jobs.length });

        write(controller, {
          type: "status",
          step: "filter",
          message: "מסנן משרות לפני AI",
          detail: "מסיר כפילויות ומשרות לא רלוונטיות כדי לחסוך זמן ועלויות התאמה.",
        });

        const filteredJobs = selectJobsForAi(jobs, cvAnalysis, plan.aiCandidateLimit);
        log(runId, "ranked candidate jobs", {
          fetched: jobs.length,
          selected: filteredJobs.length,
          topRelevance: filteredJobs.slice(0, 5).map((job) => ({
            title: job.title,
            score: job.relevanceScore,
            signals: job.relevanceSignals,
          })),
        });
        write(controller, {
          type: "stats",
          fetched: jobs.length,
          filtered: filteredJobs.length,
          totalToMatch: filteredJobs.length,
        });

        write(controller, {
          type: "status",
          step: "match",
          message: "מריץ התאמת AI",
          detail: `בודק ${filteredJobs.length} משרות מול קורות החיים, עד 5 בדיקות במקביל.`,
        });

        const matchedJobs = await matchWithProgress(filteredJobs, cvAnalysis, cvText, controller, runId);
        const { topJobs, maybeJobs } = rankTopMatches(matchedJobs, plan.minimumScore);
        log(runId, "finished", {
          fetched: jobs.length,
          filtered: filteredJobs.length,
          matched: matchedJobs.length,
          topResults: topJobs.length,
          maybeResults: maybeJobs.length,
        });

        write(controller, {
          type: "result",
          stats: {
            fetched: jobs.length,
            filtered: filteredJobs.length,
            matched: matchedJobs.length,
          },
          jobs: topJobs,
          maybeJobs,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        log(runId, "failed", { error: message });
        write(controller, { type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
