# Decisions List

This file holds standing policies and open, evaluating or deferred decisions. Implemented and superseded decisions are in [DECISIONS_HISTORY.md](./DECISIONS_HISTORY.md).

## D-015: Supabase GitHub integration deploys migrations from main

- Status: Deferred (2026-11-22)
- Date: 2026-10-27
- Decision: After `favorites` is merged, connect the Supabase GitHub integration to this repository only, with the working directory at the repo root, "Deploy to production" on for `main`, and automatic branching off.
- Why: Merging to `main` then applies pending migrations, and no database password or access token is stored in GitHub. Deploying from GitHub works on any plan.
- Alternatives considered: Keep manual `db push` (enough for one developer, nothing to configure). Branching with per-PR preview databases (isolated and data-less, plan requirements to verify, not needed without users). GitHub Actions with stored secrets.
- Consequences: Supabase gets read access to the repo. With one shared project, a merge changes the live database. Because D-014 records history, migrations already applied from the feature branch should not run twice; verify on the first merge. `config.toml` does not push auth settings, which stay in the dashboard (D-004). Revisit if a staging project is added.
- Source: "[Supabase] Migrations and GitHub"

## D-038: Keycloak realm and client as identity source for Supabase

- Status: Deferred (2026-11-21)
- Date: 2026-11-05
- Issue: #30 (closed as deferred on 2026-11-22; reopen it if this decision is picked up)
- Decision: Use a dedicated realm (e.g. `oracle-binder`) on the existing Pikapod Keycloak server, with one confidential client that Supabase uses to sign users in. Supabase's built-in `keycloak` OAuth provider is used; Keycloak is not a Supabase third-party auth issuer.
- Why: A realm isolates users, clients and sessions, so the other app on the same server is unaffected. Supabase needs a client ID, a client secret and the realm URL, so Keycloak is configured first. The Pikapod is publicly reachable, which hosted Supabase requires.
- Alternatives considered: The `master` realm (reserved for administering Keycloak). Reusing the other app's realm (mixes users). A second Keycloak server (more cost and upkeep). Supabase third-party auth (its supported list is Clerk, Firebase Auth, Auth0, AWS Cognito and WorkOS, not Keycloak). Google/GitHub login through Supabase, or custom SMTP, which are lighter but were not chosen.
- Consequences: Not implemented; deferred on 2026-11-21. Sign-in uses Supabase email and password (D-008, D-017), and the repository has no Keycloak configuration (only the commented provider list in `supabase/config.toml`). The plan below is kept for a possible later switch. Both apps share one server, so downtime and upgrades affect both. Accounts are separate per realm. Email settings are per realm, so verification and password-reset emails need their own SMTP or must stay off; email sending is still unsolved. Re-assessed on 2026-11-22 in D-067: still deferred, because Keycloak needs its own SMTP for verification and password reset and so does not solve email delivery. Accounts use Supabase social sign-in instead (D-067 to D-070).
- Source: "[Auth] Keycloak realm for Supabase"

### Instructions (Keycloak admin console)

1. Create the realm `oracle-binder`. Do not use `master`.
2. Create a client in that realm: protocol OpenID Connect, Client ID e.g. `oracle-binder-supabase`, Client authentication **On** (a confidential client has a secret), Standard flow **On**. Labels vary by Keycloak version; match them to your console.
3. Add Supabase's callback as a valid redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`. This is Supabase's address, not the app's.
4. Copy the secret from the client's Credentials tab. It goes only into the Supabase dashboard, never into the repo, `.env` or a chat.
5. Open `<server>/realms/oracle-binder/.well-known/openid-configuration` in a browser to confirm the base URL (including any path prefix the Pikapod adds). The `issuer` value is the realm URL Supabase needs.
6. Leave "Verify email" and "Forgot password" off for now, or configure SMTP in the realm's Email settings.
7. Check the Keycloak version. From version 22 the `openid` scope must be passed (handled in D-006).

Check: the discovery URL returns JSON whose `issuer` ends in `/realms/oracle-binder`.

## D-039: Supabase project and Keycloak provider configuration

- Status: Deferred (2026-11-21)
- Date: 2026-11-05
- Decision: Create a Supabase project, enable its built-in Keycloak provider with the D-004 values, and allow the app's URLs as redirect targets.
- Why: Supabase Auth stays the session issuer, so `auth.uid()` and RLS work without changes. The app talks only to Supabase, never directly to Keycloak.
- Alternatives considered: Supabase third-party auth (Keycloak is not supported). Social login through Google or GitHub (simpler, not chosen).
- Consequences: Not implemented; deferred on 2026-11-21. Sign-in uses Supabase email and password (D-008, D-017), and the repository has no Keycloak configuration (only the commented provider list in `supabase/config.toml`). The plan below is kept for a possible later switch. The client secret lives only in the Supabase dashboard. The redirect allowlist must contain every origin the app runs on, or sign-in fails on the way back. Supabase's default email sender only reaches the project team's addresses, so email/password and magic-link sign-in for real users need custom SMTP; Keycloak sign-in does not depend on it. Re-assessed on 2026-11-22 in D-067: still deferred, because Keycloak needs its own SMTP for verification and password reset and so does not solve email delivery. Accounts use Supabase social sign-in instead (D-067 to D-070).
- Source: "[Auth] Supabase Keycloak provider"

### Instructions (Supabase dashboard)

1. Create the project. Note the project reference (the `<project-ref>` in `https://<project-ref>.supabase.co`); it must match the callback URL registered in D-004 step 3.
2. Enable the provider under Authentication, Providers, **Keycloak**, and enter: Client ID (D-004 step 2), Client secret (D-004 step 4), Keycloak URL (the realm URL from D-004 step 5).
3. Under Authentication, URL Configuration, set the Site URL to `https://oraclebinder.netlify.app` and add these Redirect URLs: `https://oraclebinder.netlify.app/**` and `http://localhost:5173/**` (check your Vite port).
4. Copy the project URL and the *publishable* key for the app. Never use the `service_role` key in this app: it bypasses RLS and every `VITE_` variable is public.
5. Leave email settings for now (see Consequences).

Check: the Keycloak provider shows as enabled. The full sign-in test happens in D-006.

## D-040: App-side authentication (client, provider, route guard)

- Status: Deferred (2026-11-21)
- Date: 2026-11-05
- Decision: Add a Supabase client, an `AuthProvider` with a `useAuth` hook, sign-in/out controls, and a protected-route layout for the user-owned pages, in that order.
- Why: This mirrors the existing `ThemeContext` / `ThemeProvider` pattern, uses the existing React Router layout routes, and keeps each change to one purpose.
- Alternatives considered: Calling `supabase.auth` directly in components (duplicates session logic). A third-party auth library (new dependency, not needed).
- Consequences: Deferred on 2026-11-21 as written here (Keycloak OAuth). Parts exist in another form: the Supabase client (`src/services/supabaseClient.ts`, D-007), `AuthProvider` and `AuthContext` (`src/app/AppProviders/`), the `RequireAuth` layout route (D-009) and email and password sign-in (`signInWithPassword`, D-008, D-017); there is no `signInWithOAuth` call. Favorites, Binder and Decks are implemented, not placeholders. The original text follows. Adds one dependency (`@supabase/supabase-js`). Favorites, collection and decks stay placeholders until they have storage and RLS (a later decision). `PersistenceProvider` persists only Scryfall queries, so no user data reaches `localStorage`. The route guard only controls what the UI shows; real protection comes from RLS policies. Re-assessed on 2026-11-22 in D-067: still deferred, because Keycloak needs its own SMTP for verification and password reset and so does not solve email delivery. Accounts use Supabase social sign-in instead (D-067 to D-070).
- Source: "[Auth] App-side Supabase auth"

### Instructions (one step at a time, each approved first)

