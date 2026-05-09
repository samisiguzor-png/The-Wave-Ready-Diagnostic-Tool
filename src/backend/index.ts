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
