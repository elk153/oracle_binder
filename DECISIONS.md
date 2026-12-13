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

## D-089: Error reporting (the deferred part of D-089)

- Status: Deferred (2026-12-12)
- Date: 2026-12-12
- Decision: No error reporting service for now. The rest of D-089 (Dependabot, `npm audit` in CI) is implemented and released in v2026.12.1; see D-089 in `DECISIONS_HISTORY.md`.
- Why: Sentry would add a third party, a CSP host (D-084), a privacy note, a filter for user data, card notes and tokens, and about 25 kB of bundle (D-097), which is too much for the current number of users. Revisit if the app gets more users.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-092: Undo in the database (step 2 of D-092)

- Status: Deferred (2026-12-12)
- Date: 2026-12-12
- Decision: Move undo into the database: an RPC sets a soft-delete column (`deleted_at` / `disposed_at`) at once, Undo clears it, and a scheduled `pg_cron` job purges old rows, replacing the 8-second client-side wait. Step 1 (pending actions sent with `keepalive` when the tab closes) is implemented and released in v2026.12.1; see D-092 in `DECISIONS_HISTORY.md`.
- Why deferred: it would make undo survive a crash, a frozen phone tab or a switch of device, but needs a `deleted_at` column on two tables, every RLS policy and query changed to hide deleted rows, a `pg_cron` purge job, a review of the D-085 constraints and the Realtime events, and a migration with rollback and pgTAP. Step 1 covers the normal case.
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
