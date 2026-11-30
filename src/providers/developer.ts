import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { pctDelta, type AnalyticsSnapshot } from "./analytics";
import { ensureOk, httpGet, httpPost } from "./http";

const hasSecret = (id: string) => invoke<boolean>("secret_has", { id });

export const RESEND_SECRET = "resend";
export const SAMPLE_RESEND: AnalyticsSnapshot = {
  primaryCount: 1240,
  changePct: 16,
  series: [140, 165, 190, 175, 180, 210, 180],
  metrics: [
    { label: "Today", value: "180" },
    { label: "Delivered", value: "99.1%" },
    { label: "Opened", value: "44.2%" },
    { label: "Bounces", value: "4" },
    { label: "Complaints", value: "0" },
    { label: "Domains", value: "2 verified" },
  ],
};

export async function fetchResend(): Promise<AnalyticsSnapshot> {
  const secret = { id: RESEND_SECRET, header: "Authorization", prefix: "Bearer " };
  const [emailsRes, domainsRes] = await Promise.all([
    httpGet({ url: "https://api.resend.com/emails?limit=100", secret }),
    httpGet({ url: "https://api.resend.com/domains", secret }),
  ]);
  ensureOk(emailsRes, { rejected: "Resend rejected this API key (re_…)." });
  const emails = ((JSON.parse(emailsRes.body) as { data?: { created_at?: string; last_event?: string }[] }).data ?? []);
  const domains = domainsRes.status < 400 ? ((JSON.parse(domainsRes.body) as { data?: { status?: string }[] }).data ?? []) : [];

  const now = Date.now();
  const buckets = Array(7).fill(0);
  let delivered = 0;
  let opened = 0;
  let bounced = 0;
  let complained = 0;
  for (const e of emails) {
    const age = Math.floor((now - Date.parse(e.created_at ?? "")) / 86_400_000);
    if (age >= 0 && age < 7) buckets[6 - age]++;
    const ev = (e.last_event ?? "").toLowerCase();
    if (ev === "delivered" || ev === "opened" || ev === "clicked") delivered++;
    if (ev === "opened" || ev === "clicked") opened++;
    if (ev === "bounced") bounced++;
    if (ev === "complained") complained++;
  }
  const total = emails.length || 1;
  return {
    primaryCount: buckets.reduce((a, b) => a + b, 0),
    changePct: null,
    series: buckets,
    metrics: [
      { label: "Today", value: String(buckets[6]) },
      { label: "Delivered", value: `${((delivered / total) * 100).toFixed(1)}%` },
      { label: "Opened", value: `${((opened / total) * 100).toFixed(1)}%` },
      { label: "Bounces", value: String(bounced) },
      { label: "Complaints", value: String(complained) },
      { label: "Domains", value: `${domains.filter((d) => d.status === "verified").length} verified` },
    ],
  };
}

export interface LinearSnapshot {
  assigned: number;
  inProgress: number;
  todo: number;
  backlog: number;
  overdue: number;
  dueThisWeek: number;
  urgent: number;
  done7d: number;
  wave: number[];
}

export const LINEAR_SECRET = "linear";
export const SAMPLE_LINEAR: LinearSnapshot = {
  assigned: 9,
  inProgress: 2,
  todo: 4,
  backlog: 3,
  overdue: 1,
  dueThisWeek: 3,
  urgent: 1,
  done7d: 14,
  wave: [1, 3, 2, 4, 2, 1, 1],
};

export async function fetchLinear(): Promise<LinearSnapshot> {
  const query = `query {
    viewer {
      assignedIssues(first: 100) {
        nodes {
          dueDate
          priority
          completedAt
          state { type }
        }
      }
    }
  }`;
  const res = await httpPost({
    url: "https://api.linear.app/graphql",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    secret: { id: LINEAR_SECRET, header: "Authorization" },
  });
  ensureOk(res, { rejected: "Linear rejected this personal API key (lin_api_…)." });
  const parsed = JSON.parse(res.body) as {
    data?: {
      viewer?: {
        assignedIssues?: {
          nodes?: { dueDate?: string | null; priority?: number; completedAt?: string | null; state?: { type?: string } }[];
        };
      };
    };
  };
  const nodes = parsed.data?.viewer?.assignedIssues?.nodes ?? [];
  const now = Date.now();
  const wave = Array(7).fill(0);
  let assigned = 0;
  let inProgress = 0;
  let todo = 0;
  let backlog = 0;
  let overdue = 0;
  let dueThisWeek = 0;
  let urgent = 0;
  let done7d = 0;

  for (const n of nodes) {
    const st = (n.state?.type ?? "").toLowerCase();
    if (st === "completed") {
      if (n.completedAt) {
        const age = Math.floor((now - Date.parse(n.completedAt)) / 86_400_000);
        if (age >= 0 && age < 7) {
          wave[6 - age]++;
          done7d++;
        }
      }
      continue;
    }
    if (st === "canceled") continue;
    assigned++;
    if (st === "started") inProgress++;
    else if (st === "unstarted") todo++;
    else if (st === "backlog") backlog++;
    if (n.priority === 1) urgent++;
    if (n.dueDate) {
      const due = Date.parse(n.dueDate);
      if (due < now) overdue++;
      else if (due - now <= 7 * 86_400_000) dueThisWeek++;
    }
  }
  return { assigned, inProgress, todo, backlog, overdue, dueThisWeek, urgent, done7d, wave };
}

