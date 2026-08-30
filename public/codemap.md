# public/

## Responsibility
Client-side presentation layer for SIMUKA — a no-build, single-page frontend served statically by Express. Owns all UI state, view switching, DOM rendering, and the fetch calls to the backend API. No framework, no bundler: vanilla JS + HTML + CSS.

## Design
- **Single IIFE (app.js)**: Everything lives in one `(() => { "use strict"; ... })()` closure. A central `state` object holds all client state (scenarios, packages, tutorials, settings, chat history, current view, SSH abort controller/context).
- **DOM helpers**: `$`/`$$` query helpers and an `el(tag, attrs, ...children)` element factory that maps `class`/`html`/`on*`/attributes — used everywhere for safe DOM construction. `escapeHtml()` guards text injection.
- **View switching**: `showView(name)` toggles `.nav__tab` active state and `.view` sections by `id="view-<name>"`. Four views: `buat` (Buat Soal), `nilai` (Nilai Konfigurasi), `tutorial` (Jobsheet Latihan), `settings`.
- **SSE streaming (readSSE)**: Parses Server-Sent Events delimited by `\n\n`, decoding `data: {json}` frames incrementally with a buffer. Used for the live SSH audit stream.
- **Assessment UX**: `renderIssueCard()` renders each issue with progressive hint levels — L1 always shown, L2 ("Hint Lagi") and L3 ("Kasih Tahu Jawaban") revealed on click, with a copyable `fixCommands` code block and a "command is only a suggestion" warning. `withButton()` toggles busy/loading state around async actions.
- **Chat widget**: Floating assistant panel (all views) that posts `messages` + a `context` payload (active view, packageId, current scenario, latest tutorial, SSH output) to `/api/chat`.
- **Settings**: `loadSettings()` reflects server config status (env vs panel, 30-min expiry) without ever receiving the API key back; the key field is left blank and only sent when provided.

## Flow
1. `init()` runs on load: `Promise.allSettled([loadPackages(), loadSettings()])` then `refreshScenarioOptions()`.
2. User picks a package → `loadPackageElements()` fetches `/api/packages/:id` to fill the element `<select>`.
3. Generate scenario/tutorial → POST to `/api/scenarios/generate` or `/api/tutorials/generate` → result rendered via `renderScenarioResult()` / `renderTutorialResult()` (shared `renderResultHeader()`).
4. Assess: user either runs SSH Live (`/api/assess/ssh`, streamed via `readSSE` into a terminal log) or pastes output (`/api/assess/paste`). Both funnel into `analyzeAndRender()` → `renderResults()`.
5. "Buka di Nilai Konfigurasi" (`activateAndAssess`) jumps to the nilai view, selects the item, and activates it.

## Integration
- **Consumed by**: served statically by `server.js` (`express.static(PUBLIC)`), works locally and on Vercel.
- **Depends on**: backend endpoints in `server.js` (see `src/codemap.md` Integration); Google Fonts (Inter, JetBrains Mono) via CDN.
- **Files**: `index.html` (structure + all forms/panels), `app.js` (all logic), `style.css` (styling, BEM-ish class naming).
- **API contract**: `app.js` is the sole consumer of the backend JSON shapes; `publicView()` outputs in `src/` are designed to match what these renderers expect.
