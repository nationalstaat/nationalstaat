#!/usr/bin/env node
/**
 * scripts/build-profile.mjs
 * ------------------------------------------------------------------
 * Génère les illustrations animées et le bilan du profil GitHub.
 *
 * Les statistiques (contributions, dépôts, langages) viennent de
 * l'API GraphQL de GitHub quand un jeton est disponible ; sinon le
 * script reprend le dernier instantané scripts/stats.json.
 *
 *   $env:GITHUB_TOKEN = (gh auth token); node scripts/build-profile.mjs
 *   node scripts/build-profile.mjs --offline
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hero, activity, stack } from './lib/poster.mjs';
import { projects } from './lib/projects.mjs';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SCRIPTS, '..');
const STATS_FILE = join(SCRIPTS, 'stats.json');
const USERNAME = process.env.PROFILE_USER || 'nationalstaat';
const OFFLINE = process.argv.includes('--offline');
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const GQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount }
        }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

async function fetchStats() {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
      'User-Agent': 'nationalstaat-profile-readme',
    },
    body: JSON.stringify({ query: GQL_QUERY, variables: { login: USERNAME } }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  const user = json.data.user;
  const contrib = user.contributionsCollection;

  const langMap = new Map();
  for (const repo of user.repositories.nodes) {
    for (const edge of repo.languages.edges) {
      const cur = langMap.get(edge.node.name) || { name: edge.node.name, color: edge.node.color, size: 0 };
      cur.size += edge.size;
      langMap.set(edge.node.name, cur);
    }
  }
  const languages = [...langMap.values()].sort((a, b) => b.size - a.size);

  return {
    updatedAt: new Date().toISOString(),
    contributions: contrib.contributionCalendar.totalContributions,
    commits: contrib.totalCommitContributions,
    prs: contrib.totalPullRequestContributions,
    issues: contrib.totalIssueContributions,
    reviews: contrib.totalPullRequestReviewContributions,
    repos: user.repositories.totalCount,
    languageCount: languages.length,
    languages,
    weeks: contrib.contributionCalendar.weeks.map((w) => ({
      days: w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
    })),
  };
}

function readCache() {
  if (!existsSync(STATS_FILE)) return null;
  try {
    return JSON.parse(readFileSync(STATS_FILE, 'utf8'));
  } catch {
    return null;
  }
}

async function resolveStats() {
  const cached = readCache();
  if (OFFLINE) {
    if (!cached)
      throw new Error('Aucun instantané scripts/stats.json : relancez sans --offline avec un jeton GitHub.');
    return { stats: cached, fresh: false };
  }
  if (!TOKEN) {
    if (cached) {
      console.warn('Aucun jeton GitHub : utilisation de scripts/stats.json.');
      return { stats: cached, fresh: false };
    }
    throw new Error('Aucun jeton GitHub (GITHUB_TOKEN) et aucun scripts/stats.json.');
  }
  try {
    const stats = await fetchStats();
    return { stats, fresh: true, cached };
  } catch (err) {
    console.warn(`Récupération des statistiques impossible (${err.message}).`);
    if (cached) {
      console.warn('Nouvelle tentative avec scripts/stats.json.');
      return { stats: cached, fresh: false };
    }
    throw err;
  }
}

function validate(stats) {
  const need = ['contributions', 'commits', 'repos', 'languages', 'weeks'];
  for (const k of need) if (stats[k] == null) throw new Error(`Statistiques incomplètes : ${k} manquant.`);
  if (!stats.languageCount) stats.languageCount = stats.languages.length;
  return stats;
}

async function main() {
  const { stats: raw, fresh, cached } = await resolveStats();
  const stats = validate(raw);

  const images = [
    ['hero', hero()],
    ...projects(),
    ['stack', stack()],
    ['profile-light', activity(stats, false)],
    ['profile-dark', activity(stats, true)],
  ];
  mkdirSync(join(ROOT, 'assets'), { recursive: true });
  for (const [name, svg] of images) {
    writeFileSync(join(ROOT, 'assets', `${name}.svg`), svg);
  }
  if (fresh && JSON.stringify({ ...cached, updatedAt: null }) !== JSON.stringify({ ...stats, updatedAt: null })) {
    writeFileSync(STATS_FILE, `${JSON.stringify(stats, null, 1)}\n`);
  }
  console.log(
    `Profil généré (${fresh ? 'stats fraîches' : 'instantané local'}) : ${stats.contributions} contributions, ${stats.repos} dépôts, ${stats.languageCount} langages.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
