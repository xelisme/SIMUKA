# src/

## Responsibility
Backend service layer for SIMUKA — the Node.js/Express application logic that sits between the HTTP routes (`server.js`) and the LLM. It owns prompt construction, LLM transport, read-only SSH auditing, and JSON-file persistence. Each module is a focused domain service consumed by the route handlers.

## Design
- **LLM transport (llm.js)**: Thin OpenAI-compatible client. `chat()` POSTs to `{baseURL}/chat/completions` with a transport timeout (AbortController) and a two-variant retry (with `response_format: json_object`, then without) for endpoints that reject the format. `extractJSON()` pulls the first balanced `{...}` object out of arbitrary text (handles markdown fences, SSE `data: [DONE]` markers, prose). `complete()` wraps `chat()` with retry-on-parse-failure for JSON calls (reasoning models sometimes emit empty content first).
- **Settings/store (store.js)**: Single `makeSettings()` factory for the 7-field settings shape (`baseURL, apiKey, model, configured, expired, expiresAt, source`). Precedence: GUI-saved settings → `LLM_*` env vars → unconfigured. 30-min credential expiry (`EXPIRY_MS`). Generic `collection(name, file, metaFields)` factory replaces hand-rolled scenario/tutorial CRUD — `put/get/list` backed by a JSON file with a `pick()` metadata projection for list views.
- **Package loader (packages.js)**: Reads `data/ukk2026.json` (the single source of truth for UKK TKJ 2026 packages/units/elements). `buildDomainBrief()` flattens a package into a compact LLM prompt brief. `searchElements()` does a flattened cross-package search.
- **Materials (materials.js)**: Static TKJ domain intro + `buildMaterialsBlock()` that injects the official package brief into prompts; `jsonOutputInstruction()` shared "reply only JSON" directive.
- **Prompt builders (scenarios.js, tutorial.js, assess.js, chat.js)**: Each builds a domain-specific system/user prompt and parses the LLM's JSON response into a persisted entity. `scenarios.js` has the read-only `AUDIT_CATALOG` and per-level `LEVEL_GUIDE`; `tutorial.js` forces concrete copy-pasteable CLI/GUI steps; `assess.js` builds the juri grading prompt with L1/L2/L3 hint levels; `chat.js` builds a context-aware assistant system prompt.
- **SSH (ssh.js)**: Strict read-only guarantee. `isReadOnly()` rejects any command containing mutation keywords (`MUTATION` regex: add/set/delete/reboot/…, shell interpreters, `>`, `$(`) and only allows a whitelist of read-only prefixes (`ALLOW`: show/display/get/print/ping/cat/ip/ss/systemctl status/…). `runAudit()` streams commands over ssh2, emitting `{event:'command'|'output'|'error'}` callbacks.

## Flow
1. Route handler in `server.js` receives an HTTP request and calls the matching `src/` module with `{ settings: req.llmSettings }`.
2. The module builds a prompt via `materials.buildMaterialsBlock()` + its own prompt builder, then calls `llm.complete(..., { json: true, settings })`.
3. `llm.js` POSTs to the configured endpoint, extracts/parses the JSON, retrying on parse failure.
4. The module normalizes the parsed object into a persisted entity and calls `store.<collection>.put(full)` (JSON file write).
5. A `publicView()` strips hidden fields (e.g. `hiddenCriteria`, `auditCommands`) before returning to the client.
6. For SSH assessment, `server.js` validates each command with `ssh.isReadOnly()` then streams `ssh.runAudit()` output as SSE.

## Integration
- **Consumed by**: `server.js` (all routes) and `api/index.js` (Vercel entry → `server.js`).
- **Depends on**: `data/ukk2026.json` (packages), `data/settings.json` / `data/scenarios.json` / `data/tutorials.json` (store), `ssh2` (ssh), global `fetch` (llm).
- **Exposed endpoints** (via server.js): `/api/packages`, `/api/packages/:id`, `/api/scenarios/generate`, `/api/scenarios/:id`, `/api/scenarios`, `/api/tutorials/generate`, `/api/tutorials/:id`, `/api/assess/ssh` (SSE), `/api/assess/paste`, `/api/chat`, `/api/settings`, `/api/health`.
- **Frontend contract**: `public/app.js` calls exactly these endpoints; the JSON shapes returned by `publicView()` are the API contract.
