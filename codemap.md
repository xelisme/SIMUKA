# Repository Atlas: SIMUKA — Simulasi UKK TKJ 2026

## Project Responsibility
A student-first web app for UKK TKJ 2026 (SMK Teknik Komputer dan Jaringan) practice and grading. It generates practice scenarios (soal) and guided jobsheets (tutorials) from the official UKK TKJ 2026 competency data, then grades a student's real network-device output — either by live read-only SSH audit or by pasting command output. The AI acts as a juri (grader) that never mutates the device. This is a **latihan + panduan companion, NOT a simulator**: students practice on their own tools (Packet Tracer, WinBox, WebUI controllers, real gear) and are graded read-only.

## System Entry Points
- `server.js`: Express app — all HTTP routes, static serving of `public/`, per-request LLM settings middleware, SSE SSH audit endpoint. Binds port only when run directly (`node server.js`).
- `api/index.js`: Vercel serverless adapter (re-exports the Express app; `vercel.json` rewrites all `/api/*` here).
- `package.json`: Dependency manifest (`express`, `cookie-parser`, `ssh2`), `start`/`dev` scripts, Node >=18.
- `render.yaml`: Render deployment config (optional `LLM_*` env vars, `COOKIE_SECRET`).
- `vercel.json`: Vercel rewrite + function config (60s max duration).
- `data/ukk2026.json`: Force-added data backbone — the single source of truth for UKK TKJ 2026 packages (P1–P4), units, elements, work steps, equipment, example tasks. (Other `data/*.json` are runtime state, gitignored.)

## Directory Map (Aggregated)
| Directory | Responsibility Summary | Detailed Map |
|-----------|------------------------|--------------|
| `src/` | Backend service layer: LLM transport, prompt builders (scenarios/tutorial/assess/chat), read-only SSH auditing, JSON-file persistence, package loader. | [View Map](src/codemap.md) |
| `public/` | No-build vanilla JS/HTML/CSS SPA: all UI state, view switching, DOM rendering, SSE streaming, fetch calls to the API. | [View Map](public/codemap.md) |
| `api/` | Vercel serverless deployment adapter exposing the Express app as one function. | [View Map](api/codemap.md) |

## Cross-Cutting Notes
- **Read-only guarantee**: `src/ssh.js` enforces a strict allowlist + mutation blocklist so audits never alter a device; the frontend surfaces this as a "READ-ONLY" banner and "command is only a suggestion" warnings.
- **LLM settings precedence**: GUI Settings panel (30-min signed cookie) → `LLM_*` env vars → unconfigured. On Vercel (read-only fs) persistence is best-effort.
- **API contract**: `public/app.js` is the sole consumer of the backend JSON shapes; `publicView()` in `src/` modules defines what the client sees (hidden criteria/audit commands never leave the server).