1. Add the dependency: `npm install @supabase/supabase-js` (needs approval).
2. Create `.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, after confirming `.gitignore` excludes it. Never paste values in chat.
3. Type the variables in `src/vite-env.d.ts` with an `ImportMetaEnv` interface (both `string`).
4. Create `src/lib/supabase.ts`, a module singleton:

   ```ts
   import { createClient } from "@supabase/supabase-js";

   export const supabase = createClient(
     import.meta.env.VITE_SUPABASE_URL,
     import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
     { auth: { flowType: "pkce" } },
   );
   ```

   Verify the PKCE option against the supabase-js docs for the installed version.
5. Create `src/features/auth/AuthContext.ts` with the context and a `useAuth` custom hook, like `ThemeContext.ts`.
6. Create `AuthProvider.tsx` in the same folder. Load the session once, then subscribe to changes, with cleanup:

   ```tsx
   useEffect(() => {
     supabase.auth.getSession().then(({ data }) => {
       setSession(data.session);
       setIsLoading(false);
     });
     const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
     return () => data.subscription.unsubscribe();
   }, []);
   ```

7. Mount `AuthProvider` in `AppProviders.tsx` above `RouterProvider`, next to `ThemeProvider`.
8. Add sign-in and sign-out to the V2 navbar:

   ```ts
   supabase.auth.signInWithOAuth({ provider: "keycloak", options: { scopes: "openid" } });
   supabase.auth.signOut();
   ```

9. Add a `ProtectedRoute` layout: render `<Outlet />` with a session, nothing while `isLoading`, otherwise `<Navigate to="/v2/home" replace />`. Wrap `/v2/favorites`, `/v2/collection` and `/v2/decks` in `router.tsx`. AGENTS.md requires route-relative navigation inside the layouts; confirm the absolute redirect is acceptable for this V2-only guard before changing it.
10. Run `npm run typecheck` and `npm run build`; both should pass. `npm run lint` still has the 19 existing errors, so compare against that baseline. Then test manually: sign in through Keycloak and return to the app, reload and stay signed in, open `/v2/favorites` signed out (redirects) and signed in (shows), then sign out and confirm the guard works again.

## D-071: App performance audit: fast first screen, the rest in the background

- Status: Evaluating (steps 2–5 implemented and released in v2026.11.8; Netlify and real-phone recordings and a signed-in Binder/Deck check still open)
- Date: 2026-11-22
- Issue: #35
- Decision: Audit the app's loading time from the user's point of view, then fix what the audit finds. The rule for the result: **startup loads only what Home needs to show the hand of the day (D-073)**. Everything else loads in the background ("shadow time") while the user already sees Home: other pages' code, the Scryfall symbol, set and card-name catalogs, the user's collection for the value dashboard (D-076), and so on.
  1. **Measure first.** Record on a phone (Netlify build, normal 4G and a slow-network profile) and on desktop: time to first content, time until the hand of the day is visible, JavaScript downloaded before that, and the number of requests before that. Lighthouse and the browser's Performance panel give the numbers. Keep the figures in this decision as the baseline.
  2. **Split the code by route.** Today only the development scan bench is lazy-loaded; every page is in one main chunk (about 810 kB minified in the last local build, which also prints Vite's >500 kB warning). Load Search, Favorites, Binder, Decks, Scan and the card details overlay with React Router's `lazy`, so startup downloads only the shell and Home.
  3. **Move startup fetches out of the first screen.** `App.tsx` prefetches `/symbology`, `/sets` and the card-name catalog (about 687 kB, not persisted) on every start. Start them only after Home has rendered (for example after the first paint or when the browser is idle) and keep the cached ones from `localStorage`.
  4. **Prefetch the next step.** After Home is visible, preload the code of the most likely next pages (Search, Binder, Decks) in idle time, and prefetch on hover/focus of a nav item.
  5. **Make actions feel instant.** Optimistic updates for the favorites heart, then Binder/Deck icons if they still feel slow (issue #35's original ask; see the options in `docs/issue-decision-plan.md`).
- Why: The user judges speed by how soon something useful is on screen and how fast taps respond, not by when every download is done. Home is the first screen for everyone, signed in or not, so it is the one to optimize.
- Alternatives considered: Optimistic updates only (the original issue; fixes taps but not startup). A service worker for caching (helps repeat visits, belongs to the offline work, issue #32, kept out of decisions for now). Server-side rendering (needs a server; the app is a static SPA on Netlify).
- Consequences:
  - Route-level `lazy` changes how pages load; a chunk that fails after a deploy is already handled by `RouteErrorPage` (D-060).
  - Each step is a separate, small change with its own before/after measurement. Steps touching more than two files need a plan and approval (AGENTS.md).
  - Background loading must stay gentle with Scryfall: no bursts, the existing staggered batching (`fetchScryfallCardsForIds`) is kept.
- Measurements: baseline and after figures for steps 2, 3, the first half of 4, and favorites in step 5 are in `docs/perf/d-071-measurements.md` (23 Nov 2026). Step 1 (Lighthouse 12.8.2, local `vite preview`, emulated phone, cold start, medians of 3, second recording after the fixes), before → after: hand-of-the-day data ready on mobile 4G 1,789 → 1,651 ms, slow 4G 5,753 → 4,978 ms, desktop 1,217 → 935 ms; hand visible on slow 4G 10,067 → 9,294 ms, desktop 1,935 → 1,621 ms; FCP unchanged; bytes before the hand data 691 → 436 kB. A first recording showed a slow-4G FCP regression (splash logo waiting behind JS files on HTTP/1.1) and background work overlapping the card images; both were fixed (inlined splash logo, background waits for on-screen images). Step 4 hover/focus preload of nav items: click on Scan to page shown, mobile 4G 211 → 27 ms, slow 4G 1,110 → 796 ms (300 ms hover first). Step 5 Binder/Deck: every copy and deck mutation except create deck is optimistic; the screen changes after 0 round trips instead of 1–2 (≈225–450 ms on 4G), buttons unlock after 1 instead of up to 2; covered by `tests/binder/optimisticCache.test.ts`, not yet tried signed in. Still open: Netlify and real-phone recording (parked), a signed-in check of the Binder/Deck actions.
- Source: "[Issues] Decision plan review" (`docs/issue-decision-plan.md`)

## D-072: Share link that shows the same cards to anyone

- Status: Evaluating
- Date: 2026-11-22
- Issue: #5
- Decision: Add a Share action that creates a deep link to **the cards currently shown**: a search result, a card's details, a Binder view or a deck. Anyone who opens the link sees those cards, **including people without an account**. On phones the action opens the system share sheet (Web Share API); elsewhere it copies the link and shows a notice.

  How the link carries the cards depends on the view:
  - **Public views** (Scryfall search, Home, a card's details): the current URL already holds the state (`q`, `s_` parameters, `?card=`). Share that URL.
  - **Private views** (collection search, Binder, Decks): their data is protected by RLS, so the URL alone shows nothing to someone else. Options, to settle in fine-tuning:

  | Option | How | Pros | Cons |
  | --- | --- | --- | --- |
  | A. Card list in the URL | A public route (e.g. `/v2/shared?ids=…`) with the shown Scryfall ids; the page hydrates them from Scryfall | No database change, nothing stored, works forever | Long links; a practical limit of a few dozen cards; shows no quantities or kinds unless encoded too |
  | B. Snapshot in Supabase | Share saves the shown list (ids, quantity, kind, title) in a `shared_lists` row with a random token; `/v2/shared/<token>` reads it with an anon-readable RLS policy limited to that row | Any size, short link, can be deleted (revoked) | Migration, rollback, RLS for anonymous read, pgTAP; a frozen copy, not live |
  | C. Live public deck/binder | A deck or binder gets a "public" switch; the link always shows its current content | Always up to date | Exposes live user data; widest RLS change |

  Recommendation: public views share their URL; private views use **B** (snapshot), because it has no size limit and shares nothing beyond the chosen cards.
- Why: The issue asks for a link to "the results of a query (multiple cards) or a card's details". The URL-first design (nuqs) already makes public views shareable; private views need their own answer because of RLS.
- Alternatives considered: See the table. Link previews with a card image when pasted in chats (Open Graph) need a Netlify function per link; possible later, not in scope.
- Consequences:
  - A new public route is part of the public contract (AGENTS.md "Versioning").
  - The shared page shows cards only: no user name, email, purchase prices or notes.
  - With option B the snapshot table needs least-privilege grants, an anon `select` policy by token, and a way for the owner to list and delete their shares.
- Source: "[Issues] Decision plan review"

## D-077: More accurate card prices: compare data sources

- Status: Decided 2026-11-30: keep Scryfall; no change to the app. The evaluation below is kept for later use.
- Date: 2026-11-22
- Issue: #29 (with D-076, D-078)
- Decision: Evaluate replacing the Scryfall prices used by D-076 with a more accurate source, and pick one. Candidates:
  - **A daily JSON dump** downloaded by a scheduled job, for example MTGJSON's `AllPricesToday` / `AllPrices` files (MTGJSON documents providers Cardmarket, TCGplayer, Card Kingdom and Cardsphere, and 90 days of history in `AllPrices`), or Scryfall's own daily bulk files.
  - **A price API** such as cardbase.dev ("MTG Price History API"), called by a Supabase Edge Function.

  The comparison checks, for each candidate: sources and markets (Cardmarket EUR trend/low/average), foil and etched prices, how cards map to Scryfall ids, update frequency, history depth, size or rate limits, cost and free tier, license and terms (may the data be shown in a public web app?), and whether calls must go through a server to keep a key secret. Result: a table in this decision and a chosen source.
- Why: Scryfall shows one daily price per finish taken from its partners; the user wants values closer to what the cards actually sell for.
- Alternatives considered: Keep Scryfall prices (free, already there; the fallback if no candidate is clearly better). Cardmarket's or TCGplayer's own APIs (access for new developers is restricted; to verify during the evaluation).
- Consequences:
  - A dump or a keyed API means a server-side part (Supabase Edge Function or scheduled job) and a table for prices, with migration, rollback, RLS and pgTAP.
  - Whatever is chosen, D-076's dashboard switches source without changing its layout.
- Evaluation (28 Nov 2026): official pages read in a browser, files checked by size and sample, prices compared card by card.

  **Main finding: Scryfall's EUR price already is Cardmarket's trend price.** For one page of Foundations printings (Scryfall search, 28 Nov), Scryfall's `eur` equalled Cardmarket's `trend` for 65 of 115 printings and `eur_foil` equalled `trend-foil` for 121 of 156; other figures matched only by chance (≤ 4 each); the rest look like a one-day lag between the two snapshots. MTGJSON's `cardmarket` retail price is the same number as Scryfall's (Lightning Bolt, MSC: 2.00 / foil 2.68 in both on 27 Nov). So switching to MTGJSON or cardbase.dev changes nothing in the value shown; only Cardmarket's own price guide offers other figures (low, average, 1/7/30-day averages).

  | | Scryfall (today) | MTGJSON `AllPricesToday` / `AllPrices` | Cardmarket price guide file | cardbase.dev | JustTCG | TCGplayer API / Cardmarket API |
  | --- | --- | --- | --- | --- | --- | --- |
  | EUR source and figure | Cardmarket `trend` (checked above); `eur`, `eur_foil`, `eur_etched` | Cardmarket, same values as Scryfall; also TCGplayer, Card Kingdom, Cardsphere (USD), Cardhoarder (MTGO); `currency` per list, Cardmarket `EUR` | Cardmarket itself: `trend`, `low`, `avg`, `avg1`, `avg7`, `avg30`, each also `-foil` | "sources: scryfall, mtgjson", so the same Cardmarket figure; vendor series with `currency` | No EUR today: only the NA region is live, EU "reserved" | TCGplayer: "no longer granting new API access"; Cardmarket API 2.0 docs return 410, its price-guide request was restricted to widget, third-party and dedicated apps of powersellers/professionals |
  | Foil / etched | Yes / yes (`eur_etched`) | `normal`, `foil`, `etched` | Foil only (no etched) | Per `finish` | "Normal", "Holofoil"; etched not mentioned | — |
  | Card id | Scryfall id (the app's own) | MTGJSON `uuid`; `identifiers.scryfallId` via `AllIdentifiers` (237 MB gz) or per-set files | Cardmarket `idProduct` = Scryfall's `cardmarket_id` (on every card object) | Scryfall id | Scryfall id, TCGplayer id, MTGJSON id | — |
  | Update | Card API: fresh per request; bulk files "every 12–24 hours", prices "dangerously stale after 24 hours" | Daily (files dated 27 Nov 06:16 UTC) | Daily (`createdAt` 27 Nov 15:49 CET) | "Updated daily" | `lastUpdated` per variant | — |
  | History | None | 90 days in `AllPrices` | None (one day per file) | 30 days anonymous, 365 days with a free account | `priceHistory`, depth not stated | — |
  | Size / limits | Already in every card the app loads | `AllPricesToday.json.gz` 5.6 MB (54.7 MB unpacked), `AllPrices.json.gz` 147 MB | `price_guide_1.json` 26.7 MB, 130,761 products, no key, plain download | 10 req/min anonymous, 60/min free key, one card per request; daily bulk download with a key | Free 100/day, 10/min, batches of 20 | — |
  | Cost | Free | Free | Free | Free (Ko-fi supported, no SLA) | Free tier "for personal, non-commercial projects"; a product shown to others "needs a paid plan" ($19/month and up) | — |
  | Terms for a public app | No paywalling of Scryfall data; prices "daily estimates … no guarantee" | MIT license on the site and its content; nothing specific about price data | **Not verified**: Cardmarket says it made the files "available to all users" so they can use the data when deciding prices; its General Terms page is behind a Cloudflare check and could not be read | Personal, research and commercial use allowed; no redistribution "as a competing data product" | See cost | — |
  | Server needed | No | Yes (files too big for the browser; uuid mapping) | Yes (27 MB per day; a job keeps the prices of cards users own in a table) | For history in bulk, yes (key and rate limits); per-card calls from the browser are too slow for a collection | Yes (key must stay secret) | — |

  **Recommendation:**
  1. **Current value: keep Scryfall** (D-076 unchanged). It is Cardmarket's trend, the figure Cardmarket itself shows as the reference price, it is free, needs no server and is already in every card the app loads. MTGJSON and cardbase.dev would show the same number.
  2. **History (D-078): use cardbase.dev instead of building jobs**, if a value chart is still wanted. It keeps up to 365 days of the same Cardmarket figure, keyed by Scryfall id, so the chart matches the dashboard. A small server part is still needed (free account key, rate limits), but no price table and no daily job of our own. MTGJSON's 90 days are the fallback.
  3. **Cardmarket's own price guide only if a different figure is wanted** (for example `low` for "what it sells for quickly" or `avg30` for a steadier value). It needs a daily Supabase job, a price table (migration, rollback, RLS, pgTAP) and, first, a check of Cardmarket's terms by hand.
  JustTCG (no EUR, paid for a public app) and the TCGplayer and Cardmarket APIs (closed) are ruled out.
- Choice (2026-11-30): **keep Scryfall as it is** for every price in the app, including the D-076 dashboard. Not chosen for now: MTGJSON, Cardmarket's own price guide file, JustTCG.
  - **Likely later use: cardbase.dev for one-off requests from the card details overlay**, for the selected printing only (for example its price history over time), instead of collection-wide jobs. To settle when it is built: anonymous calls straight from the browser (10 requests per minute per IP, 30 days of history; check that cardbase.dev allows cross-origin requests) or through a small server part with a free account key (60 per minute, 365 days); caching per printing (TanStack Query, like the other Scryfall-id lookups); and a short credit line for the data.
  - Issue #29 is not finished by this decision: D-078 (history) still decides whether a value chart is built.
  - 2026-12-06: D-078 settles the per-printing price history differently: cardbase.dev stopped updating on 9 Sep 2026, so the pop-up reads the mtg-price-history static files (built from MTGJSON, current, readable from the browser), last 90 days, Cardmarket EUR only.
- Source: "[Issues] Decision plan review"

## D-084: Security headers with a Content-Security-Policy

- Status: Implemented (2026-12-12, enforced)
- Date: 2026-12-12
- Decision: Add `public/_headers` (Netlify reads it at deploy time) with these headers for every path:
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.scryfall.io; connect-src 'self' https://api.scryfall.com https://louis1190.github.io https://cdn.jsdelivr.net https://<project-ref>.supabase.co wss://<project-ref>.supabase.co; worker-src 'self' blob: https://cdn.jsdelivr.net; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`. Replace `<project-ref>` with the project's real reference.
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.
  - **Rollout:** first ship the policy as `Content-Security-Policy-Report-Only`. Then open every page in the browser console (Home, Search, card details and price history, Login and the OAuth return, Favorites, Binder, Decks, Preferences and Scan with OCR running) and fix any violation. Only then rename the header to the enforced `Content-Security-Policy`.
  - **Tesseract:** the OCR scanner keeps loading its worker, core and language data from jsDelivr. `https://cdn.jsdelivr.net` is allowed in `script-src`, `worker-src` and `connect-src`; the files are not self-hosted.
