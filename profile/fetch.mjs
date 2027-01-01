import { mkdir, writeFile } from "node:fs/promises";
import { readFile } from "node:fs/promises";

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("GITHUB_TOKEN is not set; skipping GitHub data fetch.");
  process.exit(0);
}

const config = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8"));
const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: UPDATED_AT, direction: DESC}) {
      totalCount
      nodes {
        name
        stargazerCount
        url
        primaryLanguage { name color }
        languages(first: 20, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday } }
      }
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
    }
  }
}`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "github-profile-cards"
  },
  body: JSON.stringify({ query, variables: { login: config.username } })
});

if (!response.ok) throw new Error(`GitHub GraphQL failed: ${response.status} ${await response.text()}`);
const payload = await response.json();
if (payload.errors) throw new Error(`GitHub GraphQL: ${payload.errors.map((error) => error.message).join("; ")}`);
if (!payload.data?.user) throw new Error(`GitHub user not found: ${config.username}`);

const user = payload.data.user;
const repos = user.repositories.nodes;
const languageMap = new Map();
for (const repo of repos) {
  for (const edge of repo.languages.edges) {
    const name = edge.node.name;
    languageMap.set(name, (languageMap.get(name) || 0) + edge.size);
  }
}

const data = {
  fetchedAt: new Date().toISOString(),
  calendar: user.contributionsCollection.contributionCalendar,
  commits: user.contributionsCollection.totalCommitContributions,
  pullRequests: user.contributionsCollection.totalPullRequestContributions,
  issues: user.contributionsCollection.totalIssueContributions,
  stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0),
  repos: user.repositories.totalCount,
  followers: user.followers.totalCount,
  languages: [...languageMap.entries()]
    .map(([name, size]) => ({ name, size }))
    .sort((a, b) => b.size - a.size),
  repositories: repos.map((repo) => ({
    name: repo.name,
    url: repo.url,
    stars: repo.stargazerCount,
    language: repo.primaryLanguage?.name || null
  }))
};

await mkdir(new URL("./data/", import.meta.url), { recursive: true });
await writeFile(new URL("./data/github.json", import.meta.url), JSON.stringify(data, null, 2));
console.log(`Fetched GitHub data for ${config.username}.`);
