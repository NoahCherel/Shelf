import { useState } from "react";
import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import {
  formatDuration,
  formatMinutesOfDay,
  SAMPLE_SCREENTIME,
  screentimeProvider,
  type ScreenTimeSnapshot,
} from "../../providers/screentime";
import "./screen-time.css";

function WatchIcon() {
  return (
    <svg className="st-tile__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
      <polyline points="12 9 12 12 14.5 13.5" />
      <path d="M9.5 2.5h5M9.5 21.5h5" />
    </svg>
  );
}

const EMPTY_SCREENTIME: ScreenTimeSnapshot = {
  date: "",
  totalSecs: 0,
  yesterdaySecs: 0,
  hourlySecs: Array(24).fill(0),
  longestFocusSecs: 0,
  appSwitches: 0,
  firstUseMin: null,
  topApps: [],
  topWebsites: [],
  week: [],
  weekTotalSecs: 0,
};

export function ScreenTimeTile({ data, preview }: TileProps<ScreenTimeSnapshot>) {
  const pinnedApp = useSettings((s) => s.screenTime.pinnedApp);
  const snap = data ?? (preview ? SAMPLE_SCREENTIME : EMPTY_SCREENTIME);
  const pinnedStat = pinnedApp ? snap.topApps.find((a) => a.name === pinnedApp) : undefined;
  const label = pinnedStat ? pinnedStat.name : "Screen Time";
  const total = pinnedStat ? pinnedStat.secs : snap.totalSecs;
  const maxHour = Math.max(1, ...snap.hourlySecs);

  return (
    <Tile width={3.71} className="st-tile">
      <div className="st-tile__top">
        <span className="st-tile__brand">
          <WatchIcon />
          <span className="st-tile__label">{label}</span>
        </span>
        <span className="st-tile__total">{formatDuration(total)}</span>
      </div>
      <div className="st-tile__bars" aria-hidden="true">
        {snap.hourlySecs.slice(0, 24).map((secs, hour) => {
          const pct = secs > 0 ? Math.max(18, Math.round((secs / maxHour) * 100)) : 8;
          return (
            <span
              key={hour}
              className={`st-tile__bar ${secs > 0 ? "st-tile__bar--active" : ""}`}
              style={{ height: `${pct}%` }}
            />
          );
        })}
      </div>
    </Tile>
  );
}