- Why: The site sends no security headers today. A CSP stops injected scripts from running and stops the site from being framed. The headers are public by design, so they must never hold a key.
- Alternatives considered (questions answered on 2026-12-12): Enforce the policy directly (chosen: report-only first). Self-host the Tesseract files under `public/` so no third-party script host is allowed (chosen: allow jsDelivr; simpler, at the cost of trusting that CDN).
- Consequences:
  - The host list in the review's policy left out `louis1190.github.io` (D-078 price history files); it is added above. Every new external host (fonts, images, APIs) must be added to the policy, or that feature breaks once the policy is enforced.
  - `img-src` adds `blob:` for camera captures and canvas images in the scanner. Confirm this during the report-only step.
  - The review notes that React escapes text and that no escape hatch is used today: no `dangerouslySetInnerHTML`, no `href` built from data, no Markdown renderer. Adding one later (for example Markdown notes or a link field) needs its own decision covering sanitising (DOMPurify) and `http:`/`https:`-only URLs.
  - Implemented on 2026-12-12 (`feature/hardening`): `public/_headers` holds the headers above with the policy as `Content-Security-Policy-Report-Only`. The Supabase host in `connect-src` is a `%SUPABASE_HOST%` placeholder, so the project reference never has to be copied into the repository: the `supabaseHeaders` plugin in `vite.config.ts` replaces it in `dist/_headers` with the host of `VITE_SUPABASE_URL` after the build, and stops the build if any `%` placeholder is left. `src/types/node-fs.d.ts` declares the two extra `node:fs` forms it uses. Typecheck, lint, lint:css, the tests (217 pass) and a build with the CI placeholder values pass. Served locally with the built headers, Home, Search, Login and Preferences produced no CSP reports in Chromium; the developer then checked the remaining pages on the deployed site, with no violations, so on 2026-12-12 the header was renamed to the enforced `Content-Security-Policy`.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-085: Database value checks and size limits

- Status: Implemented in the repository (2026-12-12); migration not yet applied
- Date: 2026-12-12
- Decision: One migration, with a rollback and pgTAP tests, that:
  1. **Limits closed sets with CHECK constraints** in the existing style (`check (col in (...))`, like `theme`, `hand_layout` and `deck_cards.kind`). This applies to `binder_cards.status` (`owned`, `sold`, `lost`, `given_away`) and, each nullable as today, to `condition`, `finish`, `language`, `acquisition_type` and `acquisition_format`. The lists are the app's own: `COPY_STATUSES` in `BinderCopyForm.tsx` and `copyOptions.ts`, which takes the languages from `cardLanguages.ts`.
  2. **Limits text length:** `binders.name` and `decks.name` to 100 characters, `binder_cards.location` to 200, `binder_cards.notes` and `decks.notes` to 2000.
  3. **Caps bulk RPC arrays at 500 ids:** `delete_binder_copies`, `dispose_binder_copies`, `remove_deck_entries` and `delete_deck_entries` raise an error above 500.
  4. **Validates `status` in `move_binder_copy_to_location`** against the same list, as `dispose_binder_copies` does (review issue 4: a stray `"Owned"` would never match the `status = 'owned'` checks in policies and triggers).
  5. **Removes `grant execute on function public.sync_binder_copy_deck_location() to authenticated`**: it is a trigger function and needs no grant.
- **Before the migration:** run a read-only query on the production project that lists every value outside these lists and every text longer than its limit, and fix those rows by hand. Only then add the constraints. They are added as normal (validated) constraints, so the migration fails if a stray row is left.
- Why: The publishable key is public, so anyone signed in can call the API without going through the app. RLS controls *who* writes a row, not *what* goes in it. A fixed list means a stored value can only be one of the known strings, so a closed-set field cannot carry a script or any other unexpected text. Length limits stop megabyte-sized rows that would bloat the database and slow the page down.
- Alternatives considered (questions answered on 2026-12-12): Postgres enums (they would give union types in `database.ts`, but adding a value needs `ALTER TYPE` and the rollback is harder). `NOT VALID` constraints validated later, or a migration that maps unknown values to null. Limits of 200/5000 or 60/1000. Array caps of 1,000 or 5,000.
- Consequences:
  - Schema constraints are part of the public contract (AGENTS.md "Versioning"): the release lists them under `### Breaking` and `### Database`, and the migration must be applied before the app is deployed.
  - The forms need the same limits (`maxLength`) and the UI must not send more than 500 ids in one bulk action. A larger selection is split into batches, or refused with a message; which one is settled when this is implemented. New messages need keys in all four languages (D-075).
  - Adding a value later (for example a new condition) needs a migration that changes the CHECK.
  - Implemented on 2026-12-12 (`feature/hardening`):
    - Migration `20261212145611_value_checks` adds named constraints beside the existing non-blank checks (`binder_cards_<column>_known`, `binders_name_length`, `decks_name_length`, `decks_notes_length`, `binder_cards_location_length`, `binder_cards_notes_length`; lengths count characters). The four bulk functions and `move_binder_copy_to_location` are redefined with `create or replace`, with their earlier bodies plus only the cap or the status check, so their grants stay. The rollback `supabase/rollback/20261212145611_value_checks_reverse.sql` drops the constraints, restores the earlier bodies and the trigger grant.
    - **The production check:** `supabase/audit/20261212145611_value_checks_audit.sql` is the read-only query to run on the linked project before `db push`. Not yet run on production (it could not be reached from the development environment).
    - **Above 500 ids** (settled here): the UI refuses instead of splitting into batches, so every bulk action stays all-or-nothing and Undo is unchanged. `SelectionBar` hides the actions above `MAX_BULK_IDS` (500) and shows `selection.tooMany` (en, fr, nl, de); Binder counts the selected copies, not the cards.
    - The forms already limited binder and deck names to 100; the copy form and the scanner's Add setup now set `maxLength` 200 on location and 2000 on notes. No form edits deck notes, so that limit only applies to direct API calls.
    - Checks: on a local Supabase database (Docker), the new `supabase/tests/value_checks_test.sql` passes, the rollback removes every change and the migration then applies again, and the audit query lists a planted bad row. The rest of the pgTAP suite passes except `binder_rls_test.sql` and `decks_rls_test.sql`, which stop on `is_null(...)`, a function pgTAP does not have; that error was already there and is not caused by this migration (relevant to D-086). Typecheck, lint, lint:css, the node tests (with the new `tests/binder/valueChecks.test.ts`, which fails when the app and database lists differ) and the build pass.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-086: Run the pgTAP database tests in CI

