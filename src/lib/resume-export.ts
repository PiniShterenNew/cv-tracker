import type { CandidateProfile, Experience, Project, SkillCategory } from "./candidate-profile";
import { SKILL_CATEGORIES } from "./candidate-profile";
import type { Job, MatchResult } from "./job-matching";

type ResumeJob = Job & MatchResult;

const CATEGORY_LABELS: Record<SkillCategory, string> = {
  languages: "Languages",
  frameworks: "Frameworks",
  databases: "Databases",
  cloud: "Cloud",
  tools: "Tools",
  testing: "Testing",
  concepts: "Concepts",
};

function escapeHtml(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDates(start: string | null, end: string | null, isCurrent?: boolean): string {
  const endText = isCurrent ? "Present" : end;
  return [start, endText].filter(Boolean).join(" - ");
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, " ");
}

function getAllSkills(profile: CandidateProfile) {
  return SKILL_CATEGORIES.flatMap((category) =>
    profile.profile.skills[category]
      .filter((skill) => skill.name)
      .map((skill) => ({ ...skill, name: skill.name as string, category }))
  );
}

function getJobTerms(job?: ResumeJob): string[] {
  if (!job) return [];
  const text = normalize(
    [
      job.title,
      job.company,
      job.description,
      ...job.fit.requirements.map((item) => item.requirement),
    ].join(" ")
  );
  return Array.from(new Set(text.split(/\s+/).filter((term) => term.length > 2)));
}

function skillAppearsInJob(skillName: string, job?: ResumeJob): boolean {
  if (!job) return false;
  const jobText = normalize(`${job.title} ${job.description}`);
  return jobText.includes(normalize(skillName));
}

function getMatchedRequirements(job?: ResumeJob): string[] {
  if (!job) return [];
  return job.fit.requirements
    .filter((item) => item.status === "match" || item.status === "partial")
    .map((item) => item.requirement)
    .slice(0, 5);
}

function rankHighlights(highlights: string[], jobTerms: string[]): string[] {
  return [...highlights]
    .sort((a, b) => {
      const aScore = jobTerms.filter((term) => normalize(a).includes(term)).length;
      const bScore = jobTerms.filter((term) => normalize(b).includes(term)).length;
      return bScore - aScore;
    })
    .slice(0, 5);
}

function renderContact(profile: CandidateProfile): string {
  const { basics } = profile.profile;
  const items = [
    basics.email,
    basics.phone,
    basics.location,
    basics.linkedin,
    basics.github,
    basics.website,
  ].filter(Boolean);

  return items.map((item) => `<span>${escapeHtml(item)}</span>`).join("<span>|</span>");
}

function renderSummary(profile: CandidateProfile, job?: ResumeJob): string {
  const { classification } = profile.profile;
  const role = [classification.seniority, classification.domain].filter(Boolean).join(" ");
  const strengths = job?.fit.strengths.length
    ? job.fit.strengths
    : profile.analysis.strengths.slice(0, 3);
  const summary = [
    role ? `${role} developer` : "Software developer",
    ...strengths,
  ]
    .filter(Boolean)
    .slice(0, 4)
    .join(". ");

  return `<section><h2>Profile</h2><p>${escapeHtml(summary)}.</p></section>`;
}

function renderTargetFit(job?: ResumeJob): string {
  const requirements = getMatchedRequirements(job);
  if (!job || requirements.length === 0) return "";
  return `<section class="fit">
    <h2>Role Fit</h2>
    <ul>${requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
  </section>`;
}

function renderSkills(profile: CandidateProfile, job?: ResumeJob): string {
  const skills = getAllSkills(profile);
  const matched = skills.filter((skill) => skillAppearsInJob(skill.name, job));
  const fallback = skills.sort((a, b) => b.levelScore - a.levelScore).slice(0, 24);
  const primarySkills = (matched.length > 0 ? matched : fallback).slice(0, 28);
  const grouped = SKILL_CATEGORIES.map((category) => {
    const names = primarySkills
      .filter((skill) => skill.category === category)
      .sort((a, b) => b.levelScore - a.levelScore)
      .map((skill) => skill.name);
    if (names.length === 0) return "";
    return `<p><strong>${CATEGORY_LABELS[category]}:</strong> ${escapeHtml(names.join(", "))}</p>`;
  }).join("");

  return grouped ? `<section><h2>${job ? "Relevant Skills" : "Skills"}</h2>${grouped}</section>` : "";
}

function renderExperienceItem(item: Experience, jobTerms: string[]): string {
  const title = [item.title, item.company].filter(Boolean).join(" | ");
  const dates = formatDates(item.startDate, item.endDate, item.isCurrent);
  const highlights = rankHighlights(item.highlights, jobTerms);
  const tech = item.technologies.length ? `<p class="meta">Tech: ${escapeHtml(item.technologies.join(", "))}</p>` : "";

  return `<article>
    <div class="row">
      <h3>${escapeHtml(title || "Experience")}</h3>
      <span>${escapeHtml(dates)}</span>
    </div>
    ${item.location ? `<p class="meta">${escapeHtml(item.location)}</p>` : ""}
    ${tech}
    <ul>${highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("")}</ul>
  </article>`;
}

