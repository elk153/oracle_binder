# Security audit and corrective plan — 16 Dec 2026

App version v2026.12.1, branch `claude/affectionate-fermat-vv1uqp`.

## How the audit was run

- **Claude Security plugin scan: not run.** The plugin's scan pipeline needs the Workflow tool, which this session does not have. Nothing in this document is a Claude Security report, and no verifier panel has checked these findings. To get one, turn on "Dynamic workflows" under `/config` (or set `enableWorkflows: true` in `.claude/settings.json`), start a new session and run `/claude-security`.
- **Production build:** `npm ci`, then `npm run build` with placeholder `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` (the way CI builds it). `dist/` was served by a small Netlify-style server that applies `dist/_headers` to every path and has the `_redirects` SPA fallback.
- **Dynamic checks (headless Chromium):** every route, the response headers, console and CSP errors, open-redirect and injection probes on `/v2/auth/callback` and `/v2/login`, `localStorage` contents, devtools in production, and the outbound hosts.
- **Static review:** auth flow, Supabase client, cache persistence, OCR loading, the price-history decoder, all 14 migrations (RLS, grants, functions), `supabase/config.toml`, CI workflow, and a search of the bundle and git history for secrets.
- **Not covered:** the hosted Supabase project (its dashboard settings, the applied schema) and the Netlify site config. There were no credentials for either. A real sign-in was not tested.

## Findings

| ID | Severity | Title | Source |
| --- | --- | --- | --- |
| F1 | Medium | Price-history file can freeze or crash the tab (unbounded decode) | `src/features/prices/priceHistory.ts:75-95`, `src/features/prices/usePriceHistory.ts:24-34` |
| F2 | Low (hardening) | CSP allows any script from `cdn.jsdelivr.net` | `public/_headers:12`, `src/features/scan/ocr.ts:37` |
| F3 | Low | Text spoofing on the sign-in callback page | `src/features/auth/AuthCallbackPage.tsx:15-16, 32-33` |
| F4 | Verify | Hosted Supabase Auth settings are not in the repo, so OAuth-only is not enforced by code | `supabase/config.toml:164, 183, 220` (local only) |

### F1 — Price-history file can freeze or crash the tab (Medium)

**What happens.** `decodeRecord` makes one point for every day from `start` to `end`, and only then does `readPriceHistory` keep the last 90 days. Nothing limits `end - start`. The file comes from a third-party site (`louis1190.github.io`, a personal GitHub Pages site). The gzip body is also unpacked without a size limit.

**Proof (run during the audit).** A 30-byte record `{"cm.n": [0, 30000000, [0, 100]]}` took **4.8 s and 1.5 GB of memory** to show 90 points. A bigger `end` runs the tab out of memory. It happens as soon as a user opens a price pill for any printing in that shard.

**Who can trigger it.** Anyone who controls that site or its GitHub account, or who takes over the domain if the repository is deleted. Also a broken export by the site's owner, without any attack.

**Fix.**
1. In `decodeRecord`, take the window `[firstDay, asOfDay]` as arguments and only make points inside it: skip changes before the window, stop at `min(end, asOfDay)`. Return `null` when `end - start` is bigger than a fixed limit (say 3 660 days) or `changes.length` is bigger than that.
2. In `fetchGzipJson`, stop reading once the unpacked text is over a limit (say 5 MB) and throw.
3. Add cases to `tests/prices/priceHistory.test.ts`: a huge `end`, a huge `changes` list, and a record that starts before the window.

**Check:** `node --experimental-strip-types --test "tests/**/*.test.ts"` passes, and the 30-million-day record returns in a few milliseconds.

### F2 — CSP allows any script from `cdn.jsdelivr.net` (Low, hardening)

**What happens.** `script-src`, `worker-src` and `connect-src` list the whole `https://cdn.jsdelivr.net`. jsDelivr serves every npm package and every public GitHub repository, so anyone can put a script there. The CSP therefore does not stop an injected `<script src="https://cdn.jsdelivr.net/gh/attacker/x/x.js">`. No injection was found today (React escapes output and there is no `dangerouslySetInnerHTML`), so this only weakens the backup defense. The CDN is there because `tesseract.createWorker("eng")` loads its worker, WASM core and language data from jsDelivr by default, without integrity checks.

**Fix (preferred).** Host the OCR files yourself:
1. Copy `tesseract.js/dist/worker.min.js`, the `tesseract.js-core` files and `eng.traineddata.gz` into `public/tesseract/` (a small copy step in `vite.config.ts` or a script, so the version follows `package-lock.json`).
2. Pass `workerPath`, `corePath` and `langPath` pointing there to `createWorker` in `src/features/scan/ocr.ts`.
3. Remove `https://cdn.jsdelivr.net` from all three directives in `public/_headers`.

