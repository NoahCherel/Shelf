import { useId } from "react";
import { CATEGORIES } from "../../core/categories";
import type { WidgetDef } from "../../core/widget";
import { ClaudeLogo } from "./ClaudeLogo";
import { OpenCodeLogo } from "./OpenCodeLogo";
import { StripeLogo } from "./StripeCard";
import "./ai-usage.css";
import "./claude.css";
import "./stripe.css";

function GeminiGlyph() {
  const gradId = useId();
  return (
    <span className="ai-logo--white" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4285f4" />
            <stop offset="55%" stopColor="#6c63ff" />
            <stop offset="100%" stopColor="#9b72cb" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.2c.6 4.7 4.1 8.2 8.8 8.8-4.7.6-8.2 4.1-8.8 8.8-.6-4.7-4.1-8.2-8.8-8.8 4.7-.6 8.2-4.1 8.8-8.8Z"
          fill={`url(#${gradId})`}
        />
      </svg>
    </span>
  );
}

/** Crisp brand/widget icon used inside a dock folder's 2x2 mini-grid. */
export function WidgetGlyph({ def }: { def: WidgetDef | undefined }) {
  const id = def?.id ?? "";

  if (id === "claude-usage" || id === "claude-plan-usage") return <ClaudeLogo />;
  if (id === "opencode-usage" || id === "opencode-plan-usage") return <OpenCodeLogo />;
  if (id === "stock" || id === "stock-chart" || id === "stock-watchlist") {
    return (
      <span className="wglyph" style={{ background: "#30d158" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 16l5-5 4 4 7-7" />
          <path d="M15 8h5v5" />
        </svg>
      </span>
    );
  }

  if (id === "x-profile") {
    return (
      <span className="wglyph" style={{ background: "#111111", color: "#fff", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        𝕏
      </span>
    );
  }

  if (id === "tiktok") {
    return (
      <span className="wglyph" style={{ background: "#111111", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        TT
      </span>
    );
  }

  if (id === "youtube") {
    return (
      <span className="wglyph" style={{ background: "#ff0000", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        YT
      </span>
    );
  }

  if (id === "instagram") {
    return (
      <span className="wglyph" style={{ background: "#e1306c", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        IG
      </span>
    );
  }

  if (id === "gmail") {
    return (
      <span className="wglyph" style={{ background: "#ea4335" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="16" height="12" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      </span>
    );
  }

  if (id === "github" || id === "github-overview") {
    return (
      <span className="wglyph" style={{ background: "#24292f", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        GH
      </span>
    );
  }

  if (id === "metric") {
    return (
      <span className="wglyph" style={{ background: "#ff9f0a", color: "#111", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        ₿
      </span>
    );
  }

  if (id === "wallpaper-gallery") {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="5" width="16" height="14" rx="2.5" />
          <path d="m7 15 3.5-3.5 3 3 2.5-2.5L19 15" />
        </svg>
      </span>
    );
  }

  if (id === "leetcode-stats") {
    return (
      <span className="wglyph" style={{ background: "#ff9f0a", color: "#111", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        LC
      </span>
    );
  }

  if (id === "resend") {
    return (
      <span className="wglyph" style={{ background: "#111111", color: "#fff", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        R
      </span>
    );
  }

  if (id === "linear") {
    return (
      <span className="wglyph" style={{ background: "#5e6ad2", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        Ln
      </span>
    );
  }

  if (id === "supabase") {
    return (
      <span className="wglyph" style={{ background: "#3ecf8e", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        Sb
      </span>
    );
  }

  if (id === "datafast-chart") {
    return (
      <span className="wglyph" style={{ background: "#ff6b2c", color: "#fff", fontWeight: 800, fontSize: 11 }} aria-hidden="true">
        DF
      </span>
    );
  }

  if (id === "plausible") {
    return (
      <span className="wglyph" style={{ background: "#5850ec", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        Pl
      </span>
    );
  }

  if (id === "dub") {
    return (
      <span className="wglyph" style={{ background: "#111111", color: "#fff", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        d
      </span>
    );
  }

  if (id === "google-search-console") {
    return (
      <span className="wglyph" style={{ background: "#4285f4", color: "#fff", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        G
      </span>
    );
  }

  if (id === "total-revenue") {
    return (
      <span className="wglyph" style={{ background: "#30d158" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 7v10M14.5 9.5c0-1-1.1-1.5-2.5-1.5s-2.5.6-2.5 1.7 1 1.6 2.5 1.8 2.5.7 2.5 1.8-1.1 1.7-2.5 1.7-2.5-.6-2.5-1.6" />
        </svg>
      </span>
    );
  }

  if (id === "polar" || id === "polar-chart") {
    return (
      <span className="wglyph" style={{ background: "#0062ff", color: "#fff", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        P
      </span>
    );
  }

  if (id === "dodo-payments" || id === "dodo-chart") {
    return (
      <span className="wglyph" style={{ background: "#111111", color: "#fff", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        D
      </span>
    );
  }

  if (id === "shopify" || id === "shopify-chart") {
    return (
      <span className="wglyph" style={{ background: "#95bf47", color: "#fff", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        S
      </span>
    );
  }

  if (id === "lemon-squeezy" || id === "lemon-squeezy-chart") {
    return (
      <span className="wglyph" style={{ background: "#ffc233", color: "#111", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        L
      </span>
    );
  }

  if (id === "paddle" || id === "paddle-chart") {
    return (
      <span className="wglyph" style={{ background: "#3b82f6", color: "#fff", fontWeight: 800, fontSize: 12 }} aria-hidden="true">
        Pa
      </span>
    );
  }

  if (id === "gumroad" || id === "gumroad-chart") {
    return (
      <span className="wglyph" style={{ background: "#ff90e8", color: "#111", fontWeight: 800, fontSize: 13 }} aria-hidden="true">
        G
      </span>
    );
  }

  if (id === "stripe" || id === "stripe-chart") return <StripeLogo />;
  if (id === "gemini-usage") return <GeminiGlyph />;

  if (id === "chatgpt-usage") {
    return (
      <span className="ai-logo--white" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.2a4.3 4.3 0 0 1 4.1 3A4.3 4.3 0 0 1 19 12a4.3 4.3 0 0 1-2.9 5.8A4.3 4.3 0 0 1 12 20.8a4.3 4.3 0 0 1-4.1-3A4.3 4.3 0 0 1 5 12a4.3 4.3 0 0 1 2.9-5.8A4.3 4.3 0 0 1 12 3.2Z" />
          <polygon points="12,8.4 15.1,10.2 15.1,13.8 12,15.6 8.9,13.8 8.9,10.2" />
        </svg>
      </span>
    );
  }

  if (id === "grok-usage") {
    return (
      <span className="ai-logo--dark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="7.2" stroke="#f5f5f7" strokeWidth="2.3" />
          <path d="M8.2 15.8 17.5 6.5" stroke="#f5f5f7" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (id === "deepseek-balance") {
    return (
      <span className="ai-logo--blue" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M4.5 14.5c1.2 2.8 4.4 4.5 8 4.5 4.2 0 7-2.6 7-5.9 0-2.5-1.6-4.5-4.3-4.9-.8-2.2-2.7-3.4-5.2-3.4-1.5 0-2.8.5-3.8 1.4 1.3.2 2.2 1 2.4 2.1-2.5.9-4.1 3.3-4.1 6.2Z"
            fill="#ffffff"
          />
          <circle cx="14.6" cy="11.8" r="1.2" fill="#4d6bfe" />
        </svg>
      </span>
    );
  }

  if (id === "glm-usage") {
    return (
      <span className="ai-logo--teal" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M5.5 6.5h13L6.2 17.5h12.3" stroke="#6ee7b7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  if (id === "cursor-usage") {
    return (
      <span className="ai-logo--dark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M12 3.2 19.6 7.6v8.8L12 20.8 4.4 16.4V7.6L12 3.2Z" stroke="#f5f5f7" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 3.2v17.6M19.6 7.6 12 12 4.4 7.6" stroke="#f5f5f7" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  if (id === "github-activity") {
    return (
      <span className="wglyph" style={{ background: "#24292f" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="#ffffff">
          <path d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.2-3.3-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.6.6.7 1 1.6 1 2.7 0 3.8-2.3 4.6-4.5 4.9.4.3.7.9.7 1.9v2.7c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.5Z" />
        </svg>
      </span>
    );
  }

  if (id === "clock" || id === "flip-clock" || id === "segment-clock") {
    return (
      <span className="wglyph" style={{ background: "#1c1c1e" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8.2" />
          <path d="M12 7.5V12l3.2 2" />
        </svg>
      </span>
    );
  }

  if (id === "analog-classic" || id === "analog-classic-dark" || id === "analog-minimal") {
    const dark = id !== "analog-classic";
    return (
      <span className="wglyph" style={{ background: dark ? "#1c1c1e" : "#f5f5f7" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke={dark ? "#ffffff" : "#1c1c1e"} strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 7v5l3 2" stroke="#0a84ff" />
          <circle cx="12" cy="12" r="1.3" fill="#ff453a" stroke="none" />
        </svg>
      </span>
    );
  }

  if (id === "world-clocks" || id === "world-clock" || id === "world-time") {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M4.5 12h15M12 4a11 11 0 0 1 0 16M12 4a11 11 0 0 0 0 16" />
        </svg>
      </span>
    );
  }

  if (id === "today" || id === "date" || id === "day-number" || id === "seven-days") {
    return (
      <span className="wglyph" style={{ background: "#ff453a" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
          <path d="M4 10h16M8.5 3.5v3M15.5 3.5v3" />
        </svg>
      </span>
    );
  }

  if (
    id === "clock-and-weather" ||
    id === "weather" ||
    id === "weather-details" ||
    id === "weather-forecast" ||
    id === "today-and-forecast" ||
    id === "weather-status" ||
    id === "hourly" ||
    id === "sunrise-and-sunset"
  ) {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="15" cy="9" r="3.6" fill="#ffd60a" />
          <path d="M6.8 18.2h9.4a3.3 3.3 0 0 0 .3-6.6 4.7 4.7 0 0 0-9-1.2 3.4 3.4 0 0 0-.7 7.8Z" fill="#ffffff" />
        </svg>
      </span>
    );
  }

  if (id === "battery") {
    return (
      <span className="wglyph" style={{ background: "#30d158" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="3.5" y="7.5" width="15" height="9" rx="2" stroke="#ffffff" strokeWidth="2" />
          <rect x="6" y="10" width="9" height="4" rx="0.8" fill="#ffffff" />
          <path d="M20.5 10.2v3.6" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (id === "search") {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="6" />
          <path d="m19 19-3.5-3.5" />
        </svg>
      </span>
    );
  }

  if (id === "commands") {
    return (
      <span className="wglyph" style={{ background: "#30d158" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 8 4 4-4 4" />
          <path d="M12 16h6" />
        </svg>
      </span>
    );
  }

  if (id === "screenshot-capture" || id === "recent-screenshots") {
    return (
      <span className="wglyph" style={{ background: "#bf5af2" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="16" height="12" rx="2.5" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      </span>
    );
  }

  if (id === "recycle-bin" || id === "trash") {
    return (
      <span className="wglyph" style={{ background: "#ff453a" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 7h14" />
          <path d="M9.5 4.5h5" />
          <path d="M7 7l1 11.5a1.5 1.5 0 0 0 1.5 1.5h5a1.5 1.5 0 0 0 1.5-1.5L17 7" />
        </svg>
      </span>
    );
  }

  if (id === "recently-opened") {
    return (
      <span className="wglyph" style={{ background: "#636366" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </svg>
      </span>
    );
  }

  if (id === "downloads") {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4v12" />
          <path d="m7 11 5 5 5-5" />
          <path d="M5 20h14" />
        </svg>
      </span>
    );
  }

  if (id === "storage") {
    return (
      <span className="wglyph" style={{ background: "#ff453a" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="16" height="12" rx="2.5" />
          <path d="M4 14h16" />
        </svg>
      </span>
    );
  }

  if (id === "show-desktop") {
    return (
      <span className="wglyph" style={{ background: "#32ade6" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3.5" y="4.5" width="17" height="12" rx="2" />
          <path d="M8 19.5h8M12 16.5v3" />
        </svg>
      </span>
    );
  }

  if (id === "screen-time") {
    return (
      <span className="wglyph" style={{ background: "#3898ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="6.5" />
          <polyline points="12 9 12 12 14.5 13.5" />
          <path d="M9.5 2.5h5M9.5 21.5h5" />
        </svg>
      </span>
    );
  }

  if (id === "system-stats") {
    return (
      <span className="wglyph" style={{ background: "#32ade6" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5.5 16.5a7.5 7.5 0 1 1 13 0" />
          <path d="M12 12l3.8-3.8" />
        </svg>
      </span>
    );
  }

  if (id === "now-playing" || id === "now-playing-compact" || id === "now-playing-mini" || id === "now-playing-bar") {
    return (
      <span className="wglyph" style={{ background: "#ff375f" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 17.5V6l9-2v11.5" />
          <circle cx="6.5" cy="17.5" r="2.2" fill="#ffffff" />
          <circle cx="15.5" cy="15.5" r="2.2" fill="#ffffff" />
        </svg>
      </span>
    );
  }

  if (id === "audio-output") {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="10 6 6 9.5 3 9.5 3 14.5 6 14.5 10 18 10 6" fill="#ffffff" />
          <path d="M14.5 9a4.5 4.5 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" />
        </svg>
      </span>
    );
  }

  if (id === "tray") {
    return (
      <span className="wglyph" style={{ background: "#8e8e93" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </span>
    );
  }

  if (id === "theme-toggle" || id === "minimal-theme") {
    return (
      <span className="wglyph" style={{ background: "#1c1c1e" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffd60a" strokeWidth="2.1" strokeLinecap="round">
          <path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5Z" />
        </svg>
      </span>
    );
  }

  if (id === "month-progress" || id === "day-progress" || id === "year-progress") {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="#ffffff">
          <circle cx="7" cy="8" r="2" />
          <circle cx="12" cy="8" r="2" />
          <circle cx="17" cy="8" r="2" />
          <circle cx="7" cy="14" r="2" />
          <circle cx="12" cy="14" r="2" opacity="0.45" />
          <circle cx="17" cy="14" r="2" opacity="0.45" />
        </svg>
      </span>
    );
  }

  if (id === "language") {
    return (
      <span className="wglyph" style={{ background: "#5e5ce6" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8h10M10 5v3c0 4.5-2.5 8-5 9.5M7.5 11.5c1.5 2 3.5 3.5 5.5 4.5M14 19l3.5-8 3.5 8M15 16.5h5" />
        </svg>
      </span>
    );
  }

  if (id === "temperature" || id === "cpu" || id === "ram") {
    return (
      <span className="wglyph" style={{ background: id === "ram" ? "#0a84ff" : id === "temperature" ? "#30d158" : "#32ade6" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2">
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      </span>
    );
  }

  if (id === "network") {
    return (
      <span className="wglyph" style={{ background: "#bf5af2" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 5v14M8 19l-3-3M8 19l3-3M16 19V5M16 5l-3 3M16 5l3 3" />
        </svg>
      </span>
    );
  }

  if (id === "microphone") {
    return (
      <span className="wglyph" style={{ background: "#ff375f" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </span>
    );
  }

  if (id === "quick-toggles" || id === "brightness") {
    return (
      <span className="wglyph" style={{ background: id === "brightness" ? "#ff9f0a" : "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" fill="#ffffff" stroke="none" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
        </svg>
      </span>
    );
  }

  if (id === "pomodoro" || id === "timer" || id === "stopwatch") {
    const bg = id === "pomodoro" ? "#ff453a" : id === "timer" ? "#0a84ff" : "#ff9f0a";
    return (
      <span className="wglyph" style={{ background: bg }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round">
          <circle cx="12" cy="13" r="7.5" />
          <path d="M12 9v4l2.5 1.5M9.5 3.5h5" />
        </svg>
      </span>
    );
  }

  if (id === "notes") {
    return (
      <span className="wglyph" style={{ background: "#ffd60a" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#1c1c1e" strokeWidth="2.1" strokeLinecap="round">
          <rect x="5" y="4" width="14" height="16" rx="2.5" />
          <path d="M8.5 9.5h7M8.5 13.5h5" />
        </svg>
      </span>
    );
  }

  if (id === "currency") {
    return (
      <span className="wglyph" style={{ background: "#30d158" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round">
          <path d="M12 4v16M16 7.5c0-1.6-1.8-2.5-4-2.5s-4 .9-4 2.5 1.8 2.4 4 2.8 4 1.2 4 3-1.8 2.7-4 2.7-4-.9-4-2.7" />
        </svg>
      </span>
    );
  }

  if (id === "todos") {
    return (
      <span className="wglyph" style={{ background: "#0a84ff" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 7.5l2 2 3.5-3.5M5 15.5l2 2 3.5-3.5M13 8h6M13 16h6" />
        </svg>
      </span>
    );
  }

  if (id === "calendar" || id === "day-timeline") {
    return (
      <span className="wglyph" style={{ background: "#ff453a" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
          <path d="M4 10h16M8.5 3.5v3M15.5 3.5v3" />
        </svg>
      </span>
    );
  }

  if (id === "system-status") {
    return (
      <span className="wglyph" style={{ background: "#5e5ce6" }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round">
          <path d="M5 8h14M5 16h14" />
          <circle cx="9.5" cy="8" r="2.2" fill="#5e5ce6" />
          <circle cx="14.5" cy="16" r="2.2" fill="#5e5ce6" />
        </svg>
      </span>
    );
  }

  const color = CATEGORIES.find((c) => c.id === def?.category)?.color ?? "#6366f1";
  return (
    <span className="wglyph" style={{ background: color }} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4.5" y="4.5" width="6.5" height="6.5" rx="1.5" />
        <rect x="13" y="4.5" width="6.5" height="6.5" rx="1.5" />
        <rect x="4.5" y="13" width="6.5" height="6.5" rx="1.5" />
        <rect x="13" y="13" width="6.5" height="6.5" rx="1.5" />
      </svg>
    </span>
  );
}
