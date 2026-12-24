<div align="center">

<img src="docs/images/banner.webp" alt="Shelf: the Windows taskbar, rebuilt as a glass dock full of live widgets. The dock runs along the bottom of the screen, with the Claude usage, Screen Time and weather cards open above it." />

<br />

**A glass dock that replaces the Windows taskbar.**<br />
Your apps, your system controls and 109 live widgets in one bar. Free, open source, no account.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Windows 10 | 11](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4)
![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-stable-black?logo=rust)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)

[**Features**](#features) · [**Widgets**](#widgets) · [**Installation**](#installation) · [**Write a widget**](#write-a-widget)

</div>

## Why Shelf

The Windows taskbar shows you icons and a clock. Everything else, you open an app to check. Shelf
puts it in the bar instead: how much of your AI limit is left, what you earned today, when the next
meeting starts, what's playing.

- **It replaces the taskbar.** Pinned apps, open windows, jump lists, live previews, `Win+T`. It
  reserves its space like the real one and steps aside for fullscreen games.
- **It looks like glass.** A refraction shader bends whatever is behind the dock, live. Five other
  styles if you'd rather keep it plain.
- **It gives the taskbar back.** When you quit, after a crash, and within seconds if the process is
  killed.
- **It is yours.** No licence, no account, no telemetry. If a widget doesn't exist yet, you can
  [write it](#write-a-widget) in one file.

Shelf is an open-source alternative to [Lumabar](https://lumabar.xyz), which showed how good a
Windows dock can be.

## A look inside

<table>
<tr>
<td width="33%" align="center" valign="top"><img src="docs/images/screen-time.webp" alt="Screen Time card: 4 h 28 min today, a chart by the hour and the most used apps" /><br /><b>Screen Time</b><br />Which apps you used and when, by day or week. It never leaves your PC.</td>
<td width="33%" align="center" valign="top"><img src="docs/images/ai-limits.webp" alt="Claude card with session and weekly usage bars, and a warning about the current pace" /><br /><b>AI limits</b><br />What's left of your session and your week, and when you'll run out at this pace.</td>
<td width="33%" align="center" valign="top"><img src="docs/images/quick-settings.webp" alt="Quick Settings card with toggles, brightness and volume" /><br /><b>Quick Settings</b><br />Wi-Fi, Bluetooth, night light, brightness and volume, right above the dock.</td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><img src="docs/images/weather.webp" alt="Weather card in light mode, with the hourly and five-day forecast" /><br /><b>Weather, in light mode</b><br />Dark and light follow Windows, or stay on the one you pick.</td>
<td width="33%" align="center" valign="top"><img src="docs/images/sound.webp" alt="Sound card with the output device and a volume slider per app" /><br /><b>Sound</b><br />Switch output and set the volume of each app.</td>
<td width="33%" align="center" valign="top"><img src="docs/images/app-group.webp" alt="A group of four apps called Work, open above the dock" /><br /><b>App groups</b><br />Hold one app over another to group them. Folders and files fit on the dock too.</td>
</tr>
</table>

<sub>Rendered from the app with sample data. The lettered squares stand in for app icons.</sub>

## Installation

**[Download the latest installer](https://github.com/NoahCherel/Shelf/releases/latest)** (the
`-setup.exe` file) and run it. It needs 64-bit Windows 10 or 11, and installs for your account only.

> [!NOTE]
> The installer isn't code-signed, so SmartScreen may show "Windows protected your PC". Choose
> **More info**, then **Run anyway**. Each release lists its installer's SHA-256 if you want to check it.

Shelf doesn't update itself: **Settings → About → Check for updates** tells you when a new version is out.

**First steps on the dock**

1. **Right-click the dock → Widgets…** and click a tile to add or remove it.
2. **Drag** widgets along the dock to reorder them, or hold one over another to make a folder.
3. **Click a tile** to open its card. Widgets that need an account ask for it there, and show sample
   data until then.
4. **Right-click the dock → Settings** for the style, the size, the screen and launch at startup.

> [!TIP]
> If the Windows taskbar is ever stuck, press `Win+R` and run
> `"%LOCALAPPDATA%\Shelf\shelf.exe" --restore-taskbar` to bring it back. With `--quit` instead, it
> closes a running dock cleanly.

### Build from source

**You need** [Node.js](https://nodejs.org) 22 or newer, [Rust](https://rustup.rs) stable with the MSVC
toolchain, and the [Tauri 2 prerequisites](https://tauri.app/start/prerequisites/) for Windows.
Windows 11 already has the [WebView2 runtime](https://developer.microsoft.com/microsoft-edge/webview2/);
Windows 10 may need it.

```sh
git clone https://github.com/NoahCherel/Shelf.git
cd Shelf
npm install
npm run tauri build -- --no-bundle
src-tauri\target\release\shelf.exe
```

To get an installer instead, run `npm run tauri build`. It lands in
`src-tauri\target\release\bundle\nsis\`.

## Features

### The dock

- **Six styles**: Liquid Glass, iOS Glass, Midnight, Black, White and Clear, each in dark and light,
  with an accent colour of your choice or the one of the album that's playing.
- **Top or bottom**, as a centred pill or the full width of the screen, at the size you like.
- **Any monitor**: one screen, a dock on every screen, or a dock that follows the pointer.
- **Auto-hide**, float over windows, or reserve the space like the taskbar does.
- **Folders** of widgets, free ordering, and a lock once it's how you want it.

### Apps and windows

- Pinned and open apps, Store apps included, with **jump lists** and drag to pin.
- **Live previews** on hover. Rest on one to bring that window forward until the pointer leaves.
- **Win+T** walks the open apps with the arrow keys, as on the Windows taskbar.
- Mac-like touches: icons bounce at launch and when an app wants attention, swell under the pointer
  if you like, and recently closed apps stay within reach.

### System controls

- **Sound, Wi-Fi, Bluetooth, Quick Settings, Search and Notifications** each have their own card,
  above the tile you clicked.
- The chevron opens Windows' own hidden-icons grid above the dock.

### Automations

- A toast when an **AI limit** reaches 80%, then 95%: Claude, ChatGPT, Gemini, Grok, GLM or Cursor.
- **Music pauses** about a minute before a meeting.
- A reminder three days before a **subscription renews**.
- GitHub **review requests become to-dos**.
- Daily and weekly Screen Time summaries.
- **Quiet hours** hold every alert until they end.

## Widgets

109 widgets in 13 categories. They only run while they're on the dock.

<img src="docs/images/maker-dock.webp" alt="A dock for running a small business: total revenue, Polar, Plausible visitors, GitHub, Linear, CPU and RAM, and the clock" />

| Category | Widgets |
| --- | --- |
| **Clocks** (14) | Clock, Clock & Weather, Today, Date, Day Number, 7 Days, Flip Clock, Segment Clock, three analog faces, World Clock, World Clocks, World Time |
| **Productivity** (9) | Calendar (your iCal feeds), Day Timeline, To-dos, Notes, Pomodoro, Timer, Stopwatch, Screen Time, Currency |
| **System** (17) | Status (Wi-Fi, sound, battery, notifications), System Stats, CPU, RAM, Temperature, Network, Battery, Brightness, Quick Toggles, Microphone, Language, Theme Toggle, Minimal Theme, Tray, Day, Month and Year Progress |
| **Apps & Files** (11) | Apps (pins and open windows), Search, Commands, Downloads, Recently Opened, Recent Screenshots (with text recognition), Screenshot Capture, Storage, Recycle Bin, Trash, Show Desktop |
| **Media & Audio** (5) | Now Playing in four sizes, Audio Output |
| **Weather** (7) | Weather, Weather Status, Weather Details, Hourly, Today & Forecast, Weather Forecast, Sunrise & Sunset |
| **AI** (10) | Claude Usage, Claude Plan Usage, ChatGPT Usage, Gemini (Antigravity), Cursor Usage, Grok Usage, GLM Usage, DeepSeek Balance, OpenCode Usage, OpenCode Plan Usage |
| **Finance** (15) | Stripe, Polar, Dodo Payments, Shopify, Lemon Squeezy, Paddle and Gumroad, each as a number or a chart, and Total Revenue across them |
| **Analytics** (4) | DataFast, Plausible, Dub, Google Search Console |
| **Developer** (3) | Linear, Resend, Supabase |
| **Online & Mail** (7) | GitHub Activity, GitHub, GitHub Overview, Gmail, LeetCode Stats, Metric (a price such as BTC), Wallpaper Gallery |
| **Social** (4) | Instagram, TikTok, X, YouTube |
| **Stocks** (3) | Stock, Stock Chart, Stock Watchlist |

<img src="docs/images/widget-picker.webp" alt="The widget picker, with every widget sorted by category and a search field" />

## Your data

- **No telemetry, no account.** Settings, notes and history stay in `%APPDATA%\Shelf`. Widgets talk
  directly to the service they show, and to nothing in between.
- **Keys are encrypted** with Windows DPAPI. They are added to requests in Rust, only over HTTPS, and
  never reach a web page.
- **Screen Time stays on this PC.** It notes the app in front every five seconds and keeps 90 days.
  Websites are off by default; turned on, only the site's name is kept (YouTube, not the video),
  never from a private window.
- **Feedback reports go nowhere on their own.** Shelf copies or saves them for you to send, without
  your keys or calendar links.

**Where AI usage comes from**

| Widget | Source |
| --- | --- |
| Claude | Claude Code's status line feed and local logs. OAuth tokens are never read |
| ChatGPT | The Codex CLI's local session logs |
| Gemini, Grok | Their official command-line tools. Credential files are never read |
| OpenCode | Its local database, offline |
| Cursor | Cursor's own API, with the sign-in token already on your PC. It is read when needed, sent only to Cursor and never saved by Shelf |
| GLM, DeepSeek | Their API, with a key you paste |

## How it works

```
 Windows                       Rust core (Tauri 2)                 WebView2 windows (React)
┌────────────────────┐       ┌───────────────────────────┐       ┌─────────────────────────┐
│ taskbar, appbar    │ <───> │ shell · apps · system     │ <───> │ dock · cards · previews │
│ windows, icons     │       │ glass: screen capture     │ ────> │ Liquid Glass shader     │
│ sound, Wi-Fi, ...  │       │ store: JSON in %APPDATA%  │       │ picker · settings       │
└────────────────────┘       │ secrets (DPAPI) ──> net   │       └─────────────────────────┘
                             └─────────────┬─────────────┘
                                           │ HTTPS
                              Stripe, GitHub, weather, ...
```

The Rust side is the only one that touches Windows, the disk and your keys. The pages ask it for
data and draw. When nothing moves on screen, nothing is redrawn.

## Questions

**Is it finished?** Yes: the planned features are in, all 109 widgets included. It has been used
mostly on Windows 11 with one screen, so Windows 10, multi-monitor setups and the less common services
are where a [bug report](https://github.com/NoahCherel/Shelf/issues) helps most.

**Does it change Windows for good?** No. Shelf hides the taskbar while it runs and puts it back when
it stops. It doesn't patch or replace any Windows file.

**Why is the dock missing from my screenshots?** With the glass styles, it is left out of captures so
it doesn't see itself in the glass. Turn on **Settings → Show in screenshots** to include it, with a
solid background.

**Do Win+A, Win+S and Win+N open Shelf's cards?** No, they still open Windows' own panels. Shelf only
uses `Win+T`, and `Alt+T` to open your to-dos from any app.

## Write a widget

Create `src/widgets/<id>/index.tsx` and export a definition:

```tsx
import { defineWidget } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";

export default defineWidget<string>({
  id: "hello",
  name: "Hello",
  description: "Says hello.",
  category: "system",
  width: 1,
  sample: "hello",
  Tile: ({ data }) => <Tile width={1}>{data}</Tile>,
});
```

That's all: it shows up in the picker, with search and categories. To remove a widget, delete its
folder. Open `?w=gallery&all=1` in a regular browser to see every widget with its sample data.

### Fitting in

New widgets should look like they were always there. The measured values are in the
[design system](docs/lumabar/03-design-system.md).

- **Size everything from `--T`**, the tile height, and use the type scale (`--fs-hero` down to
  `--fs-micro`).
- **Colours come from tokens:** `--fg`, `--muted`, `--accent`, `--good`, `--warn`, `--error`,
  `--track`, `--hairline`. A hard-coded `#30d158` won't follow light mode or the accent, and a
  variable missing from [`tokens.css`](src/design/tokens.css) silently turns transparent.
- **Reuse before you draw.** `Tile`, `Card`, `Row`, `Bar`, `Ring`, `Sparkline` and `ConnectCard` are
  in [`src/design/parts/`](src/design/parts). A number with a logo in the corner is the Stripe tile's
  form (`stat-tiles.css`, `RevenueTile`); a ring with a value inside is `Gauge`; a provider's logo is
  `BrandLogo`; a text field in a card is `card-field`.
- **A tile is a column.** `.tile` lays its children out vertically; a row needs
  `flex-direction: row`.
- **Show it on the bench.** Add a scene to [`scenes.tsx`](src/windows/bench/scenes.tsx) with the tile
  in a dock and its card open, look at it, then store its picture.

## Project structure

```
src-tauri/src/
├── shell/          Taskbar, appbar, dock and card windows, keyboard, toasts
├── apps/           Pins, open windows, icons, jump lists, previews
├── system/         Sound, Wi-Fi, Bluetooth, battery, sensors, media, files, Screen Time
├── search/         Apps and files for the Search card
├── glass/          Screen capture for Liquid Glass
├── secrets.rs      Keys, encrypted with DPAPI
├── net.rs          HTTP, where keys are added to requests
├── store.rs        JSON files under %APPDATA%\Shelf\data
└── *_usage.rs      Usage sources for the AI widgets
src/
├── widgets/        One folder per widget; shared parts in _shared
├── core/           Widget contract, registry, layout, settings, timers, to-dos
├── providers/      Where widgets get their data
├── automations/    Limit alerts, meeting pause, renewals, summaries
├── panels/         Sound, Wi-Fi, Bluetooth, Quick Settings, Search, Notifications
├── design/         Tokens, styles, shared parts, the glass shader
└── windows/        Dock, card, previews, picker, settings, menu, gallery, bench
docs/               Design notes, plans and manual checks
```

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | The app with hot reload |
| `npm test` | Frontend unit tests (Vitest) |
| `cargo test --lib` (in `src-tauri`) | Rust tests; never touches the real taskbar |
| `npm run bench` | Renders every scene in headless Edge and compares it with [`src/test/baselines/`](src/test/baselines). Add `-- --update` to accept new pictures, after looking at them |
| `sh src/test/e2e.sh <folder>` | Drives the built app through WebView2's debug port. Hides the taskbar |
| `sh src/test/measure.sh` | CPU and memory, at rest and in motion. Hides the taskbar |
| `node src/test/preview.mjs <command>` | A preview instance beside yours, with its own data. Refuses anything that changes the machine |

`?w=bench&scene=<id>` shows a single bench scene in a regular browser. Checks that need real hardware
are listed in [`docs/manual-checks.md`](docs/manual-checks.md).

## Contributing

Issues and pull requests are welcome.

1. Fork the repository and create a branch from `main`.
2. Make your change, with tests where it adds logic.
3. Run `npm test`, `cargo test --lib` and `npm run bench`.
4. Open a pull request describing what changed and why, with a screenshot for anything visual.

## Acknowledgements

- [Lumabar](https://lumabar.xyz), the paid app whose idea Shelf follows. If you like what it does and
  want to support its author, buy it. The study of its public pages that Shelf was built from is in
  [`docs/lumabar/`](docs/lumabar/README.md).
- [Tauri](https://tauri.app), which makes a dock like this possible in Rust and React.

## License

[MIT](LICENSE) © 2026 Noah Cherel

Shelf is an independent project. It isn't affiliated with, endorsed by or connected to Lumabar or its
author, and contains none of Lumabar's code, images or text. Claude, ChatGPT, Gemini, GitHub, Stripe,
Windows and the other names and marks shown by widgets belong to their owners, and appear only to say
which service a widget connects to.
