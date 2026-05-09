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
  let points = 10;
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