- Status: Implemented (2026-12-12)
- Date: 2026-12-12
- Decision: Add a job to `.github/workflows/pr-checks.yml` that runs `supabase start`, `supabase db reset` and `supabase test db` with the pinned `supabase` CLI devDependency (GitHub runners have Docker).
- Why: `supabase/tests/` holds pgTAP RLS tests, but no workflow runs them, so a migration can break a policy without CI noticing. D-085 adds more tests.
- Alternatives considered: Keep running them by hand (the current state).
- Consequences: Pull requests take longer (the Supabase containers start on every run). The job needs no secret, because it uses a local database only.
  - Implemented on 2026-12-12 (`feature/hardening`): a `database` job in `pr-checks.yml`, beside the existing `checks` job (same triggers), runs `npx supabase start` without the services the tests do not use (Studio, Realtime, Storage, edge functions and the like), then `npx supabase test db`, and always `supabase stop --no-backup`. `supabase db reset` is left out: on a fresh runner `start` already applies every migration to an empty database, so a reset would only restart it.
  - Two older test files never passed to the end: `binder_rls_test.sql` (1 call) and `decks_rls_test.sql` (6 calls) used `is_null(...)`, which pgTAP does not have, so each stopped at the first call. They now use `is(value, null, description)`. Run the way the job runs it, on a wiped local database, the suite passes: 9 files, 231 tests. First run on GitHub on 2026-12-12, on pull request #53: the `database` job passed in 1 min 20 s (9 files, 231 tests), beside the 28 s `checks` job.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-087: Check the production Supabase auth settings

- Status: Implemented (2026-12-12); development redirect entries need `**` (see below)
- Date: 2026-12-12
- Decision: Check these in the Supabase dashboard of the production project and record the result (date and what was found) in this decision:
  - the redirect allow-list holds only the app's callback URLs;
  - the auth rate limits are set;
  - sign-up by email stays off (sign-in is GitHub and Discord OAuth only, D-067 to D-070).
