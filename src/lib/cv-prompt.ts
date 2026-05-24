export function getCvPrompt(rawText: string): string {
  return `You are a structured data extraction engine. Extract candidate information from the CV text below and return ONLY a valid JSON object — no markdown, no explanation, no code fences.

The JSON must exactly match this schema:

{
  "profile": {
    "basics": {
      "name": string | null,
      "email": string | null,
      "phone": string | null,
      "location": string | null,
      "linkedin": string | null,
      "github": string | null,
      "website": string | null
    },
    "classification": {
      "domain": "frontend" | "backend" | "fullstack" | null,
      "seniority": "junior" | "mid" | "senior" | "lead" | null,
      "confidence": number  // 0-1
    },
    "skills": {
      "languages": Skill[],
      "frameworks": Skill[],
      "databases": Skill[],
      "cloud": Skill[],
      "tools": Skill[],
      "testing": Skill[],
      "concepts": Skill[]
    },
    "experience": Experience[],
    "projects": Project[],
    "education": Education[],
    "certifications": Certification[],
    "languagesSpoken": { "language": string | null, "level": string | null }[]
  },
  "analysis": {
    "strengths": string[],
    "gaps": string[],
    "notes": string[]
  }
}

Where:

Skill = {
  "name": string,              // canonical name, e.g. "TypeScript" not "TS"
  "levelScore": number,        // 0-1 estimated proficiency
  "years": number | null,      // total years of use, or null if unknown
  "recencyInMonths": number | null,  // months since last used (0 = currently used), null if unknown
  "confidence": number,        // 0-1 confidence in this skill entry
  "contextMentions": string[]  // where skill appeared: "experience", "skills", "project", "education"
}

Experience = {
  "title": string | null,
  "company": string | null,
  "location": string | null,
  "startDate": string | null,  // e.g. "Jan 2020"
  "endDate": string | null,
  "isCurrent": boolean,
  "highlights": string[],
  "technologies": string[]
}

Project = {
  "name": string | null,
  "description": string | null,
  "tech": string[],
  "highlights": string[]
}

Education = {
  "degree": string | null,
  "institution": string | null,
  "location": string | null,
  "startDate": string | null,
  "endDate": string | null,
  "details": string[]
}

Certification = {
  "name": string | null,
  "issuer": string | null,
  "date": string | null
}

Rules:
- Return ONLY the JSON object. No markdown, no prose, no code fences.
- Use canonical skill names: "TypeScript" not "TS", "JavaScript" not "JS", "PostgreSQL" not "Postgres".
- Skill categories: languages = programming languages; frameworks = libraries/frameworks; databases = DB systems; cloud = cloud platforms/services; tools = dev tools/IDEs/CI; testing = test frameworks/tools; concepts = methodologies/patterns (e.g. "REST API", "Microservices").
- levelScore: derive from years of use, seniority signals, recency, and context. 0.9+ = repeated production ownership, 0.7-0.9 = strong production use, 0.4-0.7 = practical familiarity, 0-0.4 = beginner or only mentioned.
- years: calculate from experience dates when possible. Null if not determinable.
- recencyInMonths: 0 if currently used, otherwise months since last appearance. Null if unknown.
- Experience/project skills must weigh more than skills-list mentions.
- If a skill appears only in a keyword list with no context, keep confidence below 0.55.
- Separate proved facts from likely assumptions. Never upgrade seniority, domain, or proficiency without evidence.
- Keep highlights factual, action-oriented, and based only on statements in the CV.
- For analysis.gaps, prefer useful clarification gaps such as missing level, missing recency, missing scale, missing deployment/production evidence, or missing target-role signals.
- Do NOT invent data. If information is absent, use null or [].
- For analysis.strengths: 2-4 concrete strengths visible in the CV. Write in Hebrew.
- For analysis.gaps: 2-4 potential gaps (missing common skills for the domain, short tenures, etc.). Write in Hebrew.
- For analysis.notes: 1-3 neutral observations about the profile. Write in Hebrew.
- IMPORTANT: analysis.strengths, analysis.gaps, and analysis.notes must all be written in Hebrew. Technical names (React, Node.js, TypeScript, etc.) may remain in English within the Hebrew text.

CV TEXT:
${rawText}`;
}