function renderProjects(projects: Project[], jobTerms: string[]): string {
  const ranked = [...projects]
    .sort((a, b) => {
      const aText = normalize([a.name, a.description, ...a.tech, ...a.highlights].join(" "));
      const bText = normalize([b.name, b.description, ...b.tech, ...b.highlights].join(" "));
      const aScore = jobTerms.filter((term) => aText.includes(term)).length;
      const bScore = jobTerms.filter((term) => bText.includes(term)).length;
      return bScore - aScore;
    })
    .slice(0, 3);

  if (ranked.length === 0) return "";

  return `<section><h2>Projects</h2>${ranked
    .map(
      (project) => `<article>
        <h3>${escapeHtml(project.name ?? "Project")}</h3>
        ${project.description ? `<p>${escapeHtml(project.description)}</p>` : ""}
        ${project.tech.length ? `<p class="meta">Tech: ${escapeHtml(project.tech.join(", "))}</p>` : ""}
      </article>`
    )
    .join("")}</section>`;
}

function renderEducation(profile: CandidateProfile): string {
  const { education, certifications } = profile.profile;
  if (education.length === 0 && certifications.length === 0) return "";

  return `<section><h2>Education & Certifications</h2>
    ${education
      .map((item) => {
        const title = [item.degree, item.institution].filter(Boolean).join(" | ");
        return `<p><strong>${escapeHtml(title || "Education")}</strong>${formatDates(
          item.startDate,
          item.endDate
        )
          ? `, ${escapeHtml(formatDates(item.startDate, item.endDate))}`
          : ""}</p>`;
      })
      .join("")}
    ${certifications
      .map((item) => `<p><strong>${escapeHtml(item.name ?? "Certification")}</strong>${item.issuer ? `, ${escapeHtml(item.issuer)}` : ""}</p>`)
      .join("")}
  </section>`;
}

function buildResumeHtml(profile: CandidateProfile, job?: ResumeJob): string {
  const { basics, experience, projects } = profile.profile;
  const jobTerms = getJobTerms(job);
  const title = job
    ? `${basics.name ?? "Candidate"} - tailored for ${job.title}`
    : `${basics.name ?? "Candidate"} - resume`;
  const target = job
    ? `<div class="target"><strong>Target role:</strong> ${escapeHtml(job.title)} at ${escapeHtml(
        job.company
      )} | Evidence-based match ${Math.round(job.score * 100)}%</div>`
    : "";

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: #111827;
      background: #e0f2fe;
      font-family: Arial, Helvetica, sans-serif;
      line-height: 1.42;
    }
    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      background: #ffffff;
      padding: 18mm;
      box-shadow: 0 20px 60px rgba(12, 74, 110, 0.18);
    }
    header {
      border-bottom: 3px solid #0369a1;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    h1 {
      margin: 0;
      font-size: 30px;
      line-height: 1.1;
      letter-spacing: 0;
    }
    .contact {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 10px;
      margin-top: 8px;
      color: #475569;
      font-size: 11px;
    }
    .target {
      margin-top: 12px;
      padding: 8px 10px;
      border-left: 4px solid #22c55e;
      background: #f0f9ff;
      color: #0c4a6e;
      font-size: 12px;
    }
    section {
      margin: 0 0 16px;
      break-inside: avoid;
    }
    h2 {
      margin: 0 0 8px;
      color: #0369a1;
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 5px;
    }
    h3 {
      margin: 0;
      font-size: 14px;
      color: #111827;
    }
    p {
      margin: 4px 0;
      font-size: 12px;
    }
    .meta,
    .row span {
      color: #64748b;
      font-size: 11px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      align-items: baseline;
    }
    article {
      margin-bottom: 10px;
    }
    ul {
      margin: 6px 0 0 18px;
      padding: 0;
    }
    li {
      margin: 3px 0;
      font-size: 12px;
    }
    .fit {
      border: 1px solid #bae6fd;
      background: #f0f9ff;
      padding: 10px 12px;
    }
    .fit ul {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 18px;
    }
    .actions {
      position: sticky;
      top: 0;
      display: flex;
      justify-content: center;
      gap: 8px;
      padding: 10px;
      background: #0f172a;
    }
    button {
      border: 0;
      border-radius: 6px;
      background: #22c55e;
      color: #052e16;
      cursor: pointer;
      font-weight: 700;
      padding: 9px 14px;
    }
    @media print {
      body { background: #ffffff; }
      .page { width: auto; min-height: auto; padding: 0; box-shadow: none; }
      .actions { display: none; }
    }
  </style>
</head>
<body>
  <div class="actions"><button onclick="window.print()">Save as PDF</button></div>
  <main class="page">
    <header>
      <h1>${escapeHtml(basics.name ?? "Candidate")}</h1>
      <div class="contact">${renderContact(profile)}</div>
    ${target}
    </header>
    ${renderSummary(profile, job)}
    ${renderTargetFit(job)}
    ${renderSkills(profile, job)}
    <section>
      <h2>Experience</h2>
      ${experience.map((item) => renderExperienceItem(item, jobTerms)).join("")}
    </section>
    ${renderProjects(projects, jobTerms)}
    ${renderEducation(profile)}
  </main>
  <script>
    window.addEventListener("load", () => setTimeout(() => window.print(), 250));
  </script>
</body>
</html>`;
}

export function downloadProfilePdf(profile: CandidateProfile, job?: ResumeJob): void {
  const printWindow = window.open("", "_blank", "width=920,height=1100");
  if (!printWindow) {
    throw new Error("The browser blocked the PDF window. Allow popups and try again.");
  }

  printWindow.document.open();
  printWindow.document.write(buildResumeHtml(profile, job));
  printWindow.document.close();
}
