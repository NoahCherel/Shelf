import { runNow } from "../core/provider";
import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";
import type { Provider, ProviderError } from "../core/widget";
import { ensureOk, httpGet, httpPost } from "./http";

export const GITHUB_SECRET = "github";

export interface ContributionDay {
  date: string;
  level: number;
  count: number;
}

export interface GithubData {
  days: ContributionDay[];
}

export const GRID_DAYS = 39; // 13 columns of 3

/** The public contribution calendar: per-day counts, with no token needed. Private work only counts if the profile shows it. */
export function parseContributions(html: string): ContributionDay[] {
  const counts = new Map<string, number>();
  for (const [, id, text] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) {
    const match = /^([\d,]+) contribution/.exec(text.trim());
    counts.set(id, match ? Number(match[1].replace(/,/g, "")) : 0);
  }
  const days: ContributionDay[] = [];
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = /data-date="([\d-]+)"/.exec(tag)?.[1];
    const id = /\bid="([^"]+)"/.exec(tag)?.[1] ?? "";
    const level = Number(/data-level="(\d)"/.exec(tag)?.[1] ?? 0);
    if (date) days.push({ date, level, count: counts.get(id) ?? 0 });
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

export function localDateKey(ms = Date.now()): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** A day with nothing yet doesn't break the streak until it's over. */
export function contributionStats(days: ContributionDay[], today = localDateKey()) {
  const past = days.filter((d) => d.date <= today);
  const last = past[past.length - 1];
  let streak = 0;
  for (let i = past.length - 1; i >= 0; i--) {
    if (past[i].count > 0) streak++;
    else if (past[i].date !== today) break;
  }
  return {
    today: last?.date === today ? last.count : 0,
    week: past.slice(-7).reduce((sum, d) => sum + d.count, 0),
    streak,
  };
}

export function gridCells(days: ContributionDay[], today = localDateKey()): ContributionDay[] {
  const recent = days.filter((d) => d.date <= today).slice(-GRID_DAYS);
  const blank: ContributionDay = { date: "", level: 0, count: 0 };
  return [...Array<ContributionDay>(Math.max(0, GRID_DAYS - recent.length)).fill(blank), ...recent];
}

/** Doubles as the connect check: one real read. */
export async function fetchContributions(user: string): Promise<GithubData> {
  const res = await httpGet({ url: `https://github.com/users/${encodeURIComponent(user)}/contributions` });
  if (res.status === 404) throw { kind: "notfound", message: `GitHub doesn't know a user called "${user}".` } satisfies ProviderError;
  if (res.status >= 400) throw { kind: "other", message: `GitHub answered with an error (${res.status}).` } satisfies ProviderError;
  // A year of days is more than any tile shows; the streak is what needs the depth.
  return { days: parseContributions(res.body) };
}

const currentUser = () => useSettings.getState().github.user.trim();