**Fallback.** If self-hosting is too heavy, limit the source to paths: `https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/ https://cdn.jsdelivr.net/npm/tesseract.js-core@v7.0.0/` (plus the language-data path). Remember to change these when tesseract.js is updated.

**Check:** the scanner still reads a card in Identify mode on the deployed preview, with no CSP errors in the console.

### F3 — Text spoofing on the sign-in callback page (Low)

**What happens.** `/v2/auth/callback` shows the `error_description` (or `error`) query value inside a red `role="alert"` box. Anyone can send a link such as `/v2/auth/callback?error_description=Your+account+was+locked.+Call+%2B1-555-0100` and the app's own page shows "Sign-in failed: Your account was locked. Call +1-555-0100…". This was confirmed in the browser. HTML is escaped (an `<img onerror>` value came out as text), so it is not XSS. Note that `src/i18n/i18n.ts:34` sets `escapeValue: false`, which is safe only while translated strings are rendered as React text and never as HTML.

**Fix.** Show a fixed, translated message. Map known OAuth error codes (`access_denied`, `server_error`, …) from `error` to your own strings, and show a generic "Sign-in failed" for anything else. Do not show `error_description`. Optionally remove the query from the URL with `navigate(..., { replace: true })`.

**Check:** the same link shows only the generic message.

### F4 — Hosted Supabase Auth settings need checking (Verify)

The app is meant to sign in with GitHub and Discord only (D-067 to D-070), but that is only true in the UI. The hosted project's settings are not in the repository. Supabase turns the Email provider on by default, and the local `config.toml` has email sign-up on with a 6-character minimum password. If the hosted project is the same, anyone can create an email/password account with the public key, skipping OAuth. The damage is small (RLS keeps each user to their own rows), but it goes against the design and allows bulk sign-ups.

**Check in the Supabase dashboard:**
1. Authentication → Providers: Email **off** (and Phone, Anonymous off) unless they are needed.
2. Authentication → URL configuration: Site URL is the production origin. The redirect list has only exact origins followed by `/v2/auth/callback**`. No wildcard host such as `https://*.netlify.app/**`.
3. Rate limits and CAPTCHA on sign-up if bulk accounts become a problem.
4. Run `supabase db diff --linked` to confirm the hosted schema matches the migrations, so the RLS reviewed here is the RLS in production.

## What is already in good shape

- **Database:** RLS is on for every table. Policies check `auth.uid() = user_id`, plus ownership of the linked binder, deck and copy on insert and update. Grants are per column. Every RPC is `security invoker` with `search_path = ''`. There are no `security definer` functions. The `private` schema is closed to client roles. Text fields have length limits (`20261212145611_value_checks`).
- **Auth:** PKCE flow. `getSafeNextPath` rejects `//`, `\` and anything outside `/v2/`; the browser probes (`https://evil`, `//evil`, `%2F%2Fevil`, `/v2/..%2F..`, `\\`) all stayed on the app. User queries are removed from the cache at sign-out.
- **Browser storage:** the persisted TanStack cache keeps only public Scryfall data, never binder, deck or favorites data.
- **Headers:** an enforced CSP with `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, plus HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` and `Permissions-Policy`. No CSP errors appeared on any route.
- **Build:** no source maps, no secrets in `dist/` or in git history, Query devtools only in development, `npm audit` reports 0 vulnerabilities (production and dev).
- **CI:** `pull_request` (not `pull_request_target`), `permissions: contents: read`, no secrets used.

## Corrective plan

| Order | Item | Effort | Owner check |
| --- | --- | --- | --- |
| 1 | F4: check the Supabase dashboard (providers, redirect list) and run `supabase db diff --linked` | 15 min | Screenshot or notes in `docs/` |
| 2 | F1: limit decoding to the 90-day window, cap record size and unpacked bytes, add tests | 1–2 h | Tests pass; huge record returns fast |
| 3 | F3: replace the raw error text with fixed messages | 30 min | Spoof link shows the generic text |
| 4 | F2: host the OCR files yourself and remove jsDelivr from the CSP (or path-limit it) | 2–4 h | Scanner works on a deploy preview with no CSP errors |
| 5 | Run the Claude Security plugin scan once workflows are enabled, to get a panel-verified report | — | Report under `CLAUDE-SECURITY-<ts>/` |

Each item fits in its own small pull request into `dev`. After each one, run `npm run typecheck`, `npm run lint`, the tests and `npm run build`.