export function ScreenTimeCard({ data }: TileProps<ScreenTimeSnapshot> & { close?: () => void }) {
  const [range, setRange] = useState<"day" | "week">("day");
  const [listTab, setListTab] = useState<"apps" | "websites">("apps");
  const settings = useSettings();
  const snap = data ?? SAMPLE_SCREENTIME;

  const diffSecs = snap.totalSecs - snap.yesterdaySecs;
  const diffSign = diffSecs >= 0 ? "+" : "-";
  const deltaText =
    range === "day"
      ? snap.yesterdaySecs > 0
        ? `${diffSign}${formatDuration(Math.abs(diffSecs))} vs yesterday`
        : "Tracking today"
      : `${snap.week.length} days tracked`;

  const maxHour = Math.max(1, ...snap.hourlySecs);
  const maxWeek = Math.max(1, ...snap.week.map((d) => d.totalSecs));

  const togglePin = (appName: string) => {
    const next = settings.screenTime.pinnedApp === appName ? null : appName;
    settings.update({ screenTime: { ...settings.screenTime, pinnedApp: next } });
  };

  return (
    <Card title="Screen Time">
      <div className="st-card">
      <div className="st-card__head">
        <div className="st-card__tabs" role="tablist" aria-label="Timeframe">
          <button
            type="button"
            className={`st-card__tab ${range === "day" ? "st-card__tab--on" : ""}`}
            onClick={() => setRange("day")}
          >
            Day
          </button>
          <button
            type="button"
            className={`st-card__tab ${range === "week" ? "st-card__tab--on" : ""}`}
            onClick={() => setRange("week")}
          >
            Week
          </button>
        </div>
        <span className="st-card__delta">{deltaText}</span>
      </div>

      <div className="st-card__hero">
        <span className="st-card__big">
          {formatDuration(range === "day" ? snap.totalSecs : snap.weekTotalSecs)}
        </span>
      </div>

      {range === "day" ? (
        <div className="st-card__chart st-card__chart--day">
          {snap.hourlySecs.slice(0, 24).map((secs, hour) => {
            const pct = secs > 0 ? Math.max(10, Math.round((secs / maxHour) * 100)) : 6;
            return (
              <div key={hour} className="st-card__col" title={`${String(hour).padStart(2, "0")}:00 · ${formatDuration(secs)}`}>
                <span className={`st-card__bar ${secs === 0 ? "st-card__bar--muted" : ""}`} style={{ height: `${pct}%` }} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="st-card__chart st-card__chart--week">
          {snap.week.map((pt) => {
            const pct = pt.totalSecs > 0 ? Math.max(10, Math.round((pt.totalSecs / maxWeek) * 100)) : 6;
            return (
              <div key={pt.date} className="st-card__col" title={`${pt.date} · ${formatDuration(pt.totalSecs)}`}>
                <span className={`st-card__bar ${pt.totalSecs === 0 ? "st-card__bar--muted" : ""}`} style={{ height: `${pct}%` }} />
                <span className="st-card__col-label">{pt.date.slice(5)}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="st-card__stats">
        <div className="st-card__stat">
          <span className="st-card__stat-k">Longest focus</span>
          <span className="st-card__stat-v">{formatDuration(snap.longestFocusSecs)}</span>
        </div>
        <div className="st-card__stat">
          <span className="st-card__stat-k">App switches</span>
          <span className="st-card__stat-v">{snap.appSwitches}</span>
        </div>
        <div className="st-card__stat">
          <span className="st-card__stat-k">First use</span>
          <span className="st-card__stat-v">{formatMinutesOfDay(snap.firstUseMin)}</span>
        </div>
      </div>

      <div className="st-card__head">
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>Most used</span>
        <div className="st-card__tabs" role="tablist" aria-label="Breakdown">
          <button
            type="button"
            className={`st-card__tab ${listTab === "apps" ? "st-card__tab--on" : ""}`}
            onClick={() => setListTab("apps")}
          >
            Apps
          </button>
          <button
            type="button"
            className={`st-card__tab ${listTab === "websites" ? "st-card__tab--on" : ""}`}
            onClick={() => setListTab("websites")}
          >
            Websites
          </button>
        </div>
      </div>

      <div className="st-card__list">
        {listTab === "apps" ? (
          snap.topApps.length > 0 ? (
            snap.topApps.map((app) => {
              const pinned = settings.screenTime.pinnedApp === app.name;
              return (
                <div key={app.name} className="st-card__row">
                  <span className="st-card__name">{app.name}</span>
                  <span className="st-card__time">{formatDuration(app.secs)}</span>
                  <button
                    type="button"
                    className={`st-card__pin ${pinned ? "st-card__pin--on" : ""}`}
                    onClick={() => togglePin(app.name)}
                    title={pinned ? "Unpin from dock tile" : "Pin to dock tile"}
                  >
                    {pinned ? "Pinned" : "Pin"}
                  </button>
                </div>
              );
            })
          ) : (
            <div className="st-card__empty">No app activity recorded yet today.</div>
          )
        ) : snap.topWebsites.length > 0 ? (
          snap.topWebsites.map((site) => (
            <div key={site.name} className="st-card__row">
              <span className="st-card__name">{site.name}</span>
              <span className="st-card__time">{formatDuration(site.secs)}</span>
            </div>
          ))
        ) : (
          <div className="st-card__empty">
            {settings.screenTime.trackWebsites
              ? "No browser activity recorded yet today."
              : "Browser title tracking is turned off."}
          </div>
        )}
      </div>

      <div className="st-card__foot">
        <span>Daily summary</span>
        <div className="st-card__foot-controls">
          <input
            type="time"
            className="st-card__time-input"
            value={settings.screenTime.dailySummaryTime}
            aria-label="Daily summary time"
            onChange={(e) =>
              settings.update({
                screenTime: { ...settings.screenTime, dailySummaryTime: e.target.value || "18:00" },
              })
            }
          />
          <button
            type="button"
            className={`st-card__pin ${settings.automations.screenTimeSummary ? "st-card__pin--on" : ""}`}
            onClick={() =>
              settings.update({
                automations: {
                  ...settings.automations,
                  screenTimeSummary: !settings.automations.screenTimeSummary,
                },
              })
            }
          >
            {settings.automations.screenTimeSummary ? "On" : "Off"}
          </button>
        </div>
      </div>
      </div>
    </Card>
  );
}

export default defineWidget<ScreenTimeSnapshot>({
  id: "screen-time",
  name: "Screen Time",
  description: "Tracks active apps and optional browser titles locally with daily and weekly summaries.",
  category: "productivity",
  width: 3.71,
  cardWidth: 360,
  isNew: true,
  sample: SAMPLE_SCREENTIME,
  Tile: ScreenTimeTile,
  Card: ScreenTimeCard,
  provider: screentimeProvider,
});
