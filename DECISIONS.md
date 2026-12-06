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

## D-078: Price history pop-up for one printing (static files from mtg-price-history)

- Status: Implemented (2026-12-06, branch `feature/d-078-price-history`)
- Release: pending
- Date: 2026-11-22 (adapted 2026-12-06: first for cardbase.dev, then, once cardbase.dev turned out to have stopped updating, for the mtg-price-history static files)
- Issue: #29 (with D-076, D-077)
- Decision: Clicking a price pill of a printing opens a pop-up with that printing's price over the last 90 days, read from the static files of **mtg-price-history** (github.com/Louis1190/mtg-price-history, served on GitHub Pages at `https://louis1190.github.io/mtg-price-history/`), instead of building price-history jobs of our own.
  - **Where:** every price pill, in every print box (`PrintInfo`, D-082): card details printings, Binder copies, deck entries, Favorites and printing search results. The pill becomes a button; the non-foil pill opens the Cardmarket normal series (`cm.n`), the foil pill the Cardmarket foil series (`cm.f`).
  - **Data:** Cardmarket's price guide *trend* in EUR only, the same figure as the app's prices (Scryfall's `eur` / `eur_foil`, D-077), so the history continues the pill's value. Checked 2026-12-06: Sol Ring (LEA) ended at €1,061.58 in both. The files hold one price per day from 2026-07-15 on, rebuilt from MTGJSON by that project's own scheduled job (GitHub Actions, up to four times a day).
  - **Reading it, straight from the browser** (no Edge Function, no key: the files are sent with `access-control-allow-origin: *`):
    1. `site.json` says where the shard files are (`"shards": ""` = the same site); read once and cached.
    2. `s/<xyz>.json.gz`, where `xyz` is the first three characters of the Scryfall id: a gzip of `{ "_": { "v": 1, "asOf", "newDays" }, "<scryfallId>": { "<vendor>.<finish>": record } }`, about 10–40 KB (6.8 KB for Sol Ring's). GitHub Pages sends it as `application/gzip`, so the app unpacks it with the browser's `DecompressionStream("gzip")`.
    3. A record is `[start, end, [offset, cents], …]` in days since 1970-01-01, storing only changes; `null` marks days without data. A small pure decoder (tested) turns it into `[date, price]` points, as in the project's README.
    4. A file whose `_.v` is not 1 is ignored (the pop-up then says no history is available).
  - **Period:** the last 90 days up to the file's `asOf`; less while the history is shorter.
  - **Caching:** one TanStack Query entry per shard file (it serves every printing whose id starts with the same three characters), fetched only when a pop-up opens, kept for a few hours (the files change at most four times a day; GitHub Pages sends `max-age=600`). Not persisted in `localStorage`.
  - **Pop-up content:**
    - a line chart drawn by hand in SVG (no chart library), with a hover / tap readout of the date and price, and a text equivalent for screen readers;
    - the lowest and the highest price of the period, with their dates;
    - the change over the period, first to last point, in EUR and %;
    - today's price (the pill's Scryfall value) next to the history's last point;
    - the source and data date: "Cardmarket trend, from MTGJSON via mtg-price-history, data until <asOf>".
  - **No history** (no `cm.n` / `cm.f` series for the printing) or a file that cannot be read: the pills stay clickable and the pop-up says no price history is available.
  - Prices go through `formatEur`, dates through `formatDay` (D-075); new strings in all four languages.
- Why: Issue #29 asks for value history, and history has to be stored by someone every day: Scryfall and Cardmarket only publish today's price, and MTGJSON's 90 days come as one 147 MB file. These files are already that store, keyed by Scryfall id, current, free, and readable from the browser, so the pop-up needs no job, no price table, no server part and no key. The app is for personal use, which is what the files' prices are provided for.
- Alternatives considered (2026-12-06):
  - **cardbase.dev** (first choice of this revision): an API keyed by Scryfall id, with 30 days anonymous or 365 days with a free key. It **stopped updating on 9 Sep 2026**: `meta.as_of` stays 2026-09-09 with or without a key (tested with a free key: Sol Ring's Cardmarket series went back to 2026-06-02, 99 points, but no later than 9 Sep); `GET /v1/status` reports `latest_price_date: 2026-09-09` with every importer last run OK that day around 06:36 UTC; the bulk download has no file for recent dates; `/v1/movers` shows broken values. It also sends no CORS headers (an Edge Function would have been needed) and shares one anonymous limit of 10 requests per minute per IP.
  - **TCGGraph** (tcggraph.com): maintained, Cardmarket EUR history per printing, but from $29 a month, a server-side key, and Magic's Cardmarket history only since 8 Sep 2026.
  - **TCG API** (tcgapi.dev): free tier 7 days of history and non-commercial only; 90 days from $19.99 a month; keyed by TCGplayer id; its Cardmarket history is not confirmed in its endpoint docs.
  - **TCGAPIs** (tcgapis.com): 100 free credits in total, then paid; its own table says Cardmarket has no daily history.
  - **TCG Strat**: free and browser-friendly but no history and USD only. **TCGCSV**: TCGplayer (USD) daily archives, one file per day, repeated downloads may be banned. **Hugging Face datasets**: one-off snapshots, not current.
  - **The original D-078 plan**: a daily Supabase job storing prices or totals, and a value chart on Home. Not chosen; a collection-wide chart is not part of this decision.
  - Other choices (questions answered on 2026-12-06): TCGplayer and Card Kingdom (USD) or buylist prices too (chosen: Cardmarket EUR only); both finishes in one chart (chosen: the clicked pill's); only the card details printings (chosen: every price pill); a chart library (chosen: hand-drawn SVG); 30 days, everything available or range buttons (chosen: the last 90 days); making pills without history not clickable (needs a lookup per printing before showing the pills; chosen: the message in the pop-up); planning a fork of the project's MIT scripts on our own GitHub Actions as a fallback (not chosen: if the files fail, the pop-up says so).
- Consequences:
  - **Dependence on one person's project:** its README says it is "not a service with guarantees" and the files "may change shape or disappear". The app depends on it only for this pop-up; if it goes, the pop-up says no history is available and nothing else changes. Revisit then (or if the format version changes).
  - **Terms:** the price data comes from MTGJSON (MIT; the project's `NOTICE` carries the license) and is provided "as is, for personal use". The pop-up's source line credits it. If the app is ever offered to others or used commercially, this decision is reconsidered first.
  - No migration, no Edge Function, no secret. The price pills in `PrintInfo` become buttons (keyboard and screen-reader labels) that open the pop-up; a pure, tested decoder and a small hook read the files.
- Source: "[Issues] Decision plan review"; conversation of 2026-12-06 (price history pop-up)

## D-082: One framed print box for printings, covers and card copies

- Status: Implemented (2026-12-06, branch `feature/layout`)
- Release: pending (on dev)
- Date: 2026-12-06
- Decision: Card details printings, Binder and deck covers, Binder copies, deck entries, Favorites and the search results that show individual printings use one shared box: a frame around a text area and the print, with the text **always above the print**. The text depends on where the box is shown.
  - **Frame:** the card details print box as it is today (`--surface-border` border, `--radius-md` corners, `--bg-card` background, small padding).
    - **Proxy:** dashed `--text-accent` frame, with a faint diagonal hatch ("watermark") over the box background in the same color. The image itself is shown normally (no outline of its own).
    - **Virtual:** dashed frame in the button gold (`--btn-gold`, changed 2026-12-06 after a look in the browser), with the same diagonal hatch in the print box border color (`--surface-border`, the muted gold-brown). The image is shown normally (no grey filter).
    - Binder copies (owned) and owned deck entries use the normal frame.
  - **Text area:** the same fixed height for every box in one context, so the card images line up across a row; text that does not fit is clamped with an ellipsis.
  - **Text by context:**

    | Context | Text above the print | Below the print |
    | --- | --- | --- |
    | Card details printings | Unchanged: set name; set / number · date · language; price pills | — |
    | Binder and deck covers | Unchanged content: name, count, value | Modify/Rename and Delete buttons, inside the frame |
    | Binder copies | Card name (with the selection checkbox beside it); set / number · date · language; price pills | — |
    | Deck entries (a deck's cards and All cards) | Card name (with the selection checkbox beside it); set / number · date · language; price pills; in All cards, the deck name | — |
    | Favorites | Card name; set / number · date · language; price pills | — |
    | Search, Collection source | Card name; set / number · date · language; price pills; place as a count per type: owned copies (wherever they are), proxies and virtual entries, only the non-zero ones (for example "3 owned · 2 Proxies · 1 virtual") | — |
    | Search, Scryfall advanced search with a price filter (`unique=prints`) | Card name; set / number · date · language; price pills | — |

  - **Not framed:** Scryfall searches that return one card per name (simple search, advanced search without a price filter) and the Hand of the day keep the bare card tile.
  - **Deck cover card (added 2026-12-06):**
    1. **Commander candidates:** a card whose front face is a legendary creature, a legendary Vehicle or a legendary Spacecraft (front face type line), or whose front face's rules text says it can be your commander ("can be your commander"). For double-faced cards only the front face counts.
    2. **Automatic cover:** the rarest commander candidate in the deck. Rarity order: mythic > rare > uncommon > common > special and bonus (as now, special and bonus rank below common). A tie goes to the entry added to the deck first (as now).
    3. **No candidate:** the rarest card in the deck, same order and tie-break.
    4. **Chosen cover:** the user can pick the cover. Every deck popover of a card tile (search, Binder, Decks, card details) shows "Use as deck cover" for each deck the card is in; for the deck whose cover it already is, it shows "Use automatic cover" instead. The choice is saved on the deck in Supabase (a new nullable `decks` column pointing at the chosen `deck_cards` entry), so it is the same on every device. When that entry leaves the deck (removed, deleted, or moved away), the cover goes back to the automatic choice.
    - All entry kinds (owned, proxy, virtual) can be the cover, automatic or chosen.
  - **Deck kind label dropped:** the pill below deck entries ("Owned here", "Owned, unavailable", "Proxy", "Virtual") and the kind label on the card image go. The frame shows proxy and virtual; owned entries have no label, so "Owned, unavailable" (the linked Binder copy is gone) is no longer shown on the tile.
- Why: The three views grew separately: the card details printings have a framed box with text above the print, covers have their text below the print without a frame, and copies have no text (Binder) or a kind pill below (decks). One box makes the views read as one system, puts what identifies a printing (set, number, price) where the eye starts, and marks proxies and virtual entries on the whole box instead of only on the image.
- Why (cover): A commander deck is recognised by its commander; the old rule picked the rarest card first and used "Legendary" in the type line only as a tie-break, so a mythic sorcery or a legendary land could win.
- Alternatives considered (questions answered on 2026-12-06):
  - Scope: only the three views first named; every card grid; also the Hand of the day. Chosen: those three plus Favorites and the search results that show printings.
  - Cover buttons above the print with the text, or below and outside the frame. Chosen: below the print, inside the frame.
  - Proxy/virtual marking on the image only (today), on the frame and image, or a greyed whole box. Chosen: dashed frame plus hatch on the box, image normal.
  - Natural text height (never cut, images not aligned). Chosen: fixed height per context.
  - Virtual frame in the print box border color or the button gold (`--btn-gold`). First chosen: the border color; changed after seeing it to the button gold for the frame, keeping the border color for the hatch.
  - Deck kind label kept for every entry or only for "Owned, unavailable". Chosen: dropped.
  - Collection place as a full list of places or "first place +N". Chosen: count per type. Types: Binder / Loose / decks, or Binder / Loose / each deck kind. Chosen: owned, proxies, virtual.
  - Selection checkbox at the top of the text area or where it is now. Chosen: beside the card name.
  - Cover: special and bonus above or equal to mythic (chosen: below common, as now); tie-break by price or newest printing (chosen: first added); only owned, or owned and proxy entries (chosen: all kinds); any face of a double-faced card (chosen: front face); the chosen cover kept on this device only (chosen: in Supabase); saving the printing instead of the entry (chosen: the entry); "Use as deck cover" only on the Decks page, with or without a way back (chosen: every deck popover, with "Use automatic cover").
- Consequences:
  - A shared component (or shared classes) for the box replaces `card-detail__print`, the bare cover layout in `.page__cover-card` and the `deck-page__kind-pill`; the proxy outline, the virtual grey filter and the kind label in `CardTile.css` go.
  - Search needs to know whether its results are printings: Collection source, or Scryfall with a price filter (`toScryfallQuery` adds `unique: "prints"`).
  - Binder copies and deck entries render the card's prices and set line from the printing they already hold; the Collection "count per type" uses the copies and deck entries already loaded.
  - The fixed text heights add vertical space on the Binder, Decks, Favorites and search grids.
  - New user-facing strings (the place counts) need keys in all four languages (D-075).
  - The chosen cover needs a migration (with rollback) adding a nullable `decks` column that references `deck_cards(id)` with `on delete set null`, so a removed entry clears the choice by itself; RLS must only allow an entry of the same deck and user, with a pgTAP test. The column also has to be added to the update grants and to `src/types/database.ts`.
  - The cover rules live in one pure, tested function (replacing `getDeckCover` in `DecksPage.tsx`).
  - New strings ("Use as deck cover", "Use automatic cover") need keys in all four languages (D-075).
  - Touches more than two files; implement step by step on a feature branch, each step approved.
- Source: conversation of 2026-12-06 (harmonize the print boxes)

## D-083: Choose the window width at which the hand of the day switches

- Status: Implemented (2026-12-06, branch `feature/layout`)
- Release: pending (on dev)
- Date: 2026-12-06
- Decision: The preferences page gets a slider, under the hand of the day layout choice (D-081), that sets the window width at and below which Home shows the small-screen hand (carousel or spotlight) instead of the desktop fan (D-073).
  - **Range:** 620 to 1900 px in steps of 40 (620, 660, …, 860, …, 1900); default 860 px, the switch point until now.
  - **Only the hand moves:** the navbar, the floating filters and every other layout keep switching at 860 px.
  - **Saved** like the layout choice: on the device (`oracle-binder.hand-breakpoint` in localStorage) and, when signed in, in the account (new column `user_preferences.hand_breakpoint`, integer, default 860, checked to the range and the 40 px steps). At sign-in the account's value wins; an account without saved preferences gets the device's (D-075 rule).
  - **Feedback while dragging:** the chosen width (for example "1020 px"), the window's current width, and which layout Home shows at that width right now (the fan, or the chosen carousel or spotlight).
- Why: 860 px suits a phone or a small tablet, but on a narrow desktop window or a large tablet the user may prefer the carousel or spotlight (or keep the fan longer). The navbar stays fixed because its switch is in CSS media queries throughout the app.
- Alternatives considered (questions answered on 2026-12-06): moving the navbar too; 540–1440 px in steps of 20; named presets; saving on the device only (screen sizes differ per device); showing only the value. Steps of 40 from 600 left out 860, so the range was shifted to 620–1900 to keep 860 as the default (alternatives: default 840 or 880, or steps of 20).
- Consequences:
  - A migration with rollback and pgTAP test adds `user_preferences.hand_breakpoint` and its update grant; `src/types/database.ts` gets the column. The migration must be applied to the linked project before the app that reads the column is deployed.
  - A new localStorage key extends the persisted browser data contract (no breaking change).
  - `preferenceStorage.ts` gets the range, step, default, a validator and the device read, with tests; the hand layout context and `PreferencesSync` carry the width.
  - New strings in all four languages (D-075).
- Source: conversation of 2026-12-06 (hand of the day switch width)
