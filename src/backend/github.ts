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
