import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(DATA_DIR, 'github.json');

const token = process.env.GITHUB_TOKEN?.trim();
if (!token) {
  console.log('GITHUB_TOKEN não definido. Pulando busca na API do GitHub; os cartões usarão dados de exemplo.');
  process.exit(0);
}

const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
const username = config.username;

if (!username) {
  console.error('Campo "username" ausente em profile/config.json.');
  process.exit(1);
}

const query = /* GraphQL */ `
  query ProfileData($login: String!) {
    user(login: $login) {
      login
      name
      followers {
        totalCount
      }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          stargazerCount
          isPrivate
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalRepositoryContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  let longest = { length: 0, start: null, end: null };
  let runLen = 0;
  let runStart = null;
  let runEnd = null;

  for (const day of sorted) {
    if (day.contributionCount > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      runEnd = day.date;
      if (runLen > longest.length) {
        longest = { length: runLen, start: runStart, end: runEnd };
      }
    } else {
      runLen = 0;
      runStart = null;
      runEnd = null;
    }
  }

  // Current streak: walk backwards from the last day (allow today to be 0 if yesterday > 0)
  let current = { length: 0, start: null, end: null };
  let idx = sorted.length - 1;
  if (idx >= 0 && sorted[idx].contributionCount === 0) {
    idx -= 1;
  }
  if (idx >= 0 && sorted[idx].contributionCount > 0) {
    const end = sorted[idx].date;
    let start = end;
    let len = 0;
    while (idx >= 0 && sorted[idx].contributionCount > 0) {
      start = sorted[idx].date;
      len += 1;
      idx -= 1;
    }
    current = { length: len, start, end };
  }

  return { current, longest };
}

function mapLevel(level) {
  switch (level) {
    case 'FIRST_QUARTILE': return 1;
    case 'SECOND_QUARTILE': return 2;
    case 'THIRD_QUARTILE': return 3;
    case 'FOURTH_QUARTILE': return 4;
    default: return 0;
  }
}

async function main() {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'samuel-franco-profile-cards',
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL API retornou HTTP ${res.status}: ${body.slice(0, 400)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`Erros GraphQL: ${json.errors.map((e) => e.message).join('; ')}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`Usuário "${username}" não encontrado na API GraphQL do GitHub.`);
  }

  const cc = user.contributionsCollection;
  const weeks = cc.contributionCalendar.weeks.map((week) =>
    week.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: mapLevel(d.contributionLevel),
    }))
  );
  const allDays = weeks.flat();
  const streaks = computeStreaks(
    cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays)
  );

  const langTotals = new Map();
  let totalStars = 0;
  for (const repo of user.repositories.nodes) {
    if (repo.isPrivate) continue;
    totalStars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      langTotals.set(name, (langTotals.get(name) || 0) + edge.size);
    }
  }

  const totalLangBytes = [...langTotals.values()].reduce((acc, v) => acc + v, 0);
  const languages = [...langTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      bytes,
      percent: totalLangBytes > 0 ? (bytes / totalLangBytes) * 100 : 0,
    }));

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    followers: user.followers.totalCount,
    stats: {
      commits: cc.totalCommitContributions + (cc.restrictedContributionsCount || 0),
      prs: cc.totalPullRequestContributions,
      issues: cc.totalIssueContributions,
      stars: totalStars,
      repos: user.repositories.totalCount,
      followers: user.followers.totalCount,
    },
    calendar: {
      totalContributions: cc.contributionCalendar.totalContributions,
      weeks,
      streaks,
      startDate: allDays[0]?.date ?? null,
      endDate: allDays[allDays.length - 1]?.date ?? null,
    },
    languages,
    totalLangBytes,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Dados salvos em ${path.relative(ROOT, OUT_PATH)} (${payload.calendar.totalContributions} contribuições, ${payload.stats.repos} repositórios).`);
}

main().catch((err) => {
  console.error('Erro ao buscar dados do GitHub:', err.message);
  process.exit(1);
});