export async function fetchContributionsWithToken(user: string): Promise<GithubData> {
  const query = `query($login:String!) {
    user(login:$login) {
      contributionsCollection {
        contributionCalendar {
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const res = await httpPost({
    url: "https://api.github.com/graphql",
    headers: { "Content-Type": "application/json", Accept: "application/vnd.github+json" },
    body: JSON.stringify({ query, variables: { login: user } }),
    secret: { id: GITHUB_SECRET, header: "Authorization", prefix: "Bearer " },
  });
  ensureOk(res, { rejected: "GitHub rejected this token (ghp_…)." });
  const json = JSON.parse(res.body) as {
    data?: {
      user?: {
        contributionsCollection?: {
          contributionCalendar?: {
            weeks?: { contributionDays?: { date: string; contributionCount: number; contributionLevel: string }[] }[];
          };
        };
      };
    };
  };
  const levelMap: Record<string, number> = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };
  const days: ContributionDay[] = [];
  for (const w of json.data?.user?.contributionsCollection?.contributionCalendar?.weeks ?? []) {
    for (const d of w.contributionDays ?? []) {
      days.push({ date: d.date, count: d.contributionCount, level: levelMap[d.contributionLevel] ?? 0 });
    }
  }
  return { days: days.sort((a, b) => a.date.localeCompare(b.date)) };
}

export const githubProvider: Provider<GithubData> = {
  id: "github",
  intervalMs: 30 * 60_000,
  needsSetup: async () => !currentUser() && !(await invoke<boolean>("secret_has", { id: GITHUB_SECRET })),
  fetch: async () => {
    const user = currentUser();
    const hasToken = await invoke<boolean>("secret_has", { id: GITHUB_SECRET }).catch(() => false);
    if (hasToken && user) {
      try {
        return await fetchContributionsWithToken(user);
      } catch {
        // Fall back to public contributions page
      }
    }
    return fetchContributions(user);
  },
};

export interface GithubNotificationItem {
  id: string;
  title: string;
  repo: string;
  url: string;
  reason: string;
}

export interface GithubNotificationsData {
  user: string;
  unread: number;
  items: GithubNotificationItem[];
}

export const SAMPLE_GITHUB_NOTIFICATIONS: GithubNotificationsData = {
  user: "octocat",
  unread: 6,
  items: [
    { id: "1", title: "feat: add Screen Time tracker", repo: "shelf/dock", url: "https://github.com/notifications", reason: "review_requested" },
    { id: "2", title: "Release v1.2.13 notes", repo: "shelf/docs", url: "https://github.com/notifications", reason: "mention" },
  ],
};

export async function fetchGithubNotifications(): Promise<GithubNotificationsData> {
  const secret = { id: GITHUB_SECRET, header: "Authorization", prefix: "Bearer " };
  const headers = { Accept: "application/vnd.github+json" };
  const [userRes, notifRes] = await Promise.all([
    httpGet({ url: "https://api.github.com/user", headers, secret }),
    httpGet({ url: "https://api.github.com/notifications?per_page=20", headers, secret }),
  ]);
  ensureOk(notifRes, { rejected: "GitHub rejected this token. Check notifications scope." });
  const login = userRes.status < 400 ? ((JSON.parse(userRes.body) as { login?: string }).login ?? "github") : "github";
  const raw = JSON.parse(notifRes.body) as {
    id: string;
    reason?: string;
    subject?: { title?: string };
    repository?: { full_name?: string };
  }[];
  return {
    user: login,
    unread: raw.length,
    items: raw.slice(0, 12).map((n) => ({
      id: n.id,
      title: n.subject?.title ?? "Notification",
      repo: n.repository?.full_name ?? "",
      url: "https://github.com/notifications",
      reason: n.reason ?? "subscribed",
    })),
  };
}

export const githubNotificationsProvider: Provider<GithubNotificationsData> = {
  id: "github-notifications",
  intervalMs: 5 * 60_000,
  needsSetup: async () => !(await invoke<boolean>("secret_has", { id: GITHUB_SECRET })),
  fetch: fetchGithubNotifications,
};

export interface GithubOverviewData {
  user: string;
  unread: number;
  prs: number;
  stars: number;
}

export const SAMPLE_GITHUB_OVERVIEW: GithubOverviewData = {
  user: "octocat",
  unread: 6,
  prs: 3,
  stars: 428,
};

export async function fetchGithubOverview(): Promise<GithubOverviewData> {
  const secret = { id: GITHUB_SECRET, header: "Authorization", prefix: "Bearer " };
  const headers = { Accept: "application/vnd.github+json" };
  const [userRes, notifRes, reposRes] = await Promise.all([
    httpGet({ url: "https://api.github.com/user", headers, secret }),
    httpGet({ url: "https://api.github.com/notifications?per_page=30", headers, secret }),
    httpGet({ url: "https://api.github.com/user/repos?per_page=100&type=owner", headers, secret }),
  ]);
  ensureOk(userRes, { rejected: "GitHub rejected this token (ghp_…)." });
  const login = (JSON.parse(userRes.body) as { login?: string }).login ?? "github";
  const unread = notifRes.status < 400 ? (JSON.parse(notifRes.body) as unknown[]).length : 0;
  const repos = reposRes.status < 400 ? (JSON.parse(reposRes.body) as { stargazers_count?: number }[]) : [];
  const stars = repos.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0);

  const prsRes = await httpGet({
    url: `https://api.github.com/search/issues?q=is:open+is:pr+author:${encodeURIComponent(login)}`,
    headers,
    secret,
  });
  const prs = prsRes.status < 400 ? ((JSON.parse(prsRes.body) as { total_count?: number }).total_count ?? 0) : 0;
  return { user: login, unread, prs, stars };
}

export const githubOverviewProvider: Provider<GithubOverviewData> = {
  id: "github-overview",
  intervalMs: 10 * 60_000,
  needsSetup: async () => !(await invoke<boolean>("secret_has", { id: GITHUB_SECRET })),
  fetch: fetchGithubOverview,
};

// A different account, here or in another window, needs new data straight away.
useSettings.subscribe((now, before) => {
  if (now.github.user !== before.github.user) runNow(githubProvider);
});
