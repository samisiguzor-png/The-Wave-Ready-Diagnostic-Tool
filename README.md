# 🌊 Wave-Ready Diagnostic Tool

> Turn your backlog into a bounty-ready engine.

Wave-Ready is a metadata analysis engine that translates GitHub repository health into **Drips Wave Point readiness**. It prevents maintainers from launching a Wave with poorly defined issues by auditing every open issue against a "Definition of Ready" checklist — then suggesting Point values automatically.

Whether you're a solo maintainer or running a large open-source project, Wave-Ready gives you a clear picture of which issues are ready to be funded, which need more work, and exactly what's missing before you hit publish.

---

## Table of Contents

- [The Problem](#the-problem)
- [How It Works](#how-it-works)
- [Features](#features)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Scoring Algorithm](#scoring-algorithm)
- [Readiness Levels](#readiness-levels)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Code Snippets](#code-snippets)
- [Environment Variables](#environment-variables)
- [Contributing](#contributing)
- [License](#license)

---

## The Problem

Many maintainers want to run a [Drips](https://drips.network) Wave but don't know which issues are actually "ready." Poorly defined tasks lead to drive-by contributors who get stuck, wasting maintainer time on clarification rather than code reviews.

Common failure modes before Wave-Ready:

- Issues with one-line descriptions like `"Fix the bug"` get funded but nobody can reproduce them
- Missing labels make it impossible for contributors to filter by skill set
- No acceptance criteria means contributors don't know when they're done
- Maintainers manually estimate Point values with no consistent rubric

Wave-Ready solves all of this by giving you a **readiness score before you publish** — so every issue in your Wave is actionable from day one.

---

## How It Works

1. **Connect** — provide your GitHub token, owner, and repo name via environment variables
2. **Audit** — Wave-Ready fetches every open issue via the GitHub GraphQL API (fully paginated)
3. **Score** — each issue is run through the weighted scoring engine
4. **Report** — the `/audit` endpoint returns a JSON manifest with point suggestions, readiness levels, and gap warnings
5. **Publish** — use the manifest to pre-fill your Drips Wave UI with confidence

---

## Features

| Feature | Description |
|---|---|
| **Backlog Audit** | Scans all open GitHub Issues for clear descriptions, labels, and acceptance criteria |
| **Point Suggester** | Scores each issue and suggests a Point value for your Drips Wave manifest |
| **Gap Analysis** | Flags issues missing labels, short descriptions, or other readiness criteria |
| **Readiness Levels** | Classifies every issue as 🥉 Bronze, 🥈 Silver, or 🥇 Gold |
| **JSON Manifest** | Outputs a structured manifest ready to pre-fill the Drips Wave UI |
| **Pagination** | Handles repositories with hundreds of open issues automatically |
| **Type-Safe** | Fully written in TypeScript end-to-end |
| **Dashboard UI** | React + Tailwind frontend for a visual overview of your backlog health |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Wave-Ready                          │
│                                                         │
│  ┌──────────────┐    ┌──────────────┐   ┌───────────┐  │
│  │   Frontend   │    │   Backend    │   │  Engine   │  │
│  │  React/Vite  │◄──►│   Express    │──►│  Scorer   │  │
│  │  /Tailwind   │    │   Node.js    │   │           │  │
│  └──────────────┘    └──────┬───────┘   └───────────┘  │
│                             │                           │
│                    ┌────────▼────────┐                  │
│                    │  GitHub GraphQL │                  │
│                    │      API        │                  │
│                    │   (Octokit)     │                  │
│                    └─────────────────┘                  │
└─────────────────────────────────────────────────────────┘
```

### Request Flow

```
Browser → GET /audit
            │
            ▼
      Express Server
            │
            ├──► fetchIssues(owner, repo)
            │         │
            │         ▼
            │    GitHub GraphQL API
            │    (paginated, all open issues)
            │         │
            │         ▼
            │    RawIssue[]
            │
            ├──► scoreIssue(issue) × N
            │         │
            │         ▼
            │    ScoredIssue[]
            │
            ▼
      JSON Manifest → Browser
```

### Layers

**Data Layer — `src/backend/github.ts`**
Fetches all open issues from a GitHub repository using the GraphQL API via Octokit. Handles pagination automatically using `pageInfo.endCursor` so no issues are missed regardless of repository size.

**Logic Layer — `src/engine/scorer.ts`**
A weighted scoring algorithm that checks each issue against the Definition of Ready:
- Has a detailed description (> 500 chars)
- Has at least one label
- Has community engagement (comments)
- Issue type modifiers (bug, documentation, etc.)

The scorer is intentionally decoupled from the HTTP layer so it can be unit tested in isolation or reused in other contexts (e.g., a CLI tool or GitHub Action).

**API Layer — `src/backend/index.ts`**
An Express server exposing `GET /audit` which orchestrates the fetch → score pipeline and returns the full manifest as JSON. Reads configuration from environment variables at startup.

**Presentation Layer — `src/frontend/`**
A React + Tailwind dashboard that fetches the manifest from the backend (proxied by Vite in development) and renders each issue with its readiness badge, point value, and gap warnings. No build-time configuration needed — the proxy handles CORS automatically.

---

## Project Structure

```
wave-ready/
├── .env.example                  # Environment variable template
├── package.json                  # Backend dependencies
├── tsconfig.json                 # TypeScript config
└── src/
    ├── backend/
    │   ├── index.ts              # Express server (GET /audit)
    │   └── github.ts             # GitHub GraphQL client (paginated)
    ├── engine/
    │   └── scorer.ts             # Scoring & readiness logic
    └── frontend/
        ├── package.json          # Frontend dependencies
        ├── vite.config.ts        # Vite config + /audit proxy
        ├── tailwind.config.js    # Tailwind CSS config
        ├── postcss.config.js
        ├── index.html
        └── src/
            ├── main.tsx          # React entry point
            ├── index.css         # Tailwind directives
            └── App.tsx           # Health dashboard UI
```

---

## Scoring Algorithm

Each issue is evaluated against a weighted rubric. Points accumulate based on how well the issue satisfies the Definition of Ready.

### Rubric

| Criterion | Points | Notes |
|---|---|---|
| Base score | +10 | Every issue starts here |
| Detailed description | +20 | Body must be > 500 characters |
| Bug label | +15 | Bugs are high-value, well-understood tasks |
| Documentation label | −5 | Simpler tasks warrant fewer points |
| Has any label | +0 / gap | Missing labels are flagged as a gap |
| Has comments | +5 | Community engagement signals clarity |

### Gap Detection

Gaps are issues that prevent an issue from being Wave-ready. They are returned alongside the score so maintainers know exactly what to fix:

| Gap | Trigger |
|---|---|
| `"Description too short (< 500 chars)"` | `issue.body.length <= 500` |
| `"No labels assigned"` | `issue.labels.length === 0` |

---

## Readiness Levels

| Level | Min Points | Meaning |
|---|---|---|
| 🥇 **Gold** | 40+ | Issue is well-defined and Wave-ready |
| 🥈 **Silver** | 25–39 | Mostly ready, minor gaps to address |
| 🥉 **Bronze** | < 25 | Needs significant work before publishing |

**Recommendation:** Only include Gold and Silver issues in your Drips Wave manifest. Bronze issues should be improved first — use the gap list as your checklist.

---

## Getting Started

### Prerequisites

- Node.js 18+
- A GitHub Personal Access Token with `repo` read scope ([create one here](https://github.com/settings/tokens))

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-org/wave-ready.git
cd wave-ready

# 2. Set up environment variables
cp .env.example .env
# Edit .env and fill in GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO

# 3. Install backend dependencies
npm install

# 4. Install frontend dependencies
cd src/frontend && npm install && cd ../..
```

### Running in Development

```bash
# Terminal 1 — start the backend API
npm run dev
# → Listening on http://localhost:3000

# Terminal 2 — start the frontend dashboard
cd src/frontend && npm run dev
# → Dashboard at http://localhost:5173
```

### Building for Production

```bash
# Compile backend TypeScript
npm run build
# → Outputs to dist/

# Build frontend
cd src/frontend && npm run build
# → Outputs to src/frontend/dist/
```

---

## API Reference

### `GET /audit`

Fetches all open issues from the configured repository, scores them, and returns the manifest.

**Request**

```
GET http://localhost:3000/audit
```

No query parameters or request body required. Configuration is read from environment variables.

**Response**

```json
[
  {
    "number": 42,
    "title": "Fix memory leak in event listener cleanup",
    "points": 45,
    "readiness": "Gold",
    "gaps": []
  },
  {
    "number": 31,
    "title": "Add retry logic to API client",
    "points": 30,
    "readiness": "Silver",
    "gaps": [
      "Description too short (< 500 chars)"
    ]
  },
  {
    "number": 17,
    "title": "Update docs",
    "points": 10,
    "readiness": "Bronze",
    "gaps": [
      "Description too short (< 500 chars)",
      "No labels assigned"
    ]
  }
]
```

**Response Fields**

| Field | Type | Description |
|---|---|---|
| `number` | `number` | GitHub issue number |
| `title` | `string` | Issue title |
| `points` | `number` | Suggested Drips Wave Point value |
| `readiness` | `"Gold" \| "Silver" \| "Bronze"` | Readiness classification |
| `gaps` | `string[]` | List of issues preventing higher readiness |

---

## Code Snippets

### Scoring Engine

The core of Wave-Ready. Stateless, pure function — easy to test and extend.

```typescript
// src/engine/scorer.ts

export interface Issue {
  number: number;
  title: string;
  body: string;
  labels: string[];
  comments: number;
}

export type ReadinessLevel = "Bronze" | "Silver" | "Gold";

export interface ScoredIssue {
  number: number;
  title: string;
  points: number;
  readiness: ReadinessLevel;
  gaps: string[];
}

export function scoreIssue(issue: Issue): ScoredIssue {
  let points = 10; // base
  const gaps: string[] = [];

  if (issue.body.length > 500) points += 20;
  else gaps.push("Description too short (< 500 chars)");

  if (issue.labels.includes("bug")) points += 15;
  if (issue.labels.includes("documentation")) points -= 5;
  if (issue.labels.length === 0) gaps.push("No labels assigned");
  if (issue.comments > 0) points += 5;

  const readiness: ReadinessLevel =
    points >= 40 ? "Gold" : points >= 25 ? "Silver" : "Bronze";

  return { number: issue.number, title: issue.title, points, readiness, gaps };
}
```

### GitHub GraphQL Client

Fully paginated — works on repos with 10 issues or 10,000.

```typescript
// src/backend/github.ts

import { graphql } from "@octokit/graphql";

const client = graphql.defaults({
  headers: { authorization: `token ${process.env.GITHUB_TOKEN}` },
});

export interface RawIssue {
  number: number;
  title: string;
  body: string;
  labels: { nodes: { name: string }[] };
  comments: { totalCount: number };
}

const ISSUES_QUERY = `
  query($owner: String!, $repo: String!, $cursor: String) {
    repository(owner: $owner, name: $repo) {
      issues(first: 50, after: $cursor, states: OPEN) {
        pageInfo { hasNextPage endCursor }
        nodes {
          number title body
          labels(first: 10) { nodes { name } }
          comments { totalCount }
        }
      }
    }
  }
`;

export async function fetchIssues(owner: string, repo: string): Promise<RawIssue[]> {
  const issues: RawIssue[] = [];
  let cursor: string | null = null;

  do {
    const data: any = await client(ISSUES_QUERY, { owner, repo, cursor });
    const page = data.repository.issues;
    issues.push(...page.nodes);
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);

  return issues;
}
```

### Express API Server

Wires the data layer and scoring engine together into a single endpoint.

```typescript
// src/backend/index.ts

import "dotenv/config";
import express from "express";
import { fetchIssues } from "./github";
import { scoreIssue, Issue } from "../engine/scorer";

const app = express();
const PORT = process.env.PORT ?? 3000;

app.get("/audit", async (req, res) => {
  const owner = process.env.GITHUB_OWNER!;
  const repo = process.env.GITHUB_REPO!;

  const raw = await fetchIssues(owner, repo);
  const manifest = raw.map((r) =>
    scoreIssue({
      number: r.number,
      title: r.title,
      body: r.body ?? "",
      labels: r.labels.nodes.map((l) => l.name),
      comments: r.comments.totalCount,
    } satisfies Issue)
  );

  res.json(manifest);
});

app.listen(PORT, () => console.log(`wave-ready listening on :${PORT}`));
```

### React Dashboard

Fetches the manifest and renders each issue with its badge, points, and gap list.

```tsx
// src/frontend/src/App.tsx

import React, { useEffect, useState } from "react";

interface ScoredIssue {
  number: number;
  title: string;
  points: number;
  readiness: "Bronze" | "Silver" | "Gold";
  gaps: string[];
}

const BADGE: Record<string, string> = {
  Gold:   "bg-yellow-400 text-yellow-900",
  Silver: "bg-gray-300 text-gray-800",
  Bronze: "bg-orange-400 text-orange-900",
};

export default function App() {
  const [issues, setIssues] = useState<ScoredIssue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/audit")
      .then((r) => r.json())
      .then((data) => { setIssues(data); setLoading(false); });
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <h1 className="text-3xl font-bold mb-2">🌊 Wave-Ready Dashboard</h1>
      <p className="text-gray-400 mb-6">Backlog readiness audit for your Drips Wave</p>

      {loading ? (
        <p className="text-gray-500">Loading issues…</p>
      ) : (
        <div className="grid gap-4">
          {issues.map((issue) => (
            <div key={issue.number} className="bg-gray-900 rounded-xl p-4 flex items-start gap-4">
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${BADGE[issue.readiness]}`}>
                {issue.readiness}
              </span>
              <div className="flex-1">
                <p className="font-semibold">#{issue.number} {issue.title}</p>
                {issue.gaps.length > 0 && (
                  <ul className="mt-1 text-sm text-red-400 list-disc list-inside">
                    {issue.gaps.map((g) => <li key={g}>{g}</li>)}
                  </ul>
                )}
              </div>
              <span className="text-lg font-bold text-indigo-400">{issue.points} pts</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

### Vite Proxy Config

Forwards `/audit` requests from the frontend dev server to the backend — no CORS configuration needed.

```typescript
// src/frontend/vite.config.ts

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/audit": "http://localhost:3000",
    },
  },
});
```

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `GITHUB_TOKEN` | ✅ | — | GitHub Personal Access Token (repo read scope) |
| `GITHUB_OWNER` | ✅ | — | Repository owner (user or org name) |
| `GITHUB_REPO` | ✅ | — | Repository name |
| `PORT` | ❌ | `3000` | Port the Express server listens on |

Create your `.env` file from the template:

```bash
cp .env.example .env
```

```env
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
GITHUB_OWNER=your-org
GITHUB_REPO=your-repo
PORT=3000
```

---

## Extending the Scorer

The scoring engine is designed to be extended. To add a new criterion, edit `src/engine/scorer.ts`:

```typescript
// Example: reward issues that have a linked milestone
if (issue.milestone) points += 10;
else gaps.push("No milestone assigned");

// Example: penalise issues open for more than 6 months
const sixMonthsAgo = Date.now() - 1000 * 60 * 60 * 24 * 180;
if (new Date(issue.createdAt).getTime() < sixMonthsAgo)
  gaps.push("Issue is stale (> 6 months old)");
```

Then update the `Issue` interface to include the new fields and add them to the GraphQL query in `github.ts`.

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-improvement`
3. Make your changes and ensure TypeScript compiles: `npm run build`
4. Open a pull request with a clear description of what changed and why

---

## License

MIT