export const SUPABASE_SECRET = "supabase";
export const SAMPLE_SUPABASE: AnalyticsSnapshot = {
  primaryCount: 48_320,
  changePct: 8,
  series: [1600, 1850, 2100, 1950, 2400, 2650, 2900, 3100, 2750, 3200, 3450, 3800],
  metrics: [
    { label: "Status", value: "Active" },
    { label: "Region", value: "eu-central-1" },
    { label: "REST / Auth", value: "36,400 / 7,120" },
    { label: "Storage / Realtime", value: "3,100 / 1,700" },
  ],
};

export async function fetchSupabase(): Promise<AnalyticsSnapshot> {
  const secret = { id: SUPABASE_SECRET, header: "Authorization", prefix: "Bearer " };
  let ref = useSettings.getState().supabase.projectRef;
  const projRes = await httpGet({ url: "https://api.supabase.com/v1/projects", secret });
  ensureOk(projRes, { rejected: "Supabase rejected this access token (sbp_…)." });
  const projects = JSON.parse(projRes.body) as { id?: string; name?: string; region?: string; status?: string }[];
  const proj = (ref ? projects.find((p) => p.id === ref) : projects[0]) ?? projects[0];
  if (!proj?.id) throw { kind: "notfound", message: "No Supabase projects found for this token." };
  ref = proj.id;

  const countsRes = await httpGet({
    url: `https://api.supabase.com/v1/projects/${ref}/analytics/endpoints/usage.api-counts?interval=1day`,
    secret,
  });
  let total24 = 0;
  let rest = 0;
  let auth = 0;
  let storage = 0;
  let realtime = 0;
  const series: number[] = [];
  if (countsRes.status < 400) {
    const body = JSON.parse(countsRes.body) as {
      result?: { total_rest_requests?: number; total_auth_requests?: number; total_storage_requests?: number; total_realtime_requests?: number }[];
    };
    for (const r of body.result ?? []) {
      const sum =
        (r.total_rest_requests ?? 0) +
        (r.total_auth_requests ?? 0) +
        (r.total_storage_requests ?? 0) +
        (r.total_realtime_requests ?? 0);
      series.push(sum);
      total24 += sum;
      rest += r.total_rest_requests ?? 0;
      auth += r.total_auth_requests ?? 0;
      storage += r.total_storage_requests ?? 0;
      realtime += r.total_realtime_requests ?? 0;
    }
  }
  const half = Math.floor(series.length / 2);
  const firstHalf = series.slice(0, half).reduce((a, b) => a + b, 0);
  const secondHalf = series.slice(half).reduce((a, b) => a + b, 0);

  return {
    primaryCount: total24,
    changePct: pctDelta(secondHalf, firstHalf),
    series: series.length > 0 ? series : [0],
    metrics: [
      { label: "Status", value: proj.status ?? "Active" },
      { label: "Region", value: proj.region ?? "—" },
      { label: "REST / Auth", value: `${rest.toLocaleString()} / ${auth.toLocaleString()}` },
      { label: "Storage / Realtime", value: `${storage.toLocaleString()} / ${realtime.toLocaleString()}` },
    ],
  };
}

export const resendProvider: Provider<AnalyticsSnapshot> = {
  id: "resend",
  intervalMs: 10 * 60_000,
  needsSetup: async () => !(await hasSecret(RESEND_SECRET)),
  fetch: fetchResend,
};

export const linearProvider: Provider<LinearSnapshot> = {
  id: "linear",
  intervalMs: 10 * 60_000,
  needsSetup: async () => !(await hasSecret(LINEAR_SECRET)),
  fetch: fetchLinear,
};

export const supabaseProvider: Provider<AnalyticsSnapshot> = {
  id: "supabase",
  intervalMs: 10 * 60_000,
  needsSetup: async () => !(await hasSecret(SUPABASE_SECRET)),
  fetch: fetchSupabase,
};
