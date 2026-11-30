import { useEffect, useRef, useState } from "react";
import { refresh } from "../core/provider";
import { allWidgetIds, useLayout } from "../core/layout";
import { STORE } from "../core/names";
import { useSettings } from "../core/settings";
import { dueRenewals, useSubscriptions } from "../core/subscriptions";
import { invoke, listen } from "../core/tauri";
import { showToast } from "../core/toast";
import { useTodos } from "../core/todos";
import { useProvider } from "../core/useProvider";
import { windowLabel } from "../core/windowLabel";
import { calendarProvider } from "../providers/calendar";
import { CURATED_WALLPAPERS, wallpaperProvider } from "../providers/online";
import { formatDuration, type ScreenTimeSnapshot } from "../providers/screentime";
import { fetchReviewRequests } from "./githubReviews";
import { chatgptProvider } from "../providers/chatgpt";
import { claudeProvider } from "../providers/claude";
import { cursorProvider } from "../providers/cursor";
import { geminiProvider } from "../providers/gemini";
import { glmProvider } from "../providers/glm";
import { grokProvider } from "../providers/grok";
import { limitAlerts, limitToast, providerLimitAlerts, providerLimitToast, type Warned } from "./aiLimits";

/** The Claude widget whose card a limit toast opens: the full one first. */
function claudeOnDock(): string | null {
  const { ids, folders } = useLayout.getState();
  const active = allWidgetIds(ids, folders);
  return ["claude-usage", "claude-plan-usage"].find((id) => active.includes(id)) ?? null;
}

const LIMIT_TOAST = /^ai-limit-(.+)$/;

let automationsWrite: Promise<void> = Promise.resolve();

/**
 * Changes some keys of the automations file, one change at a time: AI limits, Screen Time and the
 * wallpaper each save there, and a whole-file save from one would undo what another just wrote.
 */
function patchAutomations(patch: Record<string, unknown>): Promise<void> {
  automationsWrite = automationsWrite.then(async () => {
    const cur = (await invoke<Record<string, unknown> | null>("store_load", { name: STORE.automations }).catch(() => null)) ?? {};
    await invoke("store_save", { name: STORE.automations, value: { ...cur, ...patch } }).catch(() => {});
  });
  return automationsWrite;
}

/**
 * The automations, run by the main dock only. A warning counts as given once its toast has shown:
 * then it's kept in the store, so a restart doesn't warn again. One still held by quiet hours or a
 * game is only remembered here, so it comes back if Shelf stops before it could show.
 */
