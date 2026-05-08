import { normalizeJob, type Job } from "./job-matching";

type FetchJobsOptions = {
  keywords?: string[];
  query?: string;
  location?: string;
  workplace?: "all" | "remote" | "hybrid" | "office";
  experience?: "entry" | "junior" | "mid" | "senior" | "lead";
  limit?: number;
};

const DEFAULT_KEYWORDS = ["frontend developer", "react developer", "junior frontend", "remote"];

function getWorkplaceType(workplace: FetchJobsOptions["workplace"]) {
  if (workplace === "remote") return "2";
  if (workplace === "hybrid") return "3";
  if (workplace === "office") return "1";
  return "all";
}

function getExperienceLevel(experience: FetchJobsOptions["experience"]) {
  if (experience === "entry") return "2";
  if (experience === "senior" || experience === "lead") return "4";
  return "3";
}

function buildActorInput(options: FetchJobsOptions) {
  const keywords = options.keywords?.length ? options.keywords : DEFAULT_KEYWORDS;
  const searchQuery = options.query?.trim() || keywords[0] || "frontend developer";
  const combinedQuery = keywords.join(" OR ");
  const workplace = options.workplace ?? "remote";
  const location = options.location?.trim() || (workplace === "remote" ? "Remote" : "Israel");

  return {
    searchQuery,
    location,
    maxJobs: options.limit ?? 40,
    jobType: "F",
    experienceLevel: getExperienceLevel(options.experience),
    workplaceType: getWorkplaceType(workplace),
    datePosted: "r604800",
    sortBy: "DD",
    scrapeJobDetails: true,
    queries: keywords,
    query: searchQuery,
    search: searchQuery,
    combinedQuery,
    searchTerms: keywords,
    keywords,
    remote: workplace === "remote",
    workplace,
    experience: options.experience ?? "junior",
    maxItems: options.limit ?? 40,
    rows: options.limit ?? 40,
  };
}

async function readDatasetItems(datasetId: string, token: string): Promise<unknown[]> {
  const url = new URL(`https://api.apify.com/v2/datasets/${datasetId}/items`);
  url.searchParams.set("clean", "true");
  url.searchParams.set("token", token);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to read Apify dataset (${response.status})`);
  }

  const data = (await response.json()) as unknown;
  return Array.isArray(data) ? data : [];
}

export async function fetchJobs(options: FetchJobsOptions = {}): Promise<Job[]> {
  const token = process.env.APIFY_TOKEN;
  const actorId = process.env.APIFY_ACTOR_ID;

  if (!token) throw new Error("APIFY_TOKEN environment variable is not set");
  if (!actorId) throw new Error("APIFY_ACTOR_ID environment variable is not set");

  const apiActorId = actorId.includes("/") ? actorId.replace("/", "~") : actorId;
  const runUrl = new URL(`https://api.apify.com/v2/acts/${encodeURIComponent(apiActorId)}/run-sync-get-dataset-items`);
  runUrl.searchParams.set("token", token);
  runUrl.searchParams.set("timeout", "120");
  runUrl.searchParams.set("clean", "true");

  const response = await fetch(runUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildActorInput(options)),
  });

  if (!response.ok) {
    throw new Error(`Apify actor run failed (${response.status})`);
  }

  const data = (await response.json()) as unknown;
  const rawItems =
    Array.isArray(data)
      ? data
      : data && typeof data === "object" && typeof (data as Record<string, unknown>).defaultDatasetId === "string"
        ? await readDatasetItems((data as Record<string, string>).defaultDatasetId, token)
        : [];

  return rawItems
    .map(normalizeJob)
    .filter((job): job is Job => job !== null)
    .slice(0, options.limit ?? 40);
}

export async function fetchJobsForQueries(
  queries: string[],
  options: Omit<FetchJobsOptions, "query" | "keywords"> = {}
): Promise<Job[]> {
  const uniqueQueries = Array.from(new Set(queries.map((query) => query.trim()).filter(Boolean))).slice(0, 5);
  if (uniqueQueries.length === 0) return fetchJobs(options);

  const totalLimit = options.limit ?? 40;
  const perQueryLimit = Math.max(10, Math.ceil(totalLimit / uniqueQueries.length) + 5);
  const allJobs: Job[] = [];
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < uniqueQueries.length) {
      const query = uniqueQueries[nextIndex];
      nextIndex += 1;
      const jobs = await fetchJobs({
        ...options,
        query,
        keywords: uniqueQueries,
        limit: perQueryLimit,
      });
      allJobs.push(...jobs);
    }
  }

  await Promise.all(Array.from({ length: Math.min(2, uniqueQueries.length) }, () => worker()));

  const seen = new Set<string>();
  return allJobs
    .filter((job) => {
      const key = `${job.title}|${job.company}|${job.url}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, totalLimit);
}