- Why: `supabase/config.toml` only covers local development; the production settings live in the dashboard (D-015).
- Alternatives considered: None asked; the review lists it as a check.
- Consequences: A manual step with nothing to change in the repository, unless a setting has to be changed.
- Result of the check (2026-12-12): read with `npx supabase config diff --remote`, which compares `supabase/config.toml` with the linked project and changes nothing. Values are summarised here; addresses and account details are left out on purpose.
  - **Redirect allow-list: does not pass.** It holds 7 entries; 3 are callback URLs (the Netlify site, `localhost:4000` and a GitHub Codespaces address, each with `/v2/auth/callback`). The other 4 are wildcards (`/**`) for the Netlify site, `localhost:4000`, `localhost:5173` and the Codespaces address. The app only ever sends `<origin>/v2/auth/callback?next=…` (`getAuthCallbackUrl` in `src/features/auth/authRedirect.ts`), and no part of it runs on port 4000 (dev 5173, preview 4173). To change in the dashboard: keep the callback URLs of the origins in use (the Netlify site, `http://localhost:5173`, and the Codespaces address only while that codespace is used) and remove the wildcards and the port 4000 entries. Then sign in once on each origin: Supabase sends a redirect it does not accept to the Site URL (Home), so a missing entry shows up as landing on Home instead of the page you started on.
  - **Rate limits: pass.** Sign-ins and sign-ups 30, token refreshes 150, token verifications 30, anonymous users 30, SMS 30 and Web3 30 match `config.toml` (Supabase's defaults; per 5 minutes per IP). The emails-sent limit cannot be read with the CLI; check it on the dashboard's Rate Limits page.
  - **Sign-up by email off: passes, with an open question.** `auth.email.enable_signup` is off and GitHub and Discord are on. But custom SMTP is enabled and email confirmations are on, although the app sends no email (D-067). The CLI does not show whether the Email provider itself is still enabled (D-067 turns it off at the end of D-070). To check in the dashboard: whether the Email provider is off, and whether the custom SMTP is still needed.
  - Not part of the decision: TOTP multi-factor enrolment and verification are on, although the app has no MFA screens. A signed-in user could enrol a factor through the API; nothing in the app requires one.
- Follow-up (2026-12-12, same day): the developer changed the dashboard. The redirect list now holds four callback URLs (the Netlify site, this Codespace on port 5173, `localhost:5173` and `localhost:4173`) and no wildcards; the Email provider is off (only GitHub and Discord are enabled), custom SMTP is disabled, and TOTP multi-factor is off. A second `config diff` confirmed email sign-up, SMTP and MFA. This also finishes the open dashboard step of D-070 (turning off the Email provider).
  - Sign-in from the Codespace then returned to the deployed site. Cause: Supabase compares the whole requested address, query included, against the allow-list globs (and always accepts the Site URL's host, which is why the deployed site kept working). The app sends `<origin>/v2/auth/callback?next=…`, so an entry without a wildcard never matches and Supabase falls back to the Site URL. Each development entry therefore needs `**` after the callback path (`…/v2/auth/callback**`); that still only allows the callback route.
  - Control: `scripts/check-auth-redirects.ts` reads the live Site URL and allow-list with `supabase config diff --remote` (read-only) and reports for each frontend whether the address the app sends matches; it printed `FAIL` for the three development entries before the change. Instructions: `docs/dev-sign-in.md`. The matching rules in the script follow Supabase Auth's glob matching as understood on 2026-12-12; a real sign-in on each frontend stays the final check.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-088: Client hardening: logs, Scryfall links, sign-out and cache version

- Status: Implemented (2026-12-12)
- Date: 2026-12-12
- Decision:
  1. **No debug logging in production** (review issue 5): remove the `console.log` calls in `createApiClient.ts`, `useFetchUrl.ts`, `usePreFetchUrl.ts` and `PersistenceProvider.tsx`, and turn on ESLint's `no-console` rule (allowing `warn` and `error`) so they stay out.
  2. **Check `next_page` before following it:** `fetchScryfallPages` follows a `next_page` URL only when it starts with `https://api.scryfall.com/`, and stops otherwise.
  3. **Clear the user's data on sign-out:** on `SIGNED_OUT` (`AuthProvider.tsx`), remove every user query (`binderCopies`, `deckCards`, `binders`, `decks`, `favorites`, and any other user-owned key), not only `["favorites"]`. That way the next person on a shared device does not see the last user's collection.
  4. **Version the persisted cache:** set `buster` on `PersistQueryClientProvider` to the app version, so a release drops a cached Scryfall shape that the new code no longer reads.
  5. **Remove `theme-toggle.diff`** (review issue 8). It was an obsolete patch at the repository root: its files (`IconMoon.tsx`, `FloatingNavBar.jsx` and others) no longer exist, because the theme control moved to the preferences page (D-075). Git history keeps it.
- Why: Each closes a small leak or trust gap found in the review: request logs in every browser, a URL taken from a response and followed without a check, a previous user's collection left in the cache, and old cached data outliving the code that reads it.
- Alternatives considered (questions answered on 2026-12-12): Each item was chosen separately; all four client items were chosen. `queryClient.clear()` (clears Scryfall data too) or removing only the user keys: to settle when this is implemented.
- Consequences:
  - The buster changes the persisted browser data (`localStorage`, part of the public contract): every release starts with an empty Scryfall cache once. That is a one-time refetch, not a breaking change.
  - Step 5 deletes a file only; steps 1–4 each touch one or two files.
  - Implemented on 2026-12-12 (`feature/hardening`):
    1. The eight `console.log` calls are gone; `eslint.config.js` sets `no-console` (allowing `warn` and `error`) for `src/` only, because `scripts/` and `tests/` print on purpose. The remaining `console.log`s in the bundle belong to libraries (Supabase Realtime debug output and an error path).
    2. `fetchScryfallPages` follows `next_page` only when it starts with `https://api.scryfall.com/` (the trailing slash also refuses look-alike hosts such as `api.scryfall.com.evil.example`); otherwise it stops and reports the list as truncated, like the page limit. The search pages (`useScryfallCardPages`) already checked origin and path. Tests in `tests/services/fetchScryfallPages.test.ts`.
    3. Settled: remove only the user's queries, not `queryClient.clear()`, so public Scryfall data stays cached. `USER_QUERY_ROOTS` in `src/features/queryKeys.ts` lists `favorites`, `binders`, `binderCopies`, `decks`, `deckCards` and `scryfallCollection` (public card data, but its keys list the user's card ids). None of them is persisted to `localStorage`. `tests/auth/userQueryRoots.test.ts` fails when a query key built from the user's id has a root missing from the list.
    4. `buster` is `__APP_VERSION__`, which `vite.config.ts` sets from `package.json` with `define` (only the version string reaches the bundle; checked in `dist/`). The "Cache restored" log in `PersistenceProvider` was removed with item 1.
    - Checks: typecheck, lint, lint:css, the node tests (230 pass) and the build pass. Sign-out clearing was not exercised in a browser.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-089: Error reporting and dependency updates

- Status: Implemented in the repository (2026-12-12); error reporting deferred
- Date: 2026-12-12
- Decision (questions answered on 2026-12-12):
  - **Dependency updates: Dependabot.** `.github/dependabot.yml` opens weekly pull requests (Mondays) into `dev` for npm and GitHub Actions. Minor and patch updates are grouped: `@tanstack/*`, the lint tools (ESLint, `typescript-eslint`, `globals`, stylelint) and the rest; a major version gets its own pull request. At most 5 npm pull requests are open at a time.
  - **`npm audit --omit=dev --audit-level=high` in `pr-checks.yml`**, after Install: it fails only on a high or critical advisory in a package that reaches the bundle.
  - **Error reporting: none for now (deferred).** Revisit if the app gets more users.
- Why: Dependency updates are manual today, and a vulnerable shipped package would go unnoticed. Dependabot is built into GitHub (no app to install), and grouping keeps the pull requests few: on 2026-12-12, 16 of the 28 packages had updates (15 minor or patch, plus TypeScript 6 → 7), which arrive as about 3 grouped pull requests plus 1 major. `npm audit` found 0 vulnerabilities that day, with and without dev packages. Sentry would add a third party, a CSP host (D-084), a privacy note, a filter for user data, card notes and tokens, and about 25 KB of bundle (see D-097), which is too much for a solo app with few users.
- Alternatives considered: Renovate (more grouping and scheduling, needs its GitHub app; not needed for one developer). Auditing every package at any level (fails more often, mostly on dev tools). Relying on GitHub's Dependabot alerts without a CI step. Sentry with strict filtering (deferred, see above).
- Consequences:
  - Each Dependabot pull request runs both CI jobs (D-086); they need no secrets, so they work for Dependabot. Merge them like any pull request (squash into `dev`); a major one may need code changes.
  - The audit step depends on the day it runs, not on the change: a new advisory fails every pull request until the package is updated, usually by the next Dependabot pull request.
  - GitHub's "Dependabot security updates" setting opens its pull requests against the default branch (`main`), not `dev`, which the branch rules do not allow. Leave that setting off; security fixes then arrive through the weekly pull requests into `dev`, and Dependabot alerts (a separate setting) can stay on.
  - The supabase CLI is pinned exactly (AGENTS.md); Dependabot keeps exact pins exact.
  - Dependabot reads `.github/dependabot.yml` from the default branch (`main`), so update pull requests start only after the release that brings this file to `main`. The audit step applies to pull requests into `dev` as soon as this is merged.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-090: One Scryfall client with a shared request queue

- Status: Step 1 implemented (2026-12-12); step 2 rejected (2026-12-13)
- Date: 2026-12-12
- Decision:
  1. **Decided, fix for review issue 7 (rate limit), with no new dependency:** every Scryfall call (`createApiClient`, `useFetchUrl`, `usePreFetchUrl`, `fetchScryfallPages`, `fetchScryfallCards`) goes through one hand-written module-level queue that starts at most one request per 100 ms (Scryfall allows about 10 per second), in place of the sleep inside each function. Retries use TanStack Query's own `retry` / `retryDelay`, only on 429 and 5xx, with increasing waits (a 4xx other than 429 is not retried).
  2. **Evaluating:** replace the four hand-rolled fetch wrappers with one small client:
     - **ky** or **ofetch** for the request wrapper, timeouts and JSON errors;
     - **p-throttle** or **p-limit** in place of the queue from step 1;
     - **Valibot** or **Zod** schemas in place of the `isRecord` / `Array.isArray` guards, with the TypeScript types inferred from them.

     Retries stay with TanStack Query, so there is only one retry policy.
- Why: The 100 ms gap applies only within one call, so parallel hooks can go over Scryfall's limit, and a 429 response is not retried. Today each of the four helpers does its own fetch, error handling and type checks.
- Alternatives considered (question answered on 2026-12-12): Wait for the library client before fixing the rate limit (chosen: quick fix now).
- Consequences: Step 1 touches the five call sites (more than two files: plan and approval first, AGENTS.md). Step 2 adds dependencies and needs approval. It keeps the existing staggered batching (D-071) and the query builder.
  - Step 1 implemented on 2026-12-12 (`feature/d-090`), with one change agreed then: a request that got no response (offline, a dropped mobile connection) is retried too, as before.
    - `src/services/scryfallFetch.ts` holds the queue (`createRequestQueue`: each request reserves the next start slot at least 100 ms after the previous one; a cancelled request leaves with an `AbortError`) and the shared handling (`Accept` header, status check, JSON, Scryfall's `details` message), and throws a `ScryfallError` with the HTTP status (null without a response) and a 429's `Retry-After`.
    - Seven call sites use it, two more than listed above: `createApiClient`, `useFetchUrl`, `usePreFetchUrl`, `fetchScryfallPages`, `fetchScryfallCards` and also `fetchCardRulings` and `useScryfallCardPages`. The gaps inside `fetchScryfallPages` and `fetchScryfallCardsForIds` are removed. Rulings, the search hook and the scanner lookup now pass TanStack's `signal`, so a cancelled query leaves the queue. Price history (GitHub Pages) and card images (a CDN) do not use it.
    - Retries: `shouldRetryQuery` and `retryDelay` are the query defaults in `queryProvider.ts`. Scryfall errors are retried at most 3 times, after 1 s, 2 s and 4 s (or `Retry-After`, at most 30 s), only on no response, 429 or 5xx; other errors keep TanStack's default. Before this, every failed query was retried 3 times, 404s included. The scanner (`retry: false`) and price history (`retry: 1`) keep their own settings.
    - Found while doing this: the scanner told "no such printing" apart by the text `] 404` in the error message, which the new messages would have broken silently. It now checks `ScryfallError.status === 404`.
    - Checks: typecheck, lint, the node tests (239 pass, with the new `tests/services/scryfallFetch.test.ts`) and the build pass. Against the real Scryfall from Node, five requests fired at once started 99–100 ms apart and an unknown card gave a `ScryfallError` with status 404. In headless Chromium (Playwright, outside the repository) on a production build served with `vite preview`: Home and a card's details (7 Scryfall requests: card, names, search, rulings, oracle printings, two printing pages) started 93–205 ms apart; a search with no results got Scryfall's 404 once, with no retry; rulings were shown and there were no page errors. On a dev server started before `scryfallFetch.ts` existed, two gaps were 64 and 68 ms, most likely because hot reloading left two copies of the module, each with its own queue; restart `npm run dev` after adding a module that keeps state.
  - Step 2, the question asked on 2026-12-12 ("can TanStack do this?"): partly. TanStack Query already does the retries, caching, request sharing and cancellation, and step 1 uses it for all of them. It does not make HTTP requests or check their contents: `queryFn` must do that, here through `scryfallFetch`. TanStack has a separate library for rate limiting, TanStack Pacer (queues, throttling, rate limits), which could replace the about 20-line queue from step 1; it is a new dependency, and its maturity was not verified on 2026-12-12. There is no TanStack library for response schemas; that would stay Valibot or Zod. Step 2 stays open with these options.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-091: Optimistic updates that do not undo each other

- Status: Implemented in the repository (2026-12-12); step 2 decided: keep `optimisticCache.ts`, refetch after a failure
- Date: 2026-12-12
- Decision:
  1. **Decided, fix for review issue 1:** the single mutations in `useBinderCopies.ts` (`addCopy`, `updateCopy`, `moveCopies` and the others), `useDeckManagement.ts` and `useBinders.ts` roll back with the row-level `restoreRows` (`optimisticCache.ts`) that the bulk actions already use, instead of restoring a snapshot of the whole list.
  2. **Evaluating:** replace most of `optimisticCache.ts` (211 lines) with TanStack Query v5's own tools, either `invalidateQueries` in `onSettled` or the variables-based optimistic UI (`useMutationState`).
- Why: When action B succeeds while action A is still pending and A then fails, A's whole-list snapshot removes B's change. B's Realtime echo is skipped as a local change, so the screen stays wrong until the next refetch.
- Alternatives considered (question answered on 2026-12-12): Invalidate the list in `onError` instead of `restoreRows`. Wait for step 2.
- Consequences: Step 1 touches three hooks; extend `tests/binder/optimisticCache.test.ts` with the two-action case. D-071's "0 round trips" for Binder/Deck actions must stay true; step 2 is measured against it.
- Step 2 (question answered on 2026-12-12): keep the cache patching in `optimisticCache.ts`, and after a failed single action also refetch the lists it patched. `useMutationState` was not chosen: one action changes several lists (copies, deck entries, decks) that many components read (Binder, Decks, card tiles, popovers, collection value), and each of them would have to merge the pending actions itself. `invalidateQueries` in `onSettled` for every action was not chosen either: the cache patch is still needed for "0 round trips" (D-071), so it would only add one request per action; refetching after a failure only costs one request per failure and also covers two actions on the same row.
- Implemented on 2026-12-12 (`feature/d-091`):
  - Instead of each action listing the ids it touched, `patchLists` records them: `changedRowIds` compares the list before and after the patch and keeps the ids of rows added, removed or replaced (untouched rows stay the same objects with `updateById`, `releaseDeckEntriesOf`, `filter` and spreads; every patch in the two hooks was checked). A list whose rows have no `id` falls back to putting the whole list back.
  - `rollbackPatches` replaces `restoreLists` (removed) in all 12 single actions: in `useBinderCopies.ts` `addCopy`, `addCopyToDeck`, `updateCopy`, `removeOrDisposeCopy`, `moveCopies` and `moveCopyToLocation`; in `useDeckManagement.ts` `renameDeck`, `setDeckCover`, `addDeckCard`, and through `undoMarkAndPatch` `deleteDeck`, `updateDeckCard` and `deleteDeckCards`. Each changed row goes back to its state before the action (an added temporary row is removed, a removed row comes back in its old place); other rows keep their current state.
  - After the rollback, the patched lists are refetched only when no other mutation is pending (`queryClient.isMutating() <= 1`, the failing one included): while another action is pending, a refetch would drop its optimistic change from the screen.
  - `useBinders.ts` needed no change: binders change in the cache only after the server answers, so there is nothing to roll back. The bulk actions keep `restoreRows` (D-080).
  - Tests in `tests/binder/optimisticCache.test.ts`: A fails after B succeeded (B's change stays), a failed add leaves no temporary row, a removed row returns in place, and the refetch happens alone but not while another action is pending. With whole-list rollback, the first of these fails. Typecheck, lint, the node tests (244 pass) and the build pass. Not exercised in a browser (the actions need a signed-in account).
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-092: Undo that survives closing the tab

- Status: Step 1 implemented in the repository (2026-12-12); step 2 deferred
- Date: 2026-12-12
- Decision:
  1. **Decided, fix for review issue 3:** on `pagehide`, `src/features/undoWindow.ts` starts every pending request at once, with no awaited promise before it, and with `fetch(..., { keepalive: true })`, so the browser does not cancel it while the page unloads.
  2. **Evaluating:** move undo into the database. A soft-delete column (`deleted_at` / `disposed_at`) is set immediately by an RPC, Undo clears it, and a scheduled `pg_cron` job purges old rows. That replaces the 8-second client-side wait.
- Why: The comment in `undoWindow.ts` says the action is sent when the tab closes, but the request is usually dropped.
- Alternatives considered (question answered on 2026-12-12): No quick fix and wait for soft delete. Decide soft delete now.
- Consequences: Step 1 needs a check that the Supabase client call can carry `keepalive` (or a direct `fetch` to the RPC endpoint with the user's token). `keepalive` request bodies are limited to 64 kB in total, which is within D-085's 500-id cap. Step 2 is a schema change: migration, rollback, RLS so that every select hides deleted rows, pgTAP, and `pg_cron` on the project.
- Step 2 (question answered on 2026-12-12): deferred. Soft delete would make undo survive a crash, a frozen phone tab or a switch to another device, but it needs a `deleted_at` column on two tables, every RLS policy and query changed to hide deleted rows, a `pg_cron` purge job, a review of the D-085 constraints and the Realtime events, and a migration with rollback and pgTAP. Step 1 covers the normal case, closing the tab. Revisit if actions are still lost or undo across devices is wanted.
- Step 1 implemented on 2026-12-12 (`feature/d-092`):
  - The Supabase client cannot carry the request: `supabase.rpc()` reads the session asynchronously before its fetch, so even with `keepalive` the fetch would start after the page is gone. `src/services/keepaliveRpc.ts` therefore keeps the access token in memory (from `getSession` and `onAuthStateChange`) and `sendRpcOnClose` starts a plain `fetch` to `/rest/v1/rpc/<name>` with `keepalive: true`, the publishable key and the user's token, synchronously. It refuses (returns false) when signed out, when the token has expired, or when the body is over 60 kB (`buildKeepaliveRpc` in `keepaliveRequest.ts`; 500 ids are about 20 kB).
  - `undoWindow.ts`: a window can get a `sendOnClose` function. On `pagehide`, each open window calls it inside the handler; if it started the request, `wait` resolves `"sentOnClose"` and the mutation returns without its normal request (sending it again would fail with "not found" and roll the screen back). Otherwise `wait` resolves `"send"`, the earlier path. `wait` now resolves to `"send" | "sentOnClose"`.
  - The four bulk actions register their RPC: `deleteCopies` and `disposeCopies` (`useBinderCopies.ts`), `removeDeckEntries` and `deleteDeckEntries` (`useDeckManagement.ts`). The scanner's undo window (D-064) needs nothing: its cards are already saved.
  - If the token expires exactly while the tab closes, or the browser drops the keepalive request anyway, the action does not happen: the safe side for the data.
  - Checks: tests in `tests/binder/undoWindow.test.ts` (the request starts during the `pagehide` event, an undone window sends nothing, the fallback resolves `"send"`) and `tests/services/keepaliveRequest.test.ts` (URL, method, keepalive, headers, 500 ids fit, too large refused). Typecheck, lint, the node tests (241 pass) and the build pass. The request shape sent without a user token to the real project's `/rest/v1/rpc/delete_binder_copies` got `401` / `42501` "permission denied", so the endpoint, method and headers are right and anonymous users stay refused. Not checked with a signed-in tab actually closing.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-093: Realtime channels

- Status: Step 1 implemented (2026-12-12); step 2 rejected (2026-12-12)
- Date: 2026-12-12
- Decision:
  1. **Decided, fix for review issue 2:** `src/hooks/useRealtimeInvalidation.ts` adds `crypto.randomUUID()` to each channel name (`invalidate-<table>-<userId>-<uuid>`). A quick unmount and remount (React StrictMode, or two hooks at once) then never reuses a channel that is still closing.
  2. **Rejected:** one channel per user that listens to all tables and invalidates the matching query keys, in place of one channel per table per hook.
- Why: With supabase-js 2.x, `channel()` returns the existing channel for a name that is already in use, and `removeChannel` is async. A reused closing channel gives "cannot add postgres_changes callbacks after subscribe()" or lost events.
- Alternatives considered (question answered on 2026-12-12): Only step 2. Leave both as Evaluating.
- Step 2 rejected (2026-12-12): all channels already share one WebSocket, and a page mounts at most three hook instances (favorites, binders, binder_cards). A shared channel would need a ref-counted provider touching every Realtime hook for little gain.
- Consequences: Step 1 is in `src/hooks/realtimeChannelName.ts`, used by `useRealtimeInvalidation`, and tested in `tests/hooks/realtimeChannelName.test.ts`. Before, a StrictMode remount, or any future second instance for the same table on one page, could throw "cannot add `postgres_changes` callbacks after `subscribe()`" (checked in the installed `@supabase/realtime-js`, supabase-js 2.119.2). Not browser-tested.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-094: Shorter RPC updates with `jsonb_populate_record`

- Status: Rejected (2026-12-12)
- Date: 2026-12-12
- Decision: Replace the 10–12 `case when p_copy_changes ? 'field'` blocks per update RPC with `jsonb_populate_record(v_copy, p_copy_changes)`, which merges only the keys present.
- Why: About 150 fewer SQL lines, and a new column no longer needs a new `case` block.
- Alternatives considered: Keep the ladders (chosen).
- Rejected (2026-12-12): Only one live function has the ladder, `move_binder_copy_to_location` (11 blocks, about 55 lines, latest body in `20261212145611_value_checks.sql`); the other copies are in older migrations and cannot change, so the saving is about 45 lines, not 150. A new migration would repeat the whole function and its rollback the current body, so the repo would grow. A new column would still need an entry in the list of allowed keys (which must stay, so `id`, `user_id` and `scryfall_id` can never be changed this way) and in the `update … set` list. The rewrite would be a production migration with new pgTAP edge cases (`jsonb_populate_record` conversions) and no bug behind it. Reconsider if copy columns change often or more update RPCs with the same pattern appear.
- Consequences (had it been chosen): A migration that replaces the functions, with a rollback that restores the old bodies, and pgTAP tests showing that unknown or forbidden keys are still ignored (grants and D-085 checks still apply).
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-095: Dialogs and popovers from the platform or a library

- Status: Step 1 implemented (2026-12-12); step 2 Evaluating
- Date: 2026-12-12
- Decision: Replace the hand-written focus traps and Escape handling in `BinderFormDialog`, `AddBinderCopyDialog`, `PriceHistoryDialog` and `CardDetailsOverlay` with one of these:
  - the native `<dialog>` with `showModal()` (focus trap, Escape and an inert background built in, no dependency);
  - **Radix UI** Dialog and Popover;
  - **React Aria**.

  The libraries also handle popover positioning.
- Why: Less code and better accessibility than four separate traps.
- Chosen (2026-12-12): the native `<dialog>`, in steps, with no new dependency:
  1. **Implemented:** `src/features/dialog/ModalDialog.tsx` (with `ModalDialog.css`) wraps `showModal()`, used by `BinderFormDialog`, `AddBinderCopyDialog` and `PriceHistoryDialog`. Before, the two binder dialogs let Tab move focus to the page behind them although they said `aria-modal="true"`, and none of the dialogs made the page inert. The copied Tab trap and the window key listeners are gone.
  2. **Rejected (2026-12-13, D-096 step 6):** `CardDetailsOverlay` as a modal `<dialog>`. Everything outside a modal `<dialog>` is inert and below the top layer, also the notification stack (D-080), so Undo after an action in the overlay would be hidden and unusable. The overlay keeps its own layer and Tab trap; its card popovers moved to Radix Popover (D-096 step 6).
  - Popovers keep their own positioning; no Radix UI or React Aria.
- Alternatives considered: Keep the current dialogs. Radix UI or React Aria (a new dependency for what the platform now does).
- Consequences: The backdrop is now `::backdrop` (the `.binder-dialog-backdrop` and `.price-history-backdrop` classes are gone), and `.binder-dialog` sets its own width margin. Checked in a production build with Playwright (Chromium) on 12 Dec 2026, on the price history dialog opened from the card details overlay: it is modal, Tab and Shift+Tab stay inside, Escape and a backdrop click close only the dialog (the overlay stays) and focus returns to the price pill, at 1280 px and 390 px, with no console errors. The binder dialogs need a signed-in user and were not browser-tested. `--z-dialog` in `tokens.css` is no longer used by these dialogs.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-096: A form library for the large forms

- Status: Implemented (2026-12-13, steps 1 to 6 in one pull request)
- Date: 2026-12-12
- Decision: Move `AdvancedSearchForm` (616 lines) and `BinderCopyForm` (302 lines) to **TanStack Form** or **React Hook Form**, validated with the same schemas as D-090 step 2 (Valibot or Zod).
- Why: Shared validation and less hand-written state code.
- Chosen (2026-12-13): **TanStack Form** (`@tanstack/react-form` 1.33, same project as TanStack Query), with plain validator functions; no Valibot or Zod yet, since D-090 step 2 has not chosen one (TanStack Form accepts either later as it is). Asked on 2026-12-13 what it adds: per-field touched, changed and error state, validation on change, blur or submit, typed field names, list fields and submit state. It does not make the forms shorter (each input sits in a `form.Field`), and the URL part of advanced search stays nuqs.
  - `BinderCopyForm`: one `useForm` replaces 11 `useState`; in edit mode Save stays off until a field differs from the saved copy; a negative or invalid price shows `copyForm.priceInvalid` under the field; a deck as storage with a status other than owned shows `copyForm.deckNeedsOwned`, re-checked when the status changes (the database refuses it anyway). Draft, rules and draft-to-row mapping in `src/features/binder/copyFormValues.ts`.
  - `AdvancedSearchForm`: `useForm` replaces the `draft` state, formats are an array field; the unknown-set check runs when the Set field loses focus (once the set list is loaded) and on Search, with the message under the field, shown only while the field still holds that text. The draft follows the URL until a field is edited (TanStack Form's default-value update); Search writes the URL through nuqs and Reset clears both, as before (D-050 to D-055). Draft, rules and URL mapping in `src/features/search/advancedSearchDraft.ts`; `NameAutocomplete` gained optional `onBlur` and `invalid`.
- Alternatives considered: Keep the manual forms (recommended on 2026-12-13, because the forms are long from their fields and have two rules). React Hook Form.
- Standardizing every form on TanStack Form and Radix, analysed on 2026-12-13:
  - **Inventory.** Seven `<form>`s: `AdvancedSearchForm` and `BinderCopyForm` (step 1, on TanStack Form); `BinderFormDialog` (name and cover color, 3 `useState` and a hand-made "unchanged" check); `DecksPage` new-deck form (one name); `DeckCardPopover` (two small forms: a name field and a storage select); `AddSessionSetup` (scanner session, 8 `useState`, the same copy defaults as `BinderCopyForm`); `SearchControls` simple search (one `q` field written to the URL). Instant-apply controls without a submit, so not forms: `CardFilters`, `PreferencesPage`, the Binder and Decks view switches, `SelectionCheckbox`, `AddConfirm`, the details overlay text toggles. About a dozen pill groups use `aria-pressed` buttons; two native range sliders; native `<select>` everywhere.
  - **What TanStack Form covers:** every form with a draft and a submit. Its verbosity (one `form.Field` render function per input) is answered by its own composition API, `createFormHookContexts` + `createFormHook`: one app form hook with pre-bound field components (`TextField`, `SelectField`, `PriceField`, `FieldError`, `SubmitButton` with `aria-busy`), so each form lists fields instead of repeating markup. It does not apply to instant-apply controls (no draft, no submit) or to the one-field simple search.
  - **What Radix Primitives (`radix-ui` 1.8, unstyled, React 19 supported) would cover:** `ToggleGroup` for the `aria-pressed` pill groups (one keyboard pattern with arrow keys and roving focus, `data-state` for styling); `Popover` (positioning with collision handling) for the card popovers, which `CardTile` positions by hand today; `Dialog` together with `Popover` for `CardDetailsOverlay`, because Radix layers keep a popover inside a dialog usable, which is the blocker of D-095 step 2. Radix controls are controlled (`value`, `onValueChange`), so they sit inside a TanStack `form.Field` as they are.
  - **Where Radix should not be used:** `Select` (the native picker is better on phones, and the scanner is phone-first), `Checkbox`, `RadioGroup` and `Slider` (the native controls are already accessible and styled), `@radix-ui/react-form` (0.x, overlaps with TanStack Form), and `Dialog` for the three simple modals (D-095 step 1 already uses the native `<dialog>`).
  - **Steps** (asked on 2026-12-13 to keep them in one pull request, PR #61):
    2. **Implemented:** the shared form kit, `src/features/forms/`. `useAppForm.ts` (`createFormHook`) binds the field components of `fields.tsx` (`TextField`, `NumberField` with an optional unit, `DateField`, `TextAreaField`, `SelectField` with `placeholder`, `currentLabel` for an older stored value and `parse` for typed values, `CheckboxGroupField`) and the form components of `formParts.tsx` (`Form`, which sets the look: `plain`, `soft` or `page`; `SubmitButton`: off only while busy, with `aria-busy`, or with `requireChange` before any change; never off for invalid fields, because submitting shows the messages and a disabled default button would also block Enter). A field shows its message under the control, linked with `aria-describedby`. Messages are a typed union (`formMessages.ts`) translated from the new `forms` namespace (`priceInvalid`, `deckNeedsOwned`, `unknownSet` moved there; `nameRequired`, `deckRequired`, `copyRequired` new); a message with `forValue` only shows while the field still holds that value. `BinderCopyForm` and `AdvancedSearchForm` use it.
    3. **Implemented:** every other form on the kit: `BinderFormDialog`, `NewDeckForm` (one component for the Decks page and the deck popover), the deck popover's add form (deck and copy required, the copy list only for a Binder copy), `AddSessionSetup` (price rule shared with the copy form). `SearchControls` keeps a plain `<form>` (one field written to the URL); the deck popover's entry rows are a list editor, not a form.
    4. **Implemented (added on 2026-12-13): pop-ups that fit the screen.** `ModalDialog` draws the whole frame (title, optional subtitle, × button, a body that scrolls) and is never taller than the window, so a form is never scrolled both in the page and in itself. Each dialog sets `--modal-width`; the copy form shows in two columns in its 46rem dialog, so it fits a laptop screen without scrolling. On a phone (640 px wide or less, `SHEET_QUERY`) every pop-up is a full-width bottom sheet with a grip; dragging the grip or the header down closes it past a quarter of its height or with a quick flick (`useSheetSwipe.ts`, `shouldDismiss` tested), and springs back otherwise; not while saving. Edit in the Binder copies popover now opens the copy form in a pop-up (`BinderCopyDialog`, which also replaces `AddBinderCopyDialog`) instead of inside the popover.
    5. **Implemented:** Radix `ToggleGroup` (`@radix-ui/react-toggle-group`, the single package, not the all-in-one `radix-ui`) through `SinglePillGroup` and `MultiPillGroup` (`src/features/controls/PillGroup.tsx`): card filters (colors, rarity, place, kind), the details overlay language filter, simple/advanced search, the Binder and Decks view switches, and the language and hand-layout preferences. One Tab stop per group, arrow keys between pills, radio semantics for a single choice (pressing the pill that is on keeps it on); styles use `[data-state="on"]`. Single toggle buttons (favorite, flip, printed text) keep `aria-pressed`.
    6. **Implemented:** the card popovers on Radix Popover (`@radix-ui/react-popover`, approved with this step on 2026-12-13). `src/features/card-browser/CardPopover.tsx` replaces the hand positioning, the outside-click and Escape listeners and the disabled hover code of `CardTile` (about 250 lines): beside the button on a wide screen (left, or right without room, moved to fit the window, hidden while the button is scrolled away), a full-width sheet on the bottom edge at 640 px or less, anchored to a virtual element at the bottom of the window and swiped down like the pop-ups (`useSheetSwipe`; it replaces the fixed panel used at 860 px or less). `CardPopoverHeader` is the shared header and names the popover. `CardDetailsOverlay` provides its element through `CardPopoverContainerContext`, replacing the `popoverPortalTarget` prop. Found while building it: the overlay stays its own layer, not a native modal `<dialog>` (D-095 step 2 rejected), because a modal `<dialog>` hides the notification stack (D-080) behind it and makes it inert, so Undo after Sold or Delete in the overlay would be unusable; the popovers are not modal for the same reason. Radix closes on Escape in a document capture listener, so `ModalDialog` stops Escape in a window capture listener (a pop-up opened from a popover, such as editing a copy, keeps Escape), and the overlay ignores an Escape a popover already handled (`defaultPrevented`). The popovers no longer stop `pointerdown` (it kept Radix from seeing the next outside click); `SmallScreenHand` ignores presses from portaled content instead. The popover's contents scroll as one under a header that stays (`Binder.css`): the deck popover's entries list used to scroll on its own under the new-deck and add forms and was only a few lines high, so its forms looked cut off. Each popover has its own open state: Radix closes on the click of an outside press, and a shared state closed the other popover first, so focus went back to its button and closed the new one.
- Follow-up fixes on 2026-12-13 (same pull request): disabled controls showed the `wait` pointer, also when nothing was loading (for example Save before a change); they now show `not-allowed` everywhere (`base.css` plus the components' `:disabled` rules), and a control waiting for its own request has `aria-busy="true"` and shows `progress` (sign-in, sign-out, card tile actions, Save in the copy and binder forms, Decks page and Binder Move buttons). The D-095 `ModalDialog` closed itself at once in development: StrictMode runs its effect twice and the first run's queued `close` event arrived after the second `showModal()`, so the price pills seemed to do nothing; a `close` event while the dialog is open is now ignored (production builds were not affected).
- Consequences: Three new dependencies (approved 2026-12-13): `@tanstack/react-form`, `@radix-ui/react-toggle-group` and `@radix-ui/react-popover`. The main bundle grows from 276 to 322 kB gzip (TanStack Form about 14 kB, the form kit and pop-up frame about 3 kB, ToggleGroup about 9 kB, Popover about 20 kB; see D-097). New node tests: `tests/binder/copyFormValues.test.ts`, `tests/search/advancedSearchDraft.test.ts`, `tests/forms/formMessages.test.ts`, `tests/dialog/sheetSwipe.test.ts`. Also checked with Playwright on the dev server on 2026-12-13 after steps 2 to 5: advanced search behaves as below on the kit; the price history pop-up fits a 1280×800 window with the × focused, is a full-width bottom sheet at 390 px, springs back after a short drag and closes (overlay stays) after a long one; the pill groups toggle, update the URL, keep a single choice on, and move with the arrow keys. After step 6, with a temporary harness that rendered a `CardTile` with test data inside an overlay-like container on the dev server (not committed): at 1280×800 the Binder popover opens left of its button inside the container, is named by its header, focuses its ×, closes on Escape (focus back to the button, the overlay's listener not reached), on an outside click and on its button; Escape in the edit-copy pop-up opened from it closes only the pop-up; one click on the other button switches popovers; at 390×800 it is a full-width sheet on the bottom edge that springs back after a short drag and closes after a long one. Not browser-tested (they need a signed-in user): the copy, binder and deck forms, the copy edit pop-up, the Decks page and the popovers in the real pages. Checked in a production build with Playwright (Chromium) on 2026-12-13: advanced search starts from the URL (set code shown as its name, colours, price, format chips), an unknown set shows its message on blur and blocks Search, the message disappears once the field changes, adding and removing format chips and Search write the expected `s_` parameters, and Reset clears the URL and the fields. `BinderCopyForm` needs a signed-in user and was not browser-tested. The nuqs URL state of advanced search is unchanged.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-097: Main bundle size regression

- Status: Implemented (2026-12-13)
- Date: 2026-12-12
- Decision: Find out why the main chunk grew from 807 kB (D-071 baseline, `docs/perf/d-071-measurements.md`; 218 kB gzip after D-071) to 947 kB (275 kB gzip; review issue 6), and by 13 Dec 2026, after D-096, to 1,098 kB (322 kB gzip), using **rollup-plugin-visualizer**; then lazy-load what Home does not need, and keep a size budget in CI.
- Analysis (13 Dec 2026, visualizer on the production build): most of the main chunk is what Home needs (react-dom, react-router, Supabase, TanStack Query and Table, nuqs, i18next, the pill groups). Loaded at startup but not needed for Home: TanStack Form, the form kit and the card popovers' contents (about 30–35 kB gzip), Radix Popover with floating-ui and its layers (about 20 kB), and the strings of the three languages not in use (about 17 kB).
- Chosen (2026-12-13), steps in one pull request:
  - **D. Bundle report:** `rollup-plugin-visualizer` as a devDependency; `npm run analyze` builds in the `analyze` mode and writes `bundle-report.html` (gitignored).
  - **A. Forms on demand:** the Binder copies and deck popovers' contents load on the first open, or when the pointer or focus reaches their button (a "Loading…" line shows meanwhile, then the × takes focus as before); the add-copy pop-up of Home and Search and the advanced search form load when first shown. TanStack Form and the form kit leave the main chunk (a 16 kB shared chunk, also used by the Binder, Decks and Scan pages). 322 → 299 kB.
  - **B. Radix Popover on demand:** `CardPopover` loads when a tile with a popover renders, so signed-out visitors never download it; until it arrives the button shows alone, and a click on it then still opens the popover. 299 → 278 kB.
  - **C. Strings per language:** English stays bundled (the fallback); French, Dutch and German are one file each with every namespace (about 8 kB gzip), loaded by `loadLanguage` only when chosen. `main.tsx` waits for it before the first render (no English flash), `LanguageProvider` before switching. 278 → 258 kB.
  - **Preloaded in idle time:** so they are usually there before first use, `preloadLikelyCode` (`src/app/lazyPages.ts`, D-071's idle preload) fetches these parts once the first screen is done and the session is known: the popover, its contents and the add-copy pop-up when signed in, the advanced search form always, then the Binder, Decks and Favorites pages as before. The components load through the same functions (`lazyParts`). Checked on a production preview, signed out: the advanced search form and the form kit arrive about 1.8 s after Home, the popover code does not.
  - **Budget:** `scripts/check-bundle-size.ts` (`npm run size`, a step of the CI build job) fails above 270 kB gzip (zlib level 9; Vite prints about 1 % more). Raising it is a recorded decision, after `npm run analyze`.
- Alternatives considered: A note in D-071 only. Splitting Supabase (Realtime is needed on Home for signed-in users) or react-router (Home needs it). A warning instead of a failing budget. Loading every language per namespace (33 small files) instead of one file per language.
- Consequences: The main chunk is 257.6 kB gzip (zlib level 9; Vite prints 260 kB), down from 322 kB, still above D-071's 218 kB: the rest is D-074 to D-096 features Home uses (pill groups, value dashboard, nuqs, more strings). A non-English first visit waits for one more file (about 8 kB) before the first paint; a popover or form opened before the idle preload finishes shows "Loading…" briefly. One more devDependency. Checked on a dev server with Playwright on 13 Dec 2026: French at startup (`<html lang="fr">`, French navbar), switching to German and back to English in Preferences, the advanced search form from `?s_mode=advanced`, and the card popovers through a temporary harness (not committed): first open (focus on ×), toggle, switching popovers and Escape. Not checked on the real pages signed in, nor on a slow network.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-098: Tests for hooks and components

- Status: Evaluating
- Date: 2026-12-12
- Decision: Add **Vitest** and **Testing Library** for hooks and components, and keep pgTAP for the database. Whether the existing `node:test` tests move to Vitest or both runners stay is part of the evaluation.
- Why: `node:test` covers pure logic only. The UI logic (optimistic hooks, dialogs, forms) has no tests.
- Alternatives considered: Keep `node:test` only.
- Consequences: New devDependencies (approval needed), a new command in AGENTS.md and in `pr-checks.yml`.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-099: Quicker ways to create binders and decks and to add cards to decks

- Status: Evaluating (direction chosen on 2026-12-12; the option for owned cards is still open)
- Date: 2026-12-12
- Decision: Make creating a binder or deck and adding cards to a deck quick and flexible, without a detour through the binder icon.

  **Today:**

  | Task | How |
  | --- | --- |
  | Create a binder | Binder page only (`BinderFormDialog`: name and color) |
  | Create a deck | Decks page, or the "New deck" field in the deck icon's popover (`DeckCardPopover`, name only) |
  | Put a card you own but have not recorded yet into a deck | Binder icon → Add copy → choose the deck as location in `BinderCopyForm`; the deck icon cannot do it, because its "Binder copy" kind only lists copies that already exist and are in no deck |
  | Add a proxy or a virtual entry | Deck icon, one entry per click |
  | Many cards at once | Scan Add mode only (D-064) |

  **Changes:**
  1. **Owned cards from the deck icon.** The evaluation picks one of:

     | Option | How | Pros | Cons |
     | --- | --- | --- | --- |
     | A. "New owned copy" kind | A fourth kind next to Binder copy, Proxy and Virtual creates the Binder copy (Loose, or in the deck as location) and the `kind='binder'` deck entry in one step; the copy details (condition, finish, language, acquisition…) are optional and folded away | Clear: each kind does one thing | Four kinds to choose from |
     | B. One "Owned" kind with a picker | The owned-copy picker lists the free copies plus "+ New copy" at the top | One kind for everything you own; the common case (a new copy) is one choice | The picker mixes picking and creating |

  2. **Create from the pickers.** Every binder or deck list gets a "+ New binder…" / "+ New deck…" entry: the deck popover, the location list of the add-copy form, the move dialogs and the Scan setup. The new binder or deck is then selected in that list. The binder icon's popover can also create a binder, as the deck popover already creates a deck.
  3. **Short create form.** A name is required; the other fields are folded under "More" (binder: color, with today's default; deck: format and notes). The Binder and Decks pages use the same form.
  4. **Quantity.** The deck popover (and the add-copy dialog) gets a quantity: N proxies, N virtual entries or N new owned copies at once.
  5. **Bulk add from a selection.** With cards selected (the existing selection bar in search, Binder and Decks), "Add to deck" adds them all to one deck, with **one kind chosen for the batch**: owned (selected Binder copies move into the deck, and new copies are created for search results), proxy or virtual.
  6. **Paste a deck list.** A deck gets "Import list": text in the common format (`4 Lightning Bolt`, optionally `(M11) 149`).
     - **Printing:** set and number when the line has them, otherwise the printing Scryfall returns for the name.
     - **Kind:** free owned copies of that card are used first, and the missing count becomes proxy or virtual, chosen once for the whole import.
     - Lines that match no card are listed after the import (or before, in a preview; to settle during the evaluation), not silently dropped.
  - **Limit:** one quantity, bulk or paste action adds at most 500 entries, the D-085 cap. Larger actions are split into batches of 500 automatically.
- Why: Putting a card you own into a deck today takes the binder icon, a form and a location list, and the deck icon looks like the obvious place to do it. Creating a binder means leaving the current page. Building a deck from a list means one click per card.
- Alternatives considered (questions answered on 2026-12-12):
  - Owned cards: settle A or B now (chosen: evaluate both).
  - Create: a global "+" button in the navbar; keep creation on the pages only. Chosen: the pickers and the binder popover.
  - Create form: name only; the full form. Chosen: name plus an optional fold.
  - Quick adds: remember the last deck, kind and binder on the device (not chosen).
  - Paste kind: one kind for the whole list; a review table with a kind per line. Printing: a free owned copy's printing; a picker per line.
  - Bulk kind: owned from Binder only; the paste rule.
  - Limit: refuse above 500; settle later.
- Consequences:
  - Steps 1 to 4 reuse the existing mutations (`addDeckCard`, `addCopy`, `createDeck`, `createBinder`). Creating a copy and its deck entry together, and adding N or 500 entries, call for insert RPCs that do the work in one transaction (one copy plus entry; arrays capped at 500, as in D-085), with rollback and pgTAP tests. That way a failure does not leave half a batch.
  - The paste import needs a list parser (a pure, tested function) and Scryfall lookups by name and by set/number through `/cards/collection` (75 identifiers per request), paced by the shared queue (D-090 step 1).
  - Bulk and paste adds need one notice with Undo for the whole batch (D-080, D-092).
  - New strings in all four languages (D-075).
  - Forms and dialogs are touched by D-095 (dialogs) and D-096 (forms); those choices decide how the short create form and the import dialog are built.
  - Touches more than two files: each step is planned and approved separately, on its own feature branch.
- Source: conversation of 2026-12-12 (creating binders and decks, adding cards to decks)

## D-100: Review the content and logic of the binder and deck forms

- Status: Evaluating
- Date: 2026-12-13
- Decision: Review every form that records or changes binders, copies, decks and deck entries, one form at a time, on two levels:
  - **Content:** which fields it shows, their order and grouping, labels and help text, defaults, which are required, and what can be folded away.
  - **Logic:** validation rules and their messages, fields that depend on each other, when Save is allowed, what one save changes (copy, deck entry, storage), and how errors and Undo (D-080) are reported.

  The review produces one table per form (field, today, proposal) and a list of the inconsistencies between forms. Each change then gets its own step.

  **Forms in scope:**

  | Form | Where | Today |
  | --- | --- | --- |
  | Create / modify binder | `BinderFormDialog` (Binder page) | Name and color; on the form kit (D-096) |
  | Add / edit copy | `BinderCopyForm` in `BinderCopyDialog` (binder icon, Binder copies popover) | Status, storage (binder, deck or Loose), condition, finish, language, acquisition, price, date, location, notes; on the form kit |
  | Copy actions | `BinderCopiesPopover` | Sold, Lost, Given away, Restore, Delete; buttons, no form |
  | Move selected copies | Binder page selection bar | "Move to" list (Loose or a binder); plain state |
  | New deck | `NewDeckForm` (Decks page, deck popover) | Name only; on the form kit |
  | Add to deck | `DeckCardPopover` add form | Deck, kind (binder copy, proxy, virtual), owned copy; on the form kit |
  | Edit a deck entry | `DeckCardPopover` entry rows | Deck, kind, owned copy, Save, deck cover; take-out: destination, Remove, Sold / Lost / Given away, Delete; plain state, not on the form kit |
  | Remove selected entries | Decks page selection bar | "Owned copies go to" list; plain state |
  | Scan session setup | `AddSessionSetup` (target binder or deck, copy details for the session) | On the form kit |

  **Questions the review answers:**
  1. **Same field, same rules.** Storage, condition, finish, language and kind should have the same options, labels and order wherever they appear (copy form, deck popover, scan setup, selection bars).
  2. **Dependent fields.** A deck as storage needs status owned; the "Binder copy" kind needs a free owned copy; a copy disposed while in a deck; what happens to an entry when its copy moves.
  3. **Overlapping paths.** A copy can be put in a deck from the copy form (storage) and from the deck popover (kind "Binder copy"). The review decides whether both stay, and how each explains the other.
  4. **What a save does.** Every form says, before or after saving, what changed (copy, entry, folder), and one Undo covers it.
  5. **Required and optional.** Which fields are needed to save, and which are folded under "More" (D-099 step 3).
  6. **Deck entry rows on the form kit.** The entry rows and the take-out actions are the last binder and deck forms on plain state; they move to the kit (D-096) with their rules as `FormMessage`s, or the review records why not.
- Why: D-096 moved the forms to one kit and made them fit the screen, but kept their fields and rules as they were. They grew one at a time (D-036, D-071, D-079, D-082), so the same field can differ between forms. Adding a copy straight into a deck is also confusing today (D-099).
- Relation to other decisions: D-099 adds new paths (create from the pickers, quantity, bulk and pasted lists). This review settles the existing forms first, so those additions follow the same rules. It changes no database rules; a change that needs one (for example, a copy and its entry saved together) is planned under D-099.
- Consequences:
  - The review itself only changes documentation. Each change it proposes is planned and approved separately, on its own feature branch.
  - Changed strings in all four languages (D-075).
  - Browser checks need a signed-in user.
- Source: conversation of 2026-12-13 (after D-096: review all forms for binders and decks)