export function useAutomations(): void {
  const main = windowLabel() === "dock";
  const aiLimits = useSettings((s) => s.automations.aiLimits) && main;
  const reviewTodos = useSettings((s) => s.automations.reviewTodos) && main;
  const meetingPause = useSettings((s) => s.automations.meetingPause) && main;
  const renewalsOn = useSettings((s) => s.automations.renewals) && main;
  const screenTimeSummary = useSettings((s) => s.automations.screenTimeSummary) && main;
  const dailySummaryTime = useSettings((s) => s.screenTime.dailySummaryTime);
  const wallpaperSchedule = useSettings((s) => s.wallpaper.schedule);
  const pausedMeetings = useRef(new Set<string>());
  const sentSummaries = useRef(new Set<string>());
  const dockIds = useLayout((s) => s.ids);
  const folders = useLayout((s) => s.folders);
  const activeIds = allWidgetIds(dockIds, folders);
  const hasChatGpt = activeIds.includes("chatgpt-usage");
  const hasGemini = activeIds.includes("gemini-usage");
  const hasGrok = activeIds.includes("grok-usage");
  const hasGlm = activeIds.includes("glm-usage");
  const hasCursor = activeIds.includes("cursor-usage");

  const { data, status } = useProvider(aiLimits ? claudeProvider : undefined);
  const chatgpt = useProvider(aiLimits && hasChatGpt ? chatgptProvider : undefined);
  const gemini = useProvider(aiLimits && hasGemini ? geminiProvider : undefined);
  const grok = useProvider(aiLimits && hasGrok ? grokProvider : undefined);
  const glm = useProvider(aiLimits && hasGlm ? glmProvider : undefined);
  const cursor = useProvider(aiLimits && hasCursor ? cursorProvider : undefined);
  const [warned, setWarned] = useState<Warned | null>(null);
  /** Sent, not shown yet. */
  const pending = useRef<Warned>({});

  useEffect(() => {
    if (!aiLimits) return;
    let live = true;
    invoke<Warned | null>("store_load", { name: STORE.automations }).then(
      (saved) => live && setWarned(saved ?? {}),
      () => live && setWarned({}),
    );
    const off = listen<string>("toast-shown", (id) => {
      const name = LIMIT_TOAST.exec(id)?.[1];
      const given = name ? pending.current[name] : undefined;
      if (!name || !given) return;
      delete pending.current[name];
      setWarned((now) => ({ ...now, [name]: given }));
      void patchAutomations({ [name]: given });
    });
    return () => {
      live = false;
      void off.then((f) => f());
    };
  }, [aiLimits]);

  useEffect(() => {
    if (!aiLimits || status !== "ready" || !data || warned === null) return;
    const now = Date.now();
    // What waits to show counts too, or each reading would send it again.
    const out = limitAlerts(data, { ...warned, ...pending.current }, now);
    if (out.alerts.length === 0) return;
    const details = claudeOnDock();
    for (const alert of out.alerts) {
      pending.current[alert.window] = out.warned[alert.window];
      showToast(limitToast(alert, now, details));
    }
  }, [aiLimits, status, data, warned]);

  useEffect(() => {
    if (!aiLimits || !hasChatGpt || chatgpt.status !== "ready" || !chatgpt.data || warned === null) return;
    const now = Date.now();
    const out = providerLimitAlerts(
      "ChatGPT",
      [
        { key: "chatgpt-session", label: "session", win: chatgpt.data.session },
        { key: "chatgpt-weekly", label: "weekly limit", win: chatgpt.data.weekly, dayReset: true },
      ],
      { ...warned, ...pending.current },
      now,
    );
    for (const alert of out.alerts) {
      pending.current[alert.key] = out.warned[alert.key];
      showToast(providerLimitToast(alert, now, "chatgpt-usage"));
    }
  }, [aiLimits, hasChatGpt, chatgpt.status, chatgpt.data, warned]);

  useEffect(() => {
    if (!aiLimits || !hasGemini || gemini.status !== "ready" || !gemini.data || warned === null) return;
    const now = Date.now();
    const out = providerLimitAlerts(
      "Antigravity",
      [
        { key: "gemini-session", label: "session", win: gemini.data.session },
        { key: "gemini-weekly", label: "weekly limit", win: gemini.data.weekly, dayReset: true },
      ],
      { ...warned, ...pending.current },
      now,
    );
    for (const alert of out.alerts) {
      pending.current[alert.key] = out.warned[alert.key];
      showToast(providerLimitToast(alert, now, "gemini-usage"));
    }
  }, [aiLimits, hasGemini, gemini.status, gemini.data, warned]);

  useEffect(() => {
    if (!aiLimits || !hasGrok || grok.status !== "ready" || !grok.data || warned === null) return;
    const now = Date.now();
    const out = providerLimitAlerts(
      "Grok",
      [{ key: "grok-credits", label: "credits", win: grok.data.credits, dayReset: true }],
      { ...warned, ...pending.current },
      now,
    );
    for (const alert of out.alerts) {
      pending.current[alert.key] = out.warned[alert.key];
      showToast(providerLimitToast(alert, now, "grok-usage"));
    }
  }, [aiLimits, hasGrok, grok.status, grok.data, warned]);

  useEffect(() => {
    if (!aiLimits || !hasGlm || glm.status !== "ready" || !glm.data || warned === null) return;
    const now = Date.now();
    const out = providerLimitAlerts(
      "GLM",
      [
        { key: "glm-session", label: "session", win: glm.data.session },
        { key: "glm-weekly", label: "weekly limit", win: glm.data.weekly, dayReset: true },
        { key: "glm-mcp", label: "MCP limit", win: glm.data.mcp, dayReset: true },
      ],
      { ...warned, ...pending.current },
      now,
    );
    for (const alert of out.alerts) {
      pending.current[alert.key] = out.warned[alert.key];
      showToast(providerLimitToast(alert, now, "glm-usage"));
    }
  }, [aiLimits, hasGlm, glm.status, glm.data, warned]);

  useEffect(() => {
    if (!aiLimits || !hasCursor || cursor.status !== "ready" || !cursor.data || warned === null) return;
    const now = Date.now();
    const out = providerLimitAlerts(
      "Cursor",
      [
        { key: "cursor-auto", label: "Auto limit", win: cursor.data.auto, dayReset: true },
        { key: "cursor-api", label: "API limit", win: cursor.data.api, dayReset: true },
      ],
      { ...warned, ...pending.current },
      now,
    );
    for (const alert of out.alerts) {
      pending.current[alert.key] = out.warned[alert.key];
      showToast(providerLimitToast(alert, now, "cursor-usage"));
    }
  }, [aiLimits, hasCursor, cursor.status, cursor.data, warned]);

  useEffect(() => {
    if (!reviewTodos) return;
    let alive = true;
    const sync = () => {
      void fetchReviewRequests()
        .then((items) => {
          if (alive && items.length > 0) useTodos.getState().upsertGithubReviews(items);
        })
        .catch(() => {});
    };
    sync();
    const id = setInterval(sync, 5 * 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [reviewTodos]);

  useEffect(() => {
    if (!main) return;
    const checkDue = () => {
      const now = Date.now();
      const { items, markReminded } = useTodos.getState();
      for (const item of items) {
        if (item.done || item.reminded || !item.dueDate) continue;
        const when = new Date(`${item.dueDate}T${item.dueTime || "09:00"}`).getTime();
        if (Number.isFinite(when) && when <= now) {
          markReminded(item.id);
          const tone = useSettings.getState().alertTone;
          if (tone !== "none") void invoke("play_tone", { name: tone }).catch(() => {});
          showToast({
            id: `todo-due-${item.id}`,
            title: "Task due",
            body: item.text,
            sound: false,
            action: { label: "Open", target: "widget:todos" },
          });
        }
      }
    };
    const id = setInterval(checkDue, 30_000);
    return () => clearInterval(id);
  }, [main]);

  const cal = useProvider(meetingPause ? calendarProvider : undefined);
  useEffect(() => {
    if (!meetingPause) return;
    const checkMeeting = async () => {
      const now = Date.now();
      const events = Array.isArray(cal.data) ? cal.data : [];
      const upcoming = events.find(
        (ev) => !ev.allDay && ev.startMs > now && ev.startMs - now <= 60_000 && !pausedMeetings.current.has(ev.uid),
      );
      if (!upcoming) return;
      pausedMeetings.current.add(upcoming.uid);
      const media = await invoke<{ playing: boolean } | null>("media_info").catch(() => null);
      if (media?.playing) {
        await invoke("media_command", { action: "pause" }).catch(() => {});
        const tone = useSettings.getState().alertTone;
        if (tone !== "none") void invoke("play_tone", { name: tone }).catch(() => {});
        showToast({
          id: `meeting-${upcoming.uid}`,
          title: "Meeting starting soon",
          body: upcoming.title,
          sound: false,
          action: { label: "Calendar", target: "widget:calendar" },
        });
      }
    };
    void checkMeeting();
    const id = setInterval(() => void checkMeeting(), 30_000);
    return () => clearInterval(id);
  }, [meetingPause, cal.data]);

  useEffect(() => {
    if (!renewalsOn) return;
    const checkRenewals = () => {
      const { items, markReminded } = useSubscriptions.getState();
      for (const sub of dueRenewals(items, new Date(), 3)) {
        markReminded(sub.id, sub.nextRenewalDate);
        showToast({
          id: `renewal-${sub.id}-${sub.nextRenewalDate}`,
          title: `${sub.name} renews soon`,
          body: `${sub.amount} ${sub.currency} on ${sub.nextRenewalDate}. Still need it?`,
          sound: true,
          action: { label: "Calendar", target: "widget:calendar" },
        });
      }
    };
    checkRenewals();
    const id = setInterval(checkRenewals, 60 * 60_000);
    return () => clearInterval(id);
  }, [renewalsOn]);

  useEffect(() => {
    if (!screenTimeSummary) return;
    let alive = true;
    const checkSummary = async () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      if (hhmm < dailySummaryTime) return;
      const saved = (await invoke<Record<string, unknown> | null>("store_load", { name: STORE.automations }).catch(() => null)) ?? {};
      if (!alive) return;
      const snap = await invoke<ScreenTimeSnapshot | null>("screentime_snapshot", { trackWebsites: false }).catch(() => null);
      if (!alive || !snap || snap.totalSecs <= 0) return;

      const dailyKey = `daily-${snap.date}`;
      if (!sentSummaries.current.has(dailyKey) && saved.screenTimeDaily !== snap.date) {
        sentSummaries.current.add(dailyKey);
        void patchAutomations({ screenTimeDaily: snap.date });
        const top = snap.topApps[0];
        showToast({
          id: `screentime-${dailyKey}`,
          title: `Daily Screen Time: ${formatDuration(snap.totalSecs)}`,
          body: top ? `Most used: ${top.name} (${formatDuration(top.secs)})` : "Today's activity summary",
          sound: true,
          action: { label: "Details", target: "widget:screen-time" },
        });
      }

      if (now.getDay() === 1 && snap.weekTotalSecs > 0) {
        const weeklyKey = `weekly-${snap.date}`;
        if (!sentSummaries.current.has(weeklyKey) && saved.screenTimeWeekly !== snap.date) {
          sentSummaries.current.add(weeklyKey);
          void patchAutomations({ screenTimeWeekly: snap.date });
          showToast({
            id: `screentime-${weeklyKey}`,
            title: `Weekly Screen Time: ${formatDuration(snap.weekTotalSecs)}`,
            body: "Your 7-day Screen Time summary is ready.",
            sound: true,
            action: { label: "Details", target: "widget:screen-time" },
          });
        }
      }
    };
    void checkSummary();
    const id = setInterval(() => void checkSummary(), 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [screenTimeSummary, dailySummaryTime]);

  useEffect(() => {
    if (!main || wallpaperSchedule === "manual") return;
    const periodMs = wallpaperSchedule === "weekly" ? 7 * 86_400_000 : 86_400_000;
    const checkRotate = async () => {
      const saved = (await invoke<Record<string, unknown> | null>("store_load", { name: STORE.automations }).catch(() => null)) ?? {};
      const lastAt = typeof saved.wallpaperRotatedAt === "number" ? saved.wallpaperRotatedAt : 0;
      const now = Date.now();
      if (now - lastAt < periodMs) return;
      const idx = (typeof saved.wallpaperIndex === "number" ? saved.wallpaperIndex + 1 : 0) % CURATED_WALLPAPERS.length;
      const next = CURATED_WALLPAPERS[idx];
      if (!next) return;
      await invoke("wallpaper_set_url", { url: next.url }).catch(() => {});
      await patchAutomations({ wallpaperRotatedAt: now, wallpaperIndex: idx });
      refresh(wallpaperProvider);
    };
    void checkRotate();
    const id = setInterval(() => void checkRotate(), 60 * 60_000);
    return () => clearInterval(id);
  }, [main, wallpaperSchedule]);
}
