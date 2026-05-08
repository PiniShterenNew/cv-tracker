# CV Tracker — Project Guide for Claude

## What this project is

A **Next.js 14 CV parser** — user uploads a PDF resume, the server extracts text via `pdf-parse`, a pure-regex TypeScript parser structures the data, and the UI shows the result in a visual card view or raw JSON. No AI/LLM in the pipeline.

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript strict |
| Styling | Tailwind CSS v3 + custom CSS utilities in `globals.css` |
| Icons | lucide-react |
| PDF extraction | pdf-parse (server-only, used in API route) |
| Font | Plus Jakarta Sans (Google Fonts) |

## Folder structure

```
src/
  app/
    page.tsx               — root page, holds CvData state
    layout.tsx             — metadata + font import
    globals.css            — CSS variables, .glass, .glass-hover, .glow-accent utilities
    api/parse-cv/route.ts  — POST endpoint: receives PDF, returns CvData JSON
  features/
    cv-upload/CvUpload.tsx — drag-and-drop upload widget (idle/loading/error states)
    cv-result/
      CvResult.tsx         — tab switcher (Visual | JSON)
      CvVisual.tsx         — structured card layout of parsed data
      CvJson.tsx           — syntax-highlighted JSON with copy button
  lib/
    cv-parser.ts           — all parsing logic; exports CvData type and parseCvText()
```

## Key type — CvData (`src/lib/cv-parser.ts`)

```ts
interface CvData {
  name: string | null
  headline: string | null           // short role/title line, e.g. "Frontend Engineer"
  contact: {
    email, phone, location, linkedin, github, website  // all string | null
  }
  summary: string | null
  skills: string[]
  experience: ExperienceEntry[]     // { title, company, location, startDate, endDate, isCurrent, highlights[] }
  education: EducationEntry[]       // { degree, institution, location, startDate, endDate, details[] }
  projects: ProjectEntry[]          // { name, description, highlights[], tech[] }
  certifications: CertificationEntry[] // { name, issuer, date }
  languages: LanguageEntry[]        // { language, level }
}
```

No `rawText`. Dates are split into `startDate`/`endDate` text strings + `isCurrent: boolean`.

## Parser architecture (`cv-parser.ts`)

The parser is **purely regex-based** — no external NLP. Key design points:

- `parseCvText(text)` is the single entry point
- Section detection via `SECTION_HEADERS` registry (Hebrew + English keywords)
- `getSectionLines()` handles two PDF layouts:
  - **Layout A** (normal): HEADER → content → NEXT_HEADER
  - **Layout B** (inverted): content → HEADER → more content
- `SKILL_LINE_RE` detects labeled skill table rows (e.g. `Frontend React, Vue, ...`)
- `DATE_RE` is the anchor for detecting job entries and education entries
- `normalizeSpacedHeader()` collapses spaced caps like `C O R E  S K I L L S`

When extending parsing: add new keywords to `SECTION_HEADERS`, or add a new extractor function following the `extract*` naming pattern.

## UI design system

Dark glassmorphism theme:
- Background: `#020617` (near-black)
- Accent: `#22C55E` (green-500)
- Cards use `.glass` utility (semi-transparent + blur + border)
- Hover states use `.glass-hover`
- Accent text glow via `.glow-accent`
- All UI is dark-only — no light mode toggle exists

## API contract

`POST /api/parse-cv`
- Body: `multipart/form-data` with `file` field (PDF only)
- Returns: `CvData` JSON (200) or `{ error: string }` (400/422)

## Development commands

```bash
npm run dev    # start dev server on http://localhost:3000
npm run build  # production build
```

## What does NOT exist yet (as of 2026-05-06)

- No database / persistence — everything is in-memory React state
- No authentication
- No tests
- No AI scoring or analysis of the parsed CV
- No export to other formats (Word, plain text, etc.)
- No history of previously parsed CVs
- No git repository initialized yet

## Conventions to follow

- Keep `cv-parser.ts` pure — no imports, no async, no side effects
- Parser changes must not break the `CvData` interface shape (components depend on it)
- New UI components go in `src/features/<feature>/ComponentName.tsx`
- New API routes go in `src/app/api/<route>/route.ts`
- Use `lucide-react` for all icons (already installed)
- Tailwind classes only — do not add inline styles or new CSS files unless extending `globals.css`
- No `console.log` left in production code
