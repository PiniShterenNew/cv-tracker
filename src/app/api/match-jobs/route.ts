import { NextRequest, NextResponse } from "next/server";
import { analyzeCv, matchJob } from "@/lib/ai-job-matcher";
import { fetchJobsForQueries } from "@/lib/apify-client";
import { mapWithConcurrency, rankTopMatches, selectJobsForAi } from "@/lib/job-matching";
import {
  buildJobSearchPlan,
  mergeJobs,
  type Workplace,
} from "@/lib/job-search-strategy";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

type CvAnalysis = Awaited<ReturnType<typeof analyzeCv>>;

function getSearchOptions(body: unknown) {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const rawOptions =
    record.searchOptions && typeof record.searchOptions === "object"
      ? (record.searchOptions as Record<string, unknown>)
      : {};
  const workplace = rawOptions.workplace;
  const rawLimit = typeof rawOptions.limit === "number" ? rawOptions.limit : 50;

  return {
    location:
      typeof rawOptions.location === "string" && rawOptions.location.trim()
        ? rawOptions.location.trim()
        : "Israel",
    workplace:
      workplace === "all" || workplace === "remote" || workplace === "hybrid" || workplace === "office"
        ? (workplace as Workplace)
        : "hybrid",
    limit: Math.max(10, Math.min(100, Math.round(rawLimit))),
  };
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const cvText =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).cvText === "string"
      ? ((body as Record<string, unknown>).cvText as string).trim()
      : "";

  if (!cvText) {
    return NextResponse.json({ error: "Body must contain a non-empty 'cvText' string" }, { status: 400 });
  }

  try {
    const cvAnalysis = await analyzeCv(cvText);
    const options = getSearchOptions(body);
    const plan = buildJobSearchPlan(cvAnalysis, options.limit);
    let jobs = await fetchJobsForQueries(plan.keywords, {
      location: options.location,
      workplace: options.workplace,
      experience: plan.experience,
      limit: options.limit,
    });

    if (jobs.length < 8 && options.workplace !== "all") {
      const fallbackJobs = await fetchJobsForQueries(plan.keywords, {
        location: options.location,
        workplace: "all",
        experience: plan.experience,
        limit: Math.max(20, Math.ceil(options.limit / 2)),
      });
      jobs = mergeJobs(jobs, fallbackJobs).slice(0, options.limit);
    }
    const filteredJobs = selectJobsForAi(jobs, cvAnalysis, plan.aiCandidateLimit);

    const matchedJobs = await mapWithConcurrency(filteredJobs, 5, async (job) => ({
      ...job,
      ...(await matchJob(job, cvAnalysis, cvText)),
    }));

    return NextResponse.json({
      cvAnalysis,
      searchOptions: options,
      stats: {
        fetched: jobs.length,
        filtered: filteredJobs.length,
        matched: matchedJobs.length,
      },
      jobs: rankTopMatches(matchedJobs, plan.minimumScore),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
