# api/

## Responsibility
Vercel serverless deployment adapter. Exposes the Express app as a single serverless function so the whole SIMUKA backend runs on Vercel's platform.

## Design
- **Single entry (index.js)**: `require('../server.js')` and re-export the app as the module. `server.js` only binds a port when `require.main === module`, so on Vercel it never listens — it just exports the Express app.
- **Rewrite-based routing**: A `vercel.json` rewrite sends EVERY request (including deep paths like `/api/scenarios/generate`) to this function, preserving the original URL so Express can route it. This is deliberate: Vercel's optional catch-all `api/[[...slug]].js` does NOT reliably match multi-segment paths and returns its own 404 for them.

## Flow
1. Vercel receives a request → rewrite rule forwards it to `api/index.js`.
2. `api/index.js` hands the request to the Express app from `server.js`.
3. Express routes it (static `public/` or `/api/*` handlers) and returns the response.

## Integration
- **Consumed by**: Vercel platform (deployment target).
- **Depends on**: `server.js` (the full Express app) and `vercel.json` (rewrite config).
- **Note**: On Vercel the filesystem is read-only, so `store.js` persistence is best-effort (swallowed errors) and LLM credentials come from `LLM_*` env vars or the 30-min session cookie — never from disk.
