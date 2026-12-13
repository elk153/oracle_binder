# Implemented Decision History

Implemented, superseded and rejected decisions are retained here with their original IDs. Current, deferred and unresolved decisions remain in [DECISIONS.md](./DECISIONS.md). `Release: pending (on dev)` means the decision is implemented on `dev` but not yet in a release; the release step replaces it with the version.

## D-001: Logo and icon set for the web app

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-25
- Decision: The logo was traced from the uploaded raster into a vector SVG with CSS variables for all colors. A full icon set was generated from it: SVGs, favicon.ico, 180/192/512/1024 px PNGs in transparent, dark (#000000) and light (#ffffff) versions where relevant.
- Why: One vector source keeps every size consistent and lets the colors be edited in one place. The Apple-sized canvas (logo about 70% of the height) leaves room for iOS corner masking. A separate tight crop (about 92%) keeps the favicon readable at small sizes.
- Alternatives considered: A hand-drawn SVG would be cleaner but less faithful to the original. Inline SVG components via SVGR would allow runtime recoloring but need a new dependency. Both were not chosen for now.
- Consequences: Files live in public/. The CSS variables only work when the SVG is inlined, not through <img> or as a favicon. A maskable PWA icon and an og:image are not covered yet. The App Store icons are only needed for a native iOS build. Schema changes never go through the MCP; they follow D-014.
- Source: “[Branding] Logo and icon set”

## D-002: Theme toggle buttons in both navigation bars

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-25
- Decision: Each navigation bar gets its own round button that switches between the dark and light theme through the existing useTheme() hook. The icon shows the theme you will switch to (sun in dark mode, moon in light mode).
- Why: The theme state, the data-theme attribute and the theme tokens already existed, so the simplest fix was a button that calls setTheme. Separate components per bar let each match its own visual style (glowing two-layer icons in the NavBar, plain filled icons in the FloatingNavBar).
- Alternatives considered: One shared button component (less duplication, but the two bars look different). A toggleTheme function in the context (needs two more files). Saving the choice in localStorage (left for later; needs an early script to avoid a flash). Putting the FloatingNavBar button between the text field and "Go for it" (needs changes to Input.jsx).
- Consequences: The FloatingNavBar now follows the app theme instead of the OS setting. The choice is lost on reload. The NavBar mobile bar and the FloatingNavBar on narrow phones are wider or tighter and need a visual check. Each toggle contains the same one-line "pick the other theme" logic.
- Source: "[Theme] Dark/light toggle in navigation bars"

## D-003: V2 card browser data and integration boundary

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-26
- Decision: Implement the first card-browser flow under `/v2` and leave V1's
  card browsing behavior intact. Keep filters in the URL and apply them to the
  TanStack Query-cached result set; do not issue a Scryfall request for each
  filter change. Use existing dependencies, convert only the touched browser
  and navigation surfaces to TypeScript, and keep the new styling local to
  those features.
- Why: V2 is the target shell and its navbar already offers the search entry
  point. Reusing the query cache and the existing layout-aware card renderer
  avoids duplicate data requests and renderer logic while limiting risk to the
  working V1 app.
- Alternatives considered: Replacing V1, integrating the feature into both
  versions, filtering only a new server query per filter, adding a card-state
  library, and reorganizing all app CSS. These were not selected because V1
  must remain available, local filtering satisfies the requested cache-first
  behavior, existing packages already cover routing/query/table needs, and a
  broad migration is unnecessary.
- Consequences: Implemented. `/` opens the V2 home page, which displays seven
  cards from the daily mulligan set. V2 search filters only the first
  175-card Scryfall result page. The search-source toggle is URL-backed.
  The daily mulligan uses an explicit non-digital set-type allowlist because
  the Scryfall Set object has no booster-eligibility field; one
  `unique=cards`, random-ordered search request supplies the seven displayed
  cards.
- The details overlay uses one flip control beneath the artwork to switch the
  artwork and rendered face, gives the details column less width than the
  printings column, and shows flip/favorites/collection/decks actions on
  printing tiles. Favorites, collection and deck actions remain
  under-construction notices until those features have storage. Collection-mode
  search also remains an under-construction notice.
- The desktop navbar search border follows its content width. On mobile, the
  search icon expands and focuses the input; navigation links hide while it is
  focused. Enter or a second tap on the search icon submits, and Escape closes
  the field.
- Source: "[V2 Card Browser](./docs/card-browser-v2.md)"

## D-004: Supabase project and security baseline

- Status: Implemented. Standing policy that still applies. Archived 2026-11-22.
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Use one Supabase project in an EU region for local development and the Netlify site. Only the publishable key reaches the browser (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`). The auth redirect allow-list holds `http://localhost:5173/**` and the Netlify URL. Unused auth providers are off, and the Data API exposes only the `public` schema.
- Why: This is a solo learning app, so one project keeps setup small. A publishable key in a bundle is only safe because RLS restricts every row.
- Alternatives considered: Separate dev and production projects (safer, double the setup, can be added later). Any use of the secret/service-role key in the app (rejected: it bypasses RLS).
- Consequences: Dev and production share data. Free projects can pause after inactivity (verify current rules). Keys never go in chat or the repo, and Netlify holds the production values. New projects expose no tables to the Data API by default, so every migration must grant access explicitly. Legacy anon/service_role keys are not used. The enabled providers become GitHub and Discord, and Email is turned off at the end of D-070 (D-067). The production redirect entry is tightened to the callback route in D-008. Status: implemented once the checks above pass. Checked in code on 2026-11-21: `src/services/supabaseClient.ts` reads only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, and no `service_role` key appears in `src/`; the dashboard settings (region, redirect allow-list, providers, exposed schemas) cannot be checked from the repository.
- Source: "[Supabase] Auth and favorites plan"

## D-005: Supabase MCP is read-only

- Status: Implemented. Standing policy that still applies. Archived 2026-11-22.
- Release: none (developer tooling, not part of the app)
- Date: 2026-10-27
- Decision: Connect the Supabase MCP server to VS Code Copilot, scoped to this project with `read_only=true`. Schema changes are tracked and applied through the migration workflow in D-014.
- Why: Database content can carry prompt-injection text, so a write-enabled agent is a risk. Read-only still lets Copilot inspect schema, logs and advisors.
- Alternatives considered: Write-enabled MCP (faster, riskier). No MCP (loses the inspection help).
- Consequences: The workspace MCP entry is in the gitignored `.vscode/mcp.json`; first-time OAuth authentication in VS Code is still required. Copilot cannot apply migrations. To enable writes later, remove the flag, keep the project scope and per-call approvals, then record a superseding decision.
- Source: "[Supabase] Auth and favorites plan"

## D-006: Favorites table keyed to a card printing, with owner-only RLS

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Create `public.favorites (user_id, scryfall_id, created_at)` with primary key `(user_id, scryfall_id)`, an index on `(user_id, created_at desc)`, RLS enabled, and select/insert/delete policies for `authenticated` users on their own rows. `anon` has no access. `scryfall_id` is the Scryfall card id, which identifies one printing. There is no `profiles` table.
- Why: The composite key prevents duplicates and indexes lookups by user. The second index serves "latest added first". `user_id` defaults to `auth.uid()`, so the browser never sends it.
- Alternatives considered: Favoriting the card across printings via `oracle_id` (dedupes, but loses the printing). A `profiles` table now (nothing to store yet). Snapshotting card JSON (goes stale).
- Consequences: Two printings of one card are two favorites. A nullable `oracle_id` column can be added later without breaking anything. The migration is applied and verified in the project: the table, key, index, RLS policies and grants match this decision, and an anonymous Data API read is denied. The pgTAP owner-isolation suite is authored but still needs to run against a local Supabase database. Use the migration workflow in D-014, never the SQL editor.
- Source: "[Supabase] Auth and favorites plan"

## D-007: Supabase client and AuthProvider

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Add `@supabase/supabase-js`, create a single client in `src/services/supabaseClient.ts`, and add an `AuthProvider` with a `useAuth` hook. The provider sits inside `PersistenceProvider` and around `RouterProvider`. On sign-out it removes the favorites queries.
- Why: The library already stores the session and refreshes tokens. A context plus a hook matches the existing `ThemeProvider` pattern.
- Alternatives considered: Reading the session separately in each component (duplicated logic). A state library (new dependency, unnecessary). Auth UI packages (less to learn, less control).
- Consequences: The existing `@supabase/supabase-js` dependency and `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` configuration are used by the shared client. `AuthProvider` exposes session, user, loading state and sign-out through `useAuth`; sign-out removes favorites queries from the React Query cache. Implemented; sign-in UI and user-facing auth routes are covered by D-008.
- Source: "[Supabase] Auth and favorites plan"

## D-008: Email and password authentication

- Status: Superseded by D-067 (GitHub and Discord sign-in; email/password form removed on 2026-11-22, branch `claude/account-management-selection-85da20`)
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Add `/v2/login` with email/password sign-in and signup, plus `/v2/auth/callback` for email confirmation. After authentication, navigate to `next` only when it starts with `/v2/` and contains no `//` or backslash; otherwise use `/v2/home`.
- Why: Use Supabase's built-in password authentication rather than passwordless OTP, while keeping a dedicated route for account access.
- Alternatives considered: Passwordless email OTP (D-008's previous implementation); literal usernames (not supported as a native Supabase Auth identifier).
- Consequences: Supabase email confirmation must be enabled/configured as desired, and the callback URL must be in the Auth redirect allow-list. Email confirmation links are for signup verification only; normal sign-in uses the password. Password reset and profile management are outside this decision. Implemented.
- Source: "[Supabase] Auth and favorites plan"

## D-009: RequireAuth layout route

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Wrap `/v2/favorites`, `/v2/binder` and `/v2/decks` in a `RequireAuth` layout route. It renders nothing while the session loads, an inline sign-in invitation linking to `/v2/login?next=<current path>` when signed out, and `<Outlet />` when signed in.
- Why: An invitation fits your request better than a silent redirect, and the loading state avoids a flash.
- Alternatives considered: Redirecting to the login route (loses the page context). Guarding inside each page (duplicated).
- Consequences: This guard is UX only. Security is enforced by RLS, never by the client. Implemented.
- Source: "[Supabase] Auth and favorites plan"

## D-010: Paginated card source for the card browser

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Define a `CardSource` shape (`cards`, `isLoading`, `isFetchingNextPage`, `hasNextPage`, `fetchNextPage`, `error`). Implement it for Scryfall search with `useInfiniteQuery`, following `next_page` while `has_more` is true. Add a "Load more" button. Keep the current daily-set mode as a single page and leave V1 untouched.
- Why: One source shape lets search, favorites, collections and decks share the card browser. A button is the simplest trigger and keeps Scryfall requests polite.
- Alternatives considered: Infinite scroll with an intersection observer (a new dependency, can come later). A separate browser per page (duplicates the filter code).
- Consequences: Search results can be paged beyond the first 175 cards, but local filters and sorts cover only cards loaded so far. The daily set remains limited to seven cards and V1 is unchanged. The paginated hook reads Scryfall's `has_more` and `next_page` metadata directly, and uses a query-key prefix that `PersistenceProvider` does not persist. Implemented.
- Source: "[Supabase] Auth and favorites plan"

## D-011: Favorite hooks and the heart toggle

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Add `useFavoriteIds` (a query for the user's `scryfall_id` set) and `useToggleFavorite` (a mutation that inserts or deletes, then invalidates). Optimistic updates come later. The heart on `CardTile` replaces the under-construction notice. For anonymous users it shows the sign-in invitation.
- Why: One id set lets every tile show its heart without a request per card.
- Alternatives considered: Checking each visible card with `.in(...)` (more requests). Starting optimistic (more concepts at once).
- Consequences: The favorite-ID query pages through results in bounded batches to avoid API row caps. Favorites are never persisted to `localStorage`; they are loaded for the current authenticated user and refreshed after successful toggles. Anonymous users receive a sign-in invitation that returns to the current page. Implemented.
- Source: "[Supabase] Auth and favorites plan"

## D-012: Favorites page on the shared card source

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Implement `CardSource` for favorites. Each page reads up to 75 rows ordered by `created_at desc, scryfall_id desc`, continuing from the last row with a composite cursor. It resolves them through Scryfall's `POST /cards/collection`, re-orders them by the Supabase order, and skips ids Scryfall no longer returns. Page size is a single constant.
- Why: Scryfall accepts at most 75 identifiers per request. Cursor paging stays correct when favorites are added or removed between pages.
- Alternatives considered: Offset paging (rows can shift). Relying on Scryfall's response order (not guaranteed).
- Consequences: The favorites hook issues one Scryfall collection request for each loaded page and skips missing cards without changing Supabase pagination. The composite cursor avoids skipping favorites with tied timestamps. "No sort selected" means latest added. Collections and decks can implement the same `CardSource` later. Implemented.
- Source: "[Supabase] Auth and favorites plan"

## D-013: Email delivery for magic links

- Status: Superseded by D-017 (email and password sign-in)
- Date: 2026-10-27
- Decision: Use Supabase's built-in sender during solo development, and choose a free SMTP provider before inviting others.
- Why: The built-in sender is for testing and heavily rate-limited, but enough for one developer.
- Alternatives considered: Brevo (free daily quota, can verify a single sender address), Resend (free monthly quota, needs a domain you control), Mailtrap (test inbox only, no real delivery). Verify current free limits.
- Consequences: Passwordless magic-link sign-in was not reliable and is no longer the sign-in flow. The replacement is recorded in D-017. Supabase may still send email confirmation for signup, depending on Auth settings.
- Source: "[Supabase] Auth and favorites plan"

## D-014: Schema tracked as migration files and applied with the Supabase CLI

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Keep every schema change as a timestamped SQL file in `supabase/migrations/`, created with `supabase migration new` and applied with `supabase db push` (dry run first). The CLI is pinned as a dev dependency and invoked through `npx`. Local Docker is optional for testing; the dashboard is for reading and experiments, not for schema changes.
- Why: Files in git give a reviewable history and one source of truth. `db push` also records each migration in the project's migration history, so later automation knows what is already applied. Pasting into the SQL editor would leave that history empty.
- Alternatives considered: SQL editor plus committed files (simple, but files and database drift, and later automation would try to re-run them). Hand-written GitHub Actions running `db push` (needs the access token and database password stored as GitHub secrets). A local Docker stack (best for testing, heavy for now).
- Consequences: The Supabase CLI is pinned as a dev dependency, and `supabase/MIGRATIONS.md` documents setup, local pgTAP testing, dry-run, apply, and history verification. `supabase login` and `supabase link` are one-time local setup; local database testing requires Docker, but remote migration application does not. Rollbacks are new forward migrations. Each migration still needs approval per AGENTS.md. If the schema is changed in the dashboard, `supabase db pull` captures it as a file. Implemented; no remote schema changes were made as part of this workflow setup.
- Source: "[Supabase] Migrations and GitHub"

## D-016: Generated TypeScript types for the database

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Generate `src/types/database.ts` from the linked Supabase project's `public` schema with `supabase gen types typescript --linked --schema public` and pass `Database` to `createClient<Database>()` in D-007.
- Why: `npm run typecheck` then catches wrong table or column names at compile time.
- Alternatives considered: Hand-written row types (drift from the schema). No types (no checks).
- Consequences: `src/types/database.ts` is generated and committed, and must be regenerated after schema migrations. The pinned CLI workflow is documented in `supabase/MIGRATIONS.md`. TypeScript catches Supabase table and column mismatches in typed files; JS/JSX files stay unchecked, as in AGENTS.md. Implemented.
- Source: "[Supabase] Migrations and GitHub"

## D-017: Email and password authentication replaces magic-link sign-in

- Status: Superseded by D-067 (GitHub and Discord sign-in; email/password form removed on 2026-11-22, branch `claude/account-management-selection-85da20`)
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Use Supabase's native email/password signup and sign-in on `/v2/login`; keep `/v2/auth/callback` for signup email confirmation and return users only to validated `/v2/` paths.
- Why: Passwordless magic-link sign-in was not working reliably during testing. The password flow supports regular sign-in without requiring a magic link each time.
- Alternatives considered: Continue troubleshooting passwordless magic links (D-013, not working); literal username/password authentication (requires a custom username identity mapping because Supabase's native password identifier is email or phone).
- Consequences: Signup confirmation emails may still be sent when email confirmation is enabled in Supabase Auth. SMTP delivery configuration is not required for normal password sign-in. Existing D-008 routes implement this flow; remote Auth settings are managed separately.
- Source: "[Supabase] Auth and favorites plan"

## D-018: Cross-device favorites refresh and printing availability

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Keep favorites synchronized across signed-in devices using Supabase Realtime notifications to refresh the authenticated user's favorites. In the card browser, also surface the user's favorited printing when it is absent from the current Scryfall name-search results. Deduplicate by Scryfall printing ID and apply the existing local filters and sorting to the combined results. Leave the daily seven-card set and unrelated searches unchanged.
- Why: The current favorite-ID query only refreshes after local mutations or when it becomes stale; it does not notify another open device. Search results are also returned independently by Scryfall and may not include the exact printing saved as a favorite.
- Alternatives considered: Rely on periodic or focus-triggered refetching (not immediate on an already-open device). Refresh only the favorite heart state (does not make the missing printing available in the browser).
- Consequences: A reusable user-owned-table Realtime invalidation hook, bounded Scryfall hydration, and merging of matching missing favorite printings are implemented. Notifications invalidate/refetch under RLS and do not trust event payloads; local favorite mutation echoes are ignored. The D-031 migration is applied; a read-only linked-project query on 2026-11-02 confirmed the three user-owned tables are in `supabase_realtime`. Cross-device behavior has not been separately exercised. Search pagination, printing-ID deduplication and local filtering are preserved.
- Source: "[Supabase Realtime: Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)"; "[Supabase Realtime: Subscribing to Database Changes](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)"

## D-019: Select between Scryfall and personal collection search

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-27
- Decision: Add a search-scope toggle with two modes: "Scryfall" searches the public Scryfall catalog, and "Personal collection" searches only the signed-in user's owned card sources. Initially, the personal scope includes Favorites; when the collection feature is implemented, include Collection there as well. Keep Scryfall as the default scope.
- Why: Searching a user's own cards is a different task from searching the full Scryfall catalog, and should not require them to remember which page contains each card.
- Alternatives considered: Keep independent search experiences on separate pages (less discoverable). Search Scryfall and personal sources together by default (mixes owned and unowned results).
- Consequences: The navbar's URL-backed source toggle preserves the selected scope through searches. Personal results combine favorites and owned Binder copies, deduplicated by Scryfall printing ID and read through RLS-protected queries; disposed copies are omitted. No separate collection feature is implied.
- Source: User request, 2026-10-27

## D-020: Binder and decks roadmap

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Ship the binder completely (D-021 to D-032) before starting decks (D-033 to D-037). Each step below is its own decision, planned with a short plan before code and closed with its own check. A binder entry is one copy per row; "loose" is `binder_id = NULL`.
- Why: Multiple copies with per-copy metadata do not fit favorites' `(user_id, scryfall_id)` key. Finishing the binder first gives decks a stable, documented base.
- Alternatives considered: Interleaving binder and deck steps (deck rules would need tables that do not exist yet); a quantity column per card (cannot hold per-copy metadata); a real "Loose" binder row (special-case rename and delete rules).
- Consequences: Order is fixed: A (D-021 to D-024, no database), B (D-025 to D-032, binder), C (D-033 to D-037, decks). Deck implementation reuses or commonalizes suitable Binder components and retains the established UI styles rather than introducing a new visual system. Every migration needs explicit approval and a dry run, because one Supabase project serves development and production (D-014, D-015).
- Source: "[Binder & Decks] Planning"

## D-021: Logout SVG icon

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Create `LogoutIcon.tsx` in `src/assets/icons/navigation/` using the nav icon pattern (24-unit viewBox, `nav-icon` class, `nc-trace`/`nc-core` layers, `1em` size), and use it in `NavBarDesktop.tsx` and `NavBarMobile.tsx` in place of the `↪` text glyph.
- Why: The glyph does not follow the theme or hover/active behavior of the other icons.
- Alternatives considered: Keep the glyph and style it with CSS (still not a real icon, inconsistent shapes); an icon library (new dependency, not needed).
- Consequences: Existing `aria-label="Log out"` and the `isSigningOut` state stay unchanged. Both navbars use the new icon with the same hover behavior as the other icons.
- Source: "[Binder & Decks] Planning"

## D-022: Card action order and flip icon style

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: In `CardTile.tsx`, order the actions favorite, binder, deck, then flip last. Redraw `IconTurnAround.tsx` in the nav icon style (24-unit viewBox, `1em`, two-layer trace/core).
- Why: The flip button was rendered first, and its 48-unit viewBox, stroke 4 and fixed 32px size did not match the nav icons.
- Alternatives considered: Restyle the other icons to match the flip (would change the nav set); reorder only (leaves the visual mismatch).
- Consequences: The `collection` action id became `binder` in D-023. The hover-flip behavior on desktop and tap-flip on mobile are preserved.
- Source: "[Binder & Decks] Planning"

## D-023: Replace Collection with Binder

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Rename the nav item label to "Binder", rename `CollectionIcon.tsx` to `BinderIcon.tsx`, change the route from `/v2/collection` to `/v2/binder`, and redirect the old path. Rename the `CardAction` value `collection` to `binder`.
- Why: The feature is a binder; "collection" implies a different, undefined thing.
- Alternatives considered: Keep the route and change only the label (path and label drift apart); no redirect (breaks existing links).
- Consequences: The Binder route stays behind `RequireAuth`, and the old `/v2/collection` URL redirects to it. The card-action value is `binder`; personal-collection search scope remains distinct. This decision also establishes the shared implementation context for D-023 onward: reuse or commonalize suitable Binder components when implementing decks, and keep the existing application styles instead of creating a new UI style. Check: `npm run typecheck` and `npm run build` pass; `/v2/binder` is protected and `/v2/collection` redirects to it.
- Source: "[Binder & Decks] Planning"

## D-024: Card details: P/T, color pills, rarity pill

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: In the card-content panel, place mana cost beside power/toughness (and loyalty/defense when present), then color circles and a rarity pill on the next row, between type line and oracle text. This applies per face. Extend `CardBrowserCard` and `isCardBrowserCard` in `types.ts` for the fields needed.
- Why: The overlay currently shows none of these. Color circles give a quick visual cue, with accessible labels preserving their meaning; the rarity remains a text pill.
- Alternatives considered: Mana symbol images only (color-only, harder to read); showing P/T only below the rules text (requested next to mana cost).
- Consequences: Renderer metadata is opt-in for the details overlay, leaving other renderer surfaces unchanged. Color circles use the Magic colors and have accessible labels; stat and rarity pills share a height. Check: `npm run typecheck`, `npm run build`, and targeted lint pass; browser verification covers a single-face creature, a double-faced card, a colorless card, and a multicolor card.
- Source: "[Binder & Decks] Planning"

## D-025: Binder groundwork: hydration, DB types, updated_at

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Extract the bounded Scryfall collection hydration from `useFavoriteCards` into a shared helper (D-018). Generate `src/types/database.ts` and pass `Database` to `createClient` (D-016). Add one shared SQL function `set_updated_at()` in a migration.
- Why: Binder pages need the same hydration as favorites. Typed tables catch column mistakes early. One trigger function serves every new table.
- Alternatives considered: Copy the hydration into binder code (duplication); skip generated types (untyped rows); the `moddatetime` extension (extra moving part).
- Consequences: The shared fetcher keeps the 75-card request bound, cancellation, validation, and error behavior; favorites ordering, missing-card handling, and keyset pagination are unchanged. `Database` types and `createClient<Database>` were already generated and verified against the linked schema. The migration is present in linked migration history.
- Source: "[Binder & Decks] Planning"

## D-026: Binder schema migration

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: One migration creates `binders (id, user_id, name, created_at, updated_at)` and `binder_cards` (one row per copy: `id`, `user_id`, nullable `binder_id` with `ON DELETE SET NULL`, `scryfall_id`, `rarity`, `status`, `acquisition_type`, `acquisition_format`, `condition`, `finish`, `language`, `purchase_price`, `acquired_at`, `location`, `notes`, `disposed_at`, `disposal_price`, timestamps). Use `text` plus `check` constraints. Binder names are unique per user, case-insensitive. RLS on both tables, update granted only on editable columns, and policies verify that `binder_id` belongs to the user. Add RLS tests.
- Why: Per-copy rows hold per-copy metadata. `SET NULL` implements "deleting a binder moves cards to loose". `rarity` on each copy allows covers without Scryfall calls.
- Alternatives considered: Enums (harder to change); quantity column (no per-copy metadata); composite foreign key for ownership (more complex than a policy check).
- Consequences: `binder_cards.user_id` explicitly owns loose copies; cards attached to a binder must reference a binder owned by the same user. Grants exclude ownership and card-identity updates; timestamp triggers use the shared D-025 function. A paired manual rollback is in `supabase/rollback/`. The pgTAP tests cover grants, RLS isolation, ownership, and deleting a binder to move its cards to loose. The migration is present in linked migration history.
- Source: "[Binder & Decks] Planning"

## D-027: Binder copies query and icon state

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Add `useBinderCopies`, one paged-loop query for all of the user's copies (as in `useFavoriteIds`), and derive `Map<scryfallId, copies[]>` with `useMemo`. `CardTile` shows the binder icon active with a copy count, and the favorite icon stays independent so both can be active.
- Why: One query serves icon state, hover content and binder views, with no per-card queries.
- Alternatives considered: A counts-only query plus lazy per-card loading (extra queries on hover); a database view (not needed yet).
- Consequences: Query key `["binderCopies", userId]`; data loads in bounded PostgREST pages and is indexed in a memoized `Map`. The count includes owned copies only; history remains available in the popover. Signed-out users are invited to sign in. Typecheck/build pass and responsive UI was inspected.
- Source: "[Binder & Decks] Planning"

## D-028: Add-copy overlay and mutations

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Clicking the binder icon opens and pins the copies popover; choosing **Add another copy** opens the add-copy dialog (defaults prefilled, all metadata optional, one-tap save). Mutations return the written row (`.insert().select().single()`) and patch the cache with `setQueryData` instead of refetching.
- Why: Multiple copies are allowed, and avoiding a refetch after each change follows the "minimize queries" goal.
- Alternatives considered: Invalidate and refetch as favorites does (extra query per change); optimistic updates (more complexity, can come later).
- Consequences: The accessible controlled form uses typed fields, defaults new copies to owned/loose, and stores rarity from the selected Scryfall card. The dialog matches the card-details overlay styling and keeps Save/Cancel reachable while the form scrolls on short screens. Insert/update return rows and patch the cache; a local Realtime echo does not trigger a redundant refetch. Database writes were not exercised in browser verification to avoid changing the signed-in user's live data.
- Source: "[Binder & Decks] Planning"

## D-029: Copy popover: view, edit, dispose, delete

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Hovering or keyboard-focusing the binder icon opens a transient popover; clicking or tapping it pins the popover open until it is closed, Escape is pressed, or the user clicks outside. The popover lists the card's copies with their metadata. Modify/save/cancel switch a copy into edit mode. Per copy: **Delete** removes the row after a confirm; **Mark sold/lost/given away** changes `status` and sets `disposed_at`, keeping the data. A History toggle shows disposed copies, and **Restore** returns one to owned.
- Why: Deleting loses data; disposing keeps history that feeds the future sales and balance goals.
- Alternatives considered: Hover-only metadata (not reachable on touch or keyboard); delete-only (loses history).
- Consequences: Default Binder views and counts include only owned copies; History shows disposed copies. The card-content-style popover bounds its height to the viewport and scrolls the copy list. Status actions set `disposed_at`, restore clears disposal metadata, and permanent deletion requires confirmation. Edit failures leave the copy in edit mode and show an error notice. Browser inspection confirmed the popover and form; database writes were not exercised against live user data.
- Source: "[Binder & Decks] Planning"

## D-030: Binder page: all-cards view and binder list

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: `/v2/binder` offers two views through NUQS (`?view=all|binders`, `?binder=<id>`). The all-cards view reuses `CardFilters` and the shared hydration. The binder list shows each binder with a cover chosen by rarity rank, then the Legendary supertype, then oldest added. A virtual "Loose" binder is always present and cannot be renamed or deleted. Users can create, rename and delete binders (with a confirm that states how many cards move to loose) and move copies, singly or in bulk.
- Why: Covers computed from loaded copies avoid fetching every card. Loose as `NULL` keeps rules simple.
- Alternatives considered: A stored cover id (needs manual upkeep); one table of all cards only (no binders).
- Consequences: `/v2/binder` has URL-backed all-cards/binder-list views, local filters, bulk moves, binder CRUD, and a virtual Loose binder. Card entries and folder covers reuse the card-browser `CardTile`; covers are hydrated in sequential Scryfall collection batches and ranked by rarity, Legendary supertype, then oldest copy. Typecheck/build pass; deleting binders was not performed against live user data.
- Source: "[Binder & Decks] Planning"

## D-031: Realtime refresh and personal search scope

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Implement the reusable Realtime invalidation hook from D-018 and apply it to favorites and binder tables, with a migration adding them to the `supabase_realtime` publication. Update D-019's personal scope to include binder copies, deduplicated by Scryfall printing ID.
- Why: Another open device should see binder changes, and personal search should cover what the user owns.
- Alternatives considered: Refetch on window focus only (not immediate).
- Consequences: The reusable Realtime hook invalidates the appropriate user-scoped query keys for favorites, binders and binder copies; local cache-patched mutation echoes are ignored. The migration and paired manual rollback are present, with a pgTAP publication test. Linked migration history and a read-only publication query on 2026-11-02 confirm the migration is applied and all three tables are members of `supabase_realtime`. Cross-device UI behavior has not been separately verified; D-018/D-019 code is implemented.
- Source: "[Binder & Decks] Planning"

## D-032: Binder release checkpoint

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Stop and verify before decks: run `typecheck` and `build`, test by hand on desktop and mobile, and update `AGENTS.md` (binder becomes a feature, decks remain a goal) and `DECISIONS.md` statuses.
- Why: Decks build on the binder, so it must be stable and documented first.
- Alternatives considered: Document everything at the end (context drifts and errors compound).
- Consequences: Typecheck and production build pass; desktop (1440px) and mobile (390px) browser checks covered Binder views, personal search, shared card tiles, the pinned copy popover and scrollable add-copy dialog without writing to the signed-in user's live data. Targeted lint passes; full lint has 18 unrelated pre-existing errors (checked 2026-11-02). Linked migration history and publication membership are verified; cross-device UI behavior has not been separately tested. The local pgTAP suite was not run because a local database was unavailable at the last attempt. Deck work remains out of scope.
- Source: "[Binder & Decks] Planning"

## D-033: Deck schema migration

- Status: Implemented (migration applied; local pgTAP verification pending)
- Release: v2026.11.0
- Date: 2026-11-02
- Decision: One migration creates `decks (id, user_id, name, format, notes, timestamps)` and `deck_cards (id, user_id, deck_id ON DELETE CASCADE, kind binder|proxy|virtual, binder_card_id nullable, scryfall_id, timestamps)`. A partial unique index on `binder_card_id` allows one binder copy in one deck only. A check ties `kind = 'binder'` to a non-null `binder_card_id`. RLS policies verify ownership of `deck_id` and `binder_card_id`.
- Why: The database, not the UI, guarantees the one-deck rule.
- Alternatives considered: Separate tables per kind (more queries); a `quantity` column (cannot link copies).
- Consequences: The migration, paired manual rollback, and pgTAP tests are authored; linked migration history confirms `20261102174623` is applied. The schema uses owner-scoped RLS, least-privilege grants, timestamp triggers, and indexes for deck/card lookup, foreign-key deletion, and unique binder-copy assignment. `src/types/database.ts` was regenerated from the linked public schema. Typecheck and linked schema lint pass. The linked advisors reported no deck-specific security warnings; unused-index notices are expected before deck queries are in use. Local pgTAP remains unverified because no database was listening on port 54322. Acceptance check (pending local pgTAP): verify cross-user access denial, binder/proxy/virtual constraints, and that one binder copy cannot be assigned to two decks.
- Source: "[Binder & Decks] Planning"

## D-034: Delete or dispose a copy that is in a deck

- Status: Implemented (migration applied; local pgTAP verification pending)
- Release: v2026.11.0
- Date: 2026-11-04
- Decision: Add a Postgres function called through Supabase RPC that deletes or disposes a binder copy and, in the same transaction, converts its `deck_cards` row to `virtual`. The binder confirm dialog from D-029 then mentions the deck.
- Why: Two steps must succeed or fail together; the client cannot guarantee that.
- Alternatives considered: Two client calls (can leave a broken deck row); `ON DELETE CASCADE` (a card silently vanishes from the deck).
- Consequences: Added an authenticated-only `SECURITY INVOKER` RPC that verifies ownership, performs the deck conversion and Binder status/delete operation atomically, and accepts only editable copy metadata. The Binder confirmation explains that a deck entry remains as virtual; both direct disposal controls and the edit form's status transition use the RPC. The paired rollback and pgTAP coverage include deletion, disposal, privilege boundaries, and a forced failure to verify rollback. The migration is applied, as confirmed by the user; generated database types include its nullable disposal status. Typecheck/build pass; local pgTAP verification remains pending until a local database is available.
- Source: "[Binder & Decks] Planning"

## D-035: Deck flows

- Status: Implemented (typecheck/build pass; authenticated positive control verified 2026-11-04)
- Release: v2026.11.0
- Date: 2026-10-28
- Decision: Enable the deck icon: add a binder copy (picker shows only copies not in a deck), add a proxy or a virtual card, switch a card between binder/proxy/virtual, move a copy between decks as an explicit action, and assign an owned copy to a virtual card. Binder copies show an "In deck: X" badge. Reuse or commonalize the Binder copy picker, form, popover and card actions where suitable instead of creating parallel components; retain the existing application styles.
- Why: Decks should behave like the binder, as requested.
- Alternatives considered: A separate deck-only interface (duplicate logic).
- Consequences: `useDeckManagement` loads user-scoped decks and entries, and patches the TanStack Query cache after create/add/update mutations. The shared `CardTile` deck action is available in Browser, Favorites, Binder and card-printing details; its popover creates decks, adds Binder/proxy/virtual entries, and changes an entry's kind, Binder copy or destination deck. Assigned Binder copies are excluded from other copy pickers, while the Binder copy popover displays the assigned deck name. D-034 invalidates deck entries when Binder copies are disposed or deleted. No schema change was needed. In the authenticated positive control on 2026-11-04, the Niv-Mizzet Reborn Binder copy was added to the existing `test` deck; it persisted after reload and the deck icon showed one entry. Typecheck and build pass; full lint still reports 18 pre-existing errors.
- Source: "[Binder & Decks] Planning"

## D-036: Deck pages and proxy/virtual visuals

- Status: Implemented (authenticated desktop/mobile checks and typecheck/build pass; light/dark contrast not separately checked)
- Release: v2026.11.0
- Date: 2026-11-04
- Decision: Add a decks page mirroring the binder page (all view and deck list, covers by the same rule, NUQS state, `CardFilters` reuse). Reuse/commonalize Binder page and `CardTile` components where their behavior matches, and preserve the existing application styles. Proxies use a thin dashed accent outline and a matching subtle pill; virtual cards use a distinct muted style. Both must also be identifiable without relying on color alone.
- Why: Same logic and visuals keep the app consistent.
- Alternatives considered: Badges only (not what was requested).
- Consequences: `/v2/decks` now provides URL-backed All cards and Decks views, selected-deck filtering, shared Scryfall hydration, `CardFilters`/`CardTile` reuse, rarity/type/date-ranked covers, and rounded card-count pills beside deck names. The All cards view preserves every deck entry and shows a pill below each card; Binder entries name their folder or Loose. Proxy entries use a thin dashed outline and subtly tinted pill; virtual entries use muted styling. Decks can be created, renamed and deleted; deletion removes deck entries through the existing `ON DELETE CASCADE` while leaving linked Binder copies intact. No schema change was needed. Authenticated desktop and 390px mobile checks on 2026-11-04 covered All cards, deck list, selected deck, entry pills and the deck popover without horizontal overflow. Light/dark visual contrast was not separately checked.
- Source: "[Binder & Decks] Planning"

## D-037: Deck release checkpoint

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-11-04
- Decision: Verify and document: run `typecheck` and `build`, test by hand on desktop and mobile, and update `AGENTS.md` (decks become a feature) and `DECISIONS.md` statuses.
- Why: Same reason as D-032.
- Alternatives considered: Skip the checkpoint (documentation drifts from the source).
- Consequences: Closes the roadmap in D-020. Decks is now documented as an implemented feature; full deck-construction tools remain planned. `CardTile`, `CardFilters`, Binder copy controls and the established styles are reused. `npm run typecheck` and `npm run build` pass; build retains the >500 kB chunk advisory. `npm run lint` remains at 18 pre-existing errors and 0 warnings. Authenticated desktop checks at 1440px and mobile checks at 390px covered All cards, deck list, selected-deck filtering, entry pills and the deck action popover with no horizontal overflow. The Niv-Mizzet Reborn Binder-copy-to-`test` positive control persisted after reload and updated the deck icon count. The current `/v2/decks` feature is documented in `AGENTS.md`; local pgTAP verification remains pending as recorded in D-033/D-034.
- Source: "[Binder & Decks] Planning"

## D-041: Exclusive storage location for physical Binder copies

- Status: Implemented (migration applied; local pgTAP verification pending)
- Release: v2026.11.0
- Date: 2026-11-07
- Decision: An owned physical copy has exactly one storage location: one Binder folder, one deck, or Loose. The add-copy flow may assign the copy directly to an existing deck. Moving an assigned copy to a Binder folder preserves the deck entry as virtual; deleting its deck releases the physical copy to Loose. RPC argument types must retain nullability where a null Binder/deck ID represents the other storage destination. This supersedes the earlier deck-deletion behavior recorded in D-036.
- Why: A physical copy cannot simultaneously be stored in a Binder folder and assigned to a deck. Making storage transitions atomic keeps the database and UI consistent.
- Alternatives considered: Keeping duplicate ownership/location fields and reconciling them in the client (permits contradictory states); adding a copy to Loose or a Binder first and requiring a second assignment step (unnecessary user work).
- Consequences: Migration `20261107084804_exclusive_deck_copy_storage` and its manual rollback implement the invariant and atomic RPCs. The user confirmed the migration was applied. Authenticated browser verification added a copy directly to a deck and moved it to a Binder folder; the deck entry remained virtual. Typecheck/build pass; local pgTAP verification remains pending.
- Source: "Exclusive deck-copy storage workflow"

## D-042: Default Binder and Decks pages to their lists

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-11-07
- Decision: When the `view` URL parameter is absent or invalid, `/v2/binder` opens the binder list and `/v2/decks` opens the deck list. A valid explicit view remains URL-backed; selecting a specific binder or deck continues to open its cards.
- Why: The primary management entry point for these pages is choosing a binder or deck, rather than starting in the aggregate card list.
- Alternatives considered: Keeping All cards as the default (requires an extra navigation step to reach the lists).
- Consequences: The defaults are `binders` and `decks` in the respective `nuqs` parsers. `npm run typecheck` and `npm run build` pass.
- Source: "Binder and Decks list-first defaults"

## D-043: Calendar versioning (CalVer) for releases

- Status: Implemented
- Release: v2026.11.0
- Date: 2026-11-07
- Decision: Releases are versioned `YYYY.M.MICRO` (unpadded), with `package.json` as the single source of truth and annotated `vYYYY.M.MICRO` tags created by `npm version`. UI layout prefixes such as `/v2` are layout names, not app versions.
- Why: The app is an end-user web app with no dependents, so SemVer's compatibility signal has no reader and costs a judgment call at every release. Changes are incremental and deployed continuously. CalVer needs no judgment and matches the dates already used in `DECISIONS.md` and Supabase migration filenames.
- Alternatives considered: SemVer `0.y.z` (kept only if the app becomes a published package, exposes an API, or a "1.0" milestone is wanted). Plain integers (not valid in `package.json` without faking `N.0.0`, and no time information). A SemVer/CalVer hybrid (more rules than a solo project needs).
- Consequences: Breaking contract changes (URLs and query params, Supabase schema and RLS, persisted browser data) are listed under `### Breaking` in `CHANGELOG.md` and recorded in `DECISIONS.md`. The "1.0" goal becomes named roadmap milestones. Same-month releases use `npm version patch`; the first release of a month uses an explicit `npm version YYYY.M.0`. Removing a layout prefix without a redirect counts as a breaking change. The changelog and annotated release tag were created for the first release.
- Source: "[Versioning] SemVer vs CalVer"

## D-044: Search page shell, toggles and naming rule

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: On `/v2/search`, `CardBrowserPage` (mode `search`) renders a new `SearchControls` (`src/features/search/`) in place of the header hint. It holds two toggles: source (`scryfall` | `collection`, default `scryfall`, param `source` unchanged) and search type (`simple` | `advanced`, default `simple`, param `s_mode`). The existing `SearchSourceToggle` is moved there, not rewritten.
- Why: All searching lives in one page; `q`/`source` links keep working; the `s_` prefix and the "Search" vs "Filter & sort" titles stop search inputs and local filters from being confused.
- Alternatives considered: A separate advanced route (more routes); renaming filter params (breaks existing links, a public contract change).
- Consequences: Supersedes the navbar-toggle part of D-019. `/v2/search/advanced` (placeholder `AdvancedSearch` in `App.tsx`) becomes a redirect to `/v2/search?s_mode=advanced`. The `search/random` route and mulligan mode are untouched. Touches 3+ files: show a plan first.
- Source: "[Search] Search refactor"

## D-045: Navbar cleanup

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: After D-044, remove the search field and source toggle from `NavBarDesktop.tsx` and `NavBarMobile.tsx`. The existing "Search" item in `navItems.ts` points to `search` instead of `search/advanced`. `NavThemeToggle` moves between Decks and Logout. Signed-out users still get the login prompt from protected pages, as today.
- Why: Done after D-044 so search is never unreachable; home stays the landing page.
- Alternatives considered: Doing it first (a gap with no search); adding a Login item (deferred to later user/preferences work).
- Consequences: In `NavBar.tsx` and `types.ts`, drop `searchSource`, `onSearchSource*`, `onSearch` and the mobile `searchFocused` state. Delete only after your approval (done: on 2026-11-21 none of the files or CSS rules listed here exist on `dev`): `NavSearchField.tsx`, `src/assets/icons/navigation/QuickSearchIcon.tsx` (used only by NavSearchField), the `SearchSourceToggle` files in `navigation/` once moved by D-044, the `.nav-search*`, `.nav-source-toggle` and `.nav-bar--search-focused` rules in `navbar-shared.css`, `navbar-desktop.css` and `navbar-mobile.css`, the `AdvancedSearch` function in `App.tsx` and its import in `router.tsx`. Update the `.nav-search` comment in `NavThemeToggle.css`. Check with `grep` before each deletion.
- Source: "[Search] Search refactor"

## D-046: Collection scope and name search

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: With `source=collection`, results are the union of favorites (`favoriteIdList`), owned binder copies (`status === "owned"`) and deck entries of any kind (owned/proxy/virtual from `useDeckManagement`), built in `personalCardIds` in `useCardBrowserResults.ts` and hydrated by the existing `useScryfallCardsForIds("personal", …)`. Simple search applies the same case-insensitive name `includes` on `q` that is already used for favorites in Scryfall mode.
- Why: Collection name search is not implemented today: the personal branch of `displayCards` returns every personal card and ignores `q`.
- Alternatives considered: A separate collection hook (duplicates hydration and caching).
- Consequences: `CardTile` already shows Favorites, Binder and Decks icons; check `CardTile.tsx` for proxy/virtual and only add what is missing. The `personal` cache key contains the ID list, so any change in the collection rehydrates all cards; watch performance on large collections.
- Source: "[Search] Search refactor"

## D-047: Filter and sort by place and kind

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: Extend `useCardsTable(cards, cardPlaces?)` with an optional `Map<scryfallId, {favorite, binders[], decks[{id, kind}]}>` built from the D-046 sources. New `FilterCategory` values `place` (binder or deck, multi-select) and `kind` (owned/proxy/virtual/favorite, multi-select) are added to `columns.ts`, `filterParams.ts` (`place`, `kind`) and `filterCategories.ts`. They show only when `cardPlaces` is passed. A new sort key `place` is added to `SORT_KEYS`.
- Why: Reuses the TanStack Table and nuqs filter pipeline, so no separate filtering code exists for collection results.
- Alternatives considered: Filtering before the table (duplicates filter logic); a new filter panel (inconsistent UI).
- Consequences: Passed only by the Search page (collection source) for now. Binder, Decks and Favorites pages already have their own location selectors and are unchanged. A card in several places matches any of them. Sorting by `place` uses the alphabetically first place name (assumption).
- Source: "[Search] Search refactor"

## D-048: Card-name catalog prefetch (stale at 04:00)

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: Prefetch `https://api.scryfall.com/catalog/card-names` once with `usePreFetchUrl` (data purpose `cardNames`), reading it with `useFetchUrl`. Stale time = until the next 04:00 local time, computed from `query.state.dataUpdatedAt` by a small helper. `staleTimeInSeconds` in both hooks accepts `number | ((query) => number)`.
- Why: Avoids repeated Scryfall requests; the catalog has no fixed refresh cycle, so a fixed daily boundary is simplest. `createApiClient` cannot be used because it rejects a `data` array of strings. Measured size: 703,493 bytes (about 687 KB), small enough to keep the app's default persistence.
- Alternatives considered: Scryfall `/cards/autocomplete` (one request per search, more calls); a plain 24 h stale time (refreshes at arbitrary hours); excluding the catalog from persistence (not needed at this size).
- Consequences: No change to `shouldDehydrateQuery`: queries keyed `fetchedUrl` are already persisted, in the single `REACT_QUERY_OFFLINE_CACHE` localStorage entry. The default `maxAge` (24 h, not set in `PersistenceProvider.tsx`) and `gcTime` (24 h in `queryProvider.ts`) already fit; a restored catalog older than 04:00 is stale and refetched. Quota check after implementing: that same entry also holds symbols, sets and every `cards/search` page (full Scryfall cards), so run `localStorage.getItem("REACT_QUERY_OFFLINE_CACHE").length` in the console after several searches. If it exceeds about 2 million characters (a safety margin, since the limit is typically about 5 MB), exclude `cardNames` in `shouldDehydrateQuery` and note it in the CHANGELOG as a persisted-data change. Also run `typecheck` to confirm the installed `@tanstack/react-query` (^5.104) accepts a function `staleTime`; the 04:00 boundary assumes local time. Outcome (checked in code on 2026-11-21): the quota check exceeded the threshold, so `PersistenceProvider.tsx` excludes `cardNames` from `shouldDehydrateQuery`; the catalog is prefetched per session but no longer persisted, recorded under `Unreleased` in `CHANGELOG.md`.
- Source: "[Search] Search refactor"

## D-049: Name autocomplete (native datalist)

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: One reusable `NameAutocomplete` (`src/features/search/`) built on a native `<datalist>`, fed with a name list and showing at most 20 matches once the input has 4 or more characters. Sources: Scryfall card names (D-048, Scryfall source), collection card names (D-046, collection source), set names (`scryfallSets`, already prefetched).
- Why: Simplest approach, no dependency; limiting the options keeps the browser fast with tens of thousands of names.
- Alternatives considered: A custom dropdown or library (more code or a new dependency).
- Consequences: Styling is limited by the browser. Matching is case-insensitive on the typed text; add a `<label>` for accessibility. The same component is used by simple search, advanced name and set fields.
- Source: "[Search] Search refactor"

## D-050: Advanced filter model and Scryfall query builder

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: One typed `AdvancedSearchFilters` object with nuqs parsers (all `s_`-prefixed): `s_name`, `s_text`, `s_type`, `s_flavor`, `s_colors` + `s_colors_op`, `s_identity` + `s_identity_op` (operators `exactly` | `includes` | `atmost`), `s_mana` (symbol sequence), `s_formats` (format + `legal` | `restricted` | `banned`), `s_rarity` (multi), `s_price_min`/`s_price_max` (EUR). A `toScryfallQuery(filters)` function builds the `q` string, passed to the existing `useScryfallCardPages`.
- Why: One model feeds the form, the URL and the collection matcher (D-052); the prefix avoids collisions with `colors`, `rarity` and `type`.
- Alternatives considered: Building the string inside the form (not reusable); a free-text syntax box (less friendly).
- Consequences: Check each Scryfall operator in their syntax docs before coding. When a price is set, add `unique=prints` (prices are per printing). Submit on button press, not per keystroke, to limit requests.
- Source: "[Search] Search refactor"

## D-051: Advanced search form

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: `AdvancedSearchForm` (`src/features/search/`), shown when `s_mode=advanced`, for both sources. Name and set fields reuse D-049. Text-on-card and mana cost use symbol dropdowns from the prefetched `cardSymbols` (symbol + meaning). Mana cost is a symbol builder that appends symbols (e.g. `{2}{U}{U}`) with a clear button. Colors and identity are multi-selects with an operator select.
- Why: Reuses cached data and existing components.
- Alternatives considered: A single-symbol mana select (cannot express a full cost).
- Consequences: Local filters (`CardFilters`, "Filter & sort") remain on the results below and refine only the loaded results.
- Source: "[Search] Search refactor"

## D-052: Advanced search over the collection

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-07
- Decision: With `source=collection`, `matchesAdvancedFilters(card, filters)` in `src/features/search/` applies the D-050 filters to the hydrated cards from D-046, mirroring each field of `toScryfallQuery`.
- Why: The hydrated cards are already full Scryfall objects, so no schema change or migration is needed.
- Alternatives considered: Querying Scryfall with a list of IDs (query length limits); copying card data into Supabase (migration, duplication).
- Consequences: Two implementations of the same semantics must be kept in sync (add tests for both). Extend `CardBrowserCard` and `isCardBrowserCard` in `card-browser/types.ts` with `color_identity` and `flavor_text`. Use face-level fallbacks for `colors`, `type_line`, `oracle_text` and `flavor_text` as `columns.ts` already does.
- Source: "[Search] Search refactor"

## D-053: Audit and streamline the project CSS

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-21
- Decision: Refactor in 7 small phases, one commit or PR each, on `feature/css-review`. Component CSS stays beside its component (existing rule); only proven duplicates move to shared files. Every phase must leave the app looking exactly the same. After every phase run `npm run build`, `npm run lint` (6 errors already exist and are the baseline), `npm run typecheck` and `node --experimental-strip-types --test "tests/**/*.test.ts"` (2 binder palette tests already fail and are the baseline). Phases 1 and 2 are also checked by a token-resolution comparison: resolve every `var()` for both themes and compare each selector's final declarations with the baseline. That check cannot see cascade-order or specificity changes, so phases 3 to 6 additionally need the developer to check, in a browser, the 4 pages (Search, Favorites, Binder, Decks) plus the card overlay in both themes at 390 px and 1280 px.
  - **0. Baseline (no code change):** recorded in "Why" below (taken on `feature/css-review` @ `266cc9d`, with `wc -l $(find src style.css -name "*.css")` and the raw and gzip size of `dist/assets/*.css` after `npm run build`). These numbers are the acceptance reference. Screenshots are taken by the developer and are not stored in the repository.
  - **1. Tokens (done 2026-11-17):** `src/theme.css` moved to `src/styles/tokens.css` (`main.tsx`, the navigation CSS and README comments, `AGENTS.md` and the docs updated). The shared `:root` block now also holds shape (`--radius-sm|md|lg|card`; the 9 literal `999px` use the existing `--control-radius`), motion (`--duration-fast` 0.2 s and `--duration-slow` 0.5 s, the two values that are used more than once; the 0.4 s and 0.8 s first proposed are used twice and only in the splash, and mapping the 0.5 s uses to 0.4 s would change timing), a z-index scale for the 7 global layers with the same numbers (`--z-filters` 90, `--z-notice` 95, `--z-nav` 100, `--z-nav-notice` 101, `--z-popover` 105, `--z-overlay` 110, `--z-dialog` 120; local 0 to 2 and the splash's 10 and 9999 stay literal), and colors that do not change with the theme (`--gold-fixed`, `--gold-deep`, `--highlight`, `--text-error`, `--bone-white`, `--mana-w|u|b|r|g` and 14 `--rarity-*` colors, 23 of them used once, which is the price of keeping every hex value in the token file). Removed as unused: `--bg-color`, `--bg-overlay` and `--text-header` (the swatch check mark first used `--text-header`, but it is `#e8edea` in the light theme and `#e2ebd5` in the dark one, so it now uses the fixed `--bone-white`). `--font-display` is kept (the navigation README says it is deliberately unused). Color literals outside the token file: 36 to 7, all in `style.css` (the splash CSS, which loads before the tokens). The colors that are constant across themes use `color-mix` of `--gold-fixed`, `--highlight` or `--sublayer-bg`, never `--btn-gold`, which changes in the light theme. `--focus-ring` moves to Phase 2, where the global focus rule uses it.
  - **2. Base (done 2026-11-21, from `7507b83`; browser-checked by the developer, confirmed 2026-11-21):** the developer chose Option A for both open choices. Implemented as planned below; the only additions are short comments in `base.css`, `splash.css`, `CardTile.css` (why the proxy rule repeats the ring) and `BinderPage.css` (why the hover block stays), and an `AGENTS.md` line that says not to add per-component focus rings or reduced-motion transition overrides. Start Phase 3 next.
    - **Files:** (1) create `src/styles/base.css` with exactly four rules: `body { font-size: 19px }`, the same at `@media (max-width: 480px)` with 16px, one global `:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }`, and one `@media (prefers-reduced-motion: reduce)` rule on `*, *::before, *::after` setting `animation-duration: 0.01ms`, `animation-iteration-count: 1` and `transition-duration: 0.01ms`, all `!important`. (2) Add `--focus-ring: 2px solid var(--text-accent);` to the shared `:root` block of `tokens.css`. (3) `git mv style.css src/styles/splash.css`, add a header comment, and change the link in `index.html` to `/src/styles/splash.css`; it keeps its reset, `#root`, the splash rules and its own literal values. `#root` stays there and not in `base.css` as first written, because its `.visible` toggle is part of the splash handshake. (4) Delete the `body` rules from `App.css`: the background duplicates the one in `splash.css`, and the font size moves to `base.css`. (5) In `main.tsx` import `./styles/tokens.css` and `./styles/base.css` before `AppProviders`; today the tokens are imported after the app, so the built bundle puts them last, and `base.css` must come early so component CSS wins ties. (6) Docs: `tokens.css` header comment ("Only style.css"), `AGENTS.md` lines 103 and 200, `docs/file-conventions.md` line 35 (global styles list), and add `base.css` and `splash.css` rows to `docs/architecture/code-reference.md` next to the `tokens.css` row.
    - **Focus ring (Option A):** 16 component rules repeat `outline: 2px solid var(--text-accent)`. Delete the 9 that equal the global ring (offset 2px): the `.binder-copy-form` group in `Binder.css`, the close and flip controls in `CardDetailsOverlay.css`, `.nav-theme-toggle`, `.nav-item`, the `.advanced-search` group, three rules in `SearchControls.css`, and `.search-source-toggle`. Slim the 5 with a 3px offset to `outline-offset: 3px` only: the auth form, `.binder-page__binder-cover`, the two pagination rules (`CardBrowserPage.css`, `FavoritesPage.css`) and `.browser-card__media, .browser-card__action`. Keep 2 drawing their own ring with `outline: var(--focus-ring)`: the swatch chip in `BinderFormDialog.css` (the ring belongs on the chip, not on the hidden radio; offset 4px) and `.browser-card--proxy .browser-card__media:focus-visible`, because a more specific non-focus rule gives that element `outline: 1.5px dashed`, which would otherwise beat the global ring. About 45 controls had no ring of their own and showed the browser default (the Decks page, the card filters, the Binder toolbar and the two popovers); they now show the app ring. This, the Phase 4a leak fix and the Phase 4b login messages are the only intentional visual changes in D-053.
    - **Reduced motion (Option A):** 5 files have a block today. Remove the blocks in `navbar-shared.css`, `SearchSourceToggle.css`, `CardFilters.css` and `CardTile.css`. In `BinderPage.css` remove only the `transition: none` part and keep `.binder-page .binder-page__binder-cover:hover { transform: none; }`, because the global rule shortens durations but does not cancel the hover lift. The mobile navbar and the floating filters had a deliberate fade in place of the slide; with the global rule they become instant. `!important` in `base.css` is the one allowed exception to Phase 7's "no `!important`" rule (the component rules are more specific); the existing one in `AuthPages.css` is a separate item for Phase 4.
    - **Verification:** Phase 1's comparison script was lost, and Phase 2 needs a different one because files are renamed and rules deleted or slimmed. Rebuild it to check, against a pristine clone of the starting commit, for both themes: all tokens unchanged and only `--focus-ring` added; `base.css` holds exactly the four rules above; every existing `:focus-visible` selector keeps the same effective outline and offset (global ring plus component overrides); a focus rule is not deleted when a more specific non-focus rule also sets `outline` for the same element; `body` ends with the same final declarations by default and at 480px, taking the bundle order (splash, base, `App.css`) into account; no `prefers-reduced-motion` block is left outside `base.css` except the cover hover one; `!important` appears only in `base.css` (3) and the existing `AuthPages.css` one; no color literals outside `tokens.css` and `splash.css`. Prove the script by sabotaging a copy at least ten ways (an offset, the cover rule deleted, the proxy outline, the body size, a literal color, a dropped `!important`, an extra reduced-motion block) and confirming each is caught. It cannot see rendering, so after the diff the developer should: Tab through the Decks page, the filters, the Binder toolbar and both popovers in both themes; turn on the operating system's reduce-motion setting and check the mobile navbar, the floating filters and the binder cover hover; check the body text at 390 px and 1280 px; and reload to see the splash.
    - **Result:** 21 CSS files and 3,150 lines (from 3,197; `base.css` added, `style.css` now `src/styles/splash.css`); one bundle of 52,186 bytes raw and 8,750 bytes gzip (from 53,739 and 8,793; the gzip numbers here and in Phase 1 are `gzip -9`, the default level gives 8,859 before). `npm run typecheck` clean, `npm run lint` 6 baseline errors, tests 64 of 66 (the 2 binder palette baseline failures). Verification script (rebuilt, not stored in the repository) compared the built bundles of `7507b83` and the change, both themes: tokens unchanged except the new `--focus-ring`; `base.css` exactly the four rules; 26 `:focus-visible` selectors with the same effective outline and offset; every outline-setting rule still beaten by a focus rule on focus; `body` the same by default and at 480px; the other rules identical; `base.css` before component CSS in the bundle; reduced motion only in `base.css` plus the cover hover; `!important` only in `base.css` (3) and `AuthPages.css` (1); no color literals outside `tokens.css` and `splash.css`. It caught all 15 sabotages tried (offsets, the cover and proxy rules deleted, both body sizes, a literal color, a dropped and an added `!important`, an extra reduced-motion block, the global offset, the ring token, another token, the cover hover cancel, `base.css` imported after the app).
    - **Tips from the first attempt:** use `bash`, not `sh`, for `${PIPESTATUS[0]}` and process substitution; delete rule blocks with exact-text replacement and an expected count so a mismatch stops the script; do not commit the `package-lock.json` change that `npm install` makes in a sandbox.
  - **3. Shared layout (done 2026-11-21, from `662df4f`; accepted after the developer's browser check of the 4 pages in both themes at 390 px and 1280 px):** `src/styles/layout.css`, imported by `main.tsx` after `base.css`, with `.page` (shell and the 860px padding), `.page__heading` and `.page__title` (Binder and Decks; the Search page has no `h1` and the Favorites one is commented out, so their own heading rules stay), `.page__toolbar` (Binder and Decks), `.page__message` and `--error` (all 4; Search and Favorites keep a local 75rem width and 2rem bottom margin), `.page__notice` (all 4, with the 540px rule), `.card-grid` (the 4 card lists, card width and the 540px `min()` rule; Search and Favorites keep their 860px `gap: 1rem`) and `.pagination` (Search, Favorites). The page components carry the new classes; the old page classes stay only where local rules still use them (`__list`, `__toolbar`, `__notice`, `__message` on Search and Favorites). **Changed from the plan:** (1) not declared with `@layer layout`, the developer chose this: any unlayered rule beats every layered one, so `CardTile.css`'s `.browser-card { width: 250px }` would beat the shared card width; the unlayered file loads before component CSS, so components still win by specificity or order. (2) Not moved: the Binder and Decks action and notice buttons, because they win today only by coming after the page-wide `.binder-page button` / `.deck-page button` rules in the same file (same specificity); the notice buttons keep a local rule and the action buttons wait for Phase 4. (3) The two cover grids stay local (their nested `.browser-card` would meet the card-width rule; Phase 4). (4) `.count-badge` dropped: there is only one. Result: 22 CSS files and 2,933 lines (from 3,150); bundle 47,871 bytes raw and 8,610 bytes `gzip -9` (from 52,186 and 8,750); typecheck clean, lint 6 baseline errors, tests 64 of 66. Checked by a cascade model (script not stored in the repository): 115 elements of the 4 pages, each described by its old and its new class path inside the app shell, with hover, focus and disabled states, in both themes at 390, 520, 700, 1000 and 1280 px; every final declared value (margin, padding and flex shorthands expanded, browser default margins for `div`, `section`, `header`, `article`, `p`, `h1`) compared with `662df4f`: 2,450 comparisons, zero differences. It caught all 15 sabotages tried, including `@layer`, the import order, each local override removed and single values changed. Lesson for later phases: the built CSS writes `(max-width: 860px)` as `(width<=860px)`; a first version of the script did not read that form and applied every media rule at every width, so the script now stops on any media query it does not understand. The same blind spot affected Phase 2's 480px `body` comparison; rechecked by hand, the final `body` font size is 16px at 480px and below in both commits.
  - **4. Selector hygiene (split into 4a, 4b and 4c on 2026-11-21, one commit each, the developer's choice):** one block per component file named `block__element--modifier`; replace descendant element selectors with classes. Re-measured at `1c4d745` with a CSS-parser count of selectors whose last part is an element: 101 in 15 files (the 123 below is an older count by a different script). Allowed exceptions, the developer's choice: element selectors on markup that other components render (`.scryfall-card__oracle-text p` from the card renderer, `svg` inside the icon components) and `splash.css` (markup in `index.html`).
    - **4a. Pages (done 2026-11-21, from `1c4d745`; browser-checked by the developer, confirmed 2026-11-21):** the Binder and Decks page-wide `button, select, input` rules (and `button`, `button[aria-pressed]`, Decks `button:disabled`) are replaced by `.page__control`, `.page__button` (with `[aria-pressed="true"]`) and `.page__label` in `layout.css`, put on the pages' own controls; Decks keeps `.deck-page .page__button:disabled`. Also new in `layout.css`: `.page__card-actions` and `.page__card-action` (the Modify/Rename/Delete row), `.page__cover-card` (binder and deck cover width, with the 540px rule), `.card-grid` now also on the two cover grids, `.page__notice-action` and `.pagination__button` instead of `.page__notice button, a` and `.pagination button`. Local classes replace the rest: `binder-page__binder-name|count`, `binder-page__select-input`, `deck-page__deck-name`, `card-browser__intro`. Deleted as no longer needed: the `.binder-page|.deck-page .browser-card__media|__action` overrides (they repeated `CardTile.css` and only undid the page-wide rule) and the `.binder-page` / `.deck-page` prefixes on the cover rules. **Intentional visual change (the developer's choice, "fix the leaks"):** the page-wide rules also styled every component rendered inside those two pages, so there the card overlay's close button was a pill instead of a circle, its flip button was not gold, pressed filter chips had aquamarine text on gold, the filters' controls were larger, and the dialogs' close button and form fields were pills. Those components now look as they do on the Search page. The same applies to the Binder and Decks notice Dismiss button (now the same text button as on Search and Favorites) and the Binder select-copies checkbox (no longer gets padding, border and background, which a native checkbox mostly ignores). Result: 2,796 CSS lines (from 2,933), bundle 45,117 bytes raw and 8,356 bytes `gzip -9` (from 47,871 and 8,610), 70 element selectors (from 101); typecheck clean, lint 6 baseline errors, tests 64 of 66. Checked with the Phase 3 cascade model in two runs: (1) 57 controls of the filters, overlay and dialogs inside both pages compared with a build of `1c4d745` with only the page-wide rules deleted, so they must equal their own design: 1,920 comparisons, zero differences; (2) 80 page elements, old classes against new, 2,230 comparisons, where the only differences are on an allow-list: the leak fixes above, `min-height: 0` against unset on block-level buttons, color and font on buttons that hold only an image or icon, the binder cover background (overridden by its inline color), `:disabled` on the tile image button and the deck cover (never disabled), and the deck cover grid's explicit 80rem width inside an 80rem container. A third check fails when a `button`, `select`, `input`, `textarea`, `label`, `h1`, `h2` or `p` in the four page components has no `className`, or the notice link lacks `page__notice-action`. Together they caught all 15 sabotages tried. Two more script lessons: Node cut off long piped output at `process.exit()` (use `process.exitCode`); and the model takes the new classes from hand-written paths, so it needs the `className` check to see a class missing from the JSX. Left for 4b: the Search and Favorites heading `h1` rules (the Search one meets `SearchControls`' own `h1`).
    - **4b. Forms (done 2026-11-21, from `b6886a6`, in one commit, the developer's choice; browser-checked by the developer, confirmed 2026-11-21):** it grew to 23 files because both card popovers (`BinderCopiesPopover`, `DeckCardPopover`) reuse the Binder form classes. New `src/styles/forms.css`, imported by `main.tsx` after `base.css`: `.field` (grid, 0.35rem gap), `.field__input` (the identical name-search and advanced-search look) and the Binder variants `.field--soft` and `.field__input--soft` (2.4rem, 0.65rem corners, translucent). Search: `.search-controls__title`, `__mode-button`, `__submit`; `NameAutocomplete` and every advanced-search text, number and select field use `.field__input`; `.advanced-search__legend`, `__option`, `__grow`, `__chip`, `__chip-remove`. The Search page's `.card-browser__heading h1` rule is deleted (it repeated `.search-controls` `h1` value for value); the commented-out Favorites `h1` carries `page__title favorites-page__title` in the comment. Login: `.app-v2__page h1` and `p` in `App.css` became `.app-v2__page-title` and `.app-v2__page-text`, which removed the `!important` in `AuthPages.css` (`App.css` loads before `AuthPages.css`, so `.auth-page__intro` now wins the tie); the login input is `.field__input auth-form__input`, the label `.auth-form__label`. Binder: `Binder.css` rewritten with feature classes used by the copy form, both dialogs and both popovers: `.binder-fields` (the field grid, replacing `.binder-copy-form` as the shared form class; `BinderFormDialog` no longer uses `.binder-copy-form`), `.binder-button` and `--primary` (replacing the `button[type="submit"]` and `button:first-child` rules), `.binder-actions`, `.binder-dialog__title`, `.binder-dialog__close`, `.binder-copy-popover__close|title|meta|text`, `.binder-copy-form__price-unit|date|notes`, `.binder-form__legend|radio`; the swatch labels now carry the grid and caption values they used to get from `.binder-copy-form label`. **Rule for page-wide leaks found here:** `.app-v2__page p` also beat the login messages' own classes. Where a component's own CSS set a value that the page-wide rule overrode, the component wins: `.auth-message` gets its own 0.5rem bottom margin (was 0) and `.auth-message--error` its red `--text-error` (was the secondary text color). Where the component set nothing, today's value moved into its own rule (`.auth-mode-switch` gets `margin-bottom: 0`). Those two message changes are the only intended visual difference of 4b. Result: 23 CSS files and 2,783 lines (from 2,796), bundle 43,825 bytes raw and 8,212 bytes `gzip -9` (from 45,117 and 8,356), 22 element selectors (from 70), `!important` only in `base.css`; typecheck clean, lint 6 baseline errors, tests 64 of 66. Checked with the cascade model against `b6886a6`: 304 elements (search, advanced search, login, both dialogs on three pages, the copy form in a dialog and in a popover, both popovers in a card tile and in the overlay portal, the deck-entry forms), 6,960 comparisons; the only differences are the two login message changes, the invisible 1px radio of the color picker (it no longer gets the field look) and the popover close button's `:disabled` state (never disabled). The four sibling-combinator rules of the color picker were compared separately after mapping `.binder-form__swatch input` to `.binder-form__radio`: identical. A class check fails when a `button`, `select`, `input`, `textarea`, `label`, `h1`, `h2`, `p`, `legend` or `li` in the 11 changed components has no `className` (except the name-autocomplete caption and the advanced-search checkboxes, which no rule styles), when a popover title loses its class, or when the first button of a `.binder-actions` row is not the only `binder-button--primary` in it. Together they caught all 17 sabotages tried.
    - **4c. Rest (done 2026-11-21, from `5ccf871`; browser-checked by the developer, confirmed 2026-11-21):** card filters: one `.card-filters__control` on every button, select and input (with `[aria-pressed="true"]`, `:disabled` and the floating 860px rule). Card overlay: `.card-detail-overlay__title`, `.card-detail__flip-button`, `.card-detail__section-title`, `.card-detail__ruling`, `.card-detail__print-name`, `.card-detail__print-meta`; the `.card-detail-overlay__prints > h2` part of a selector group is deleted because the prints section renders no `h2`. `CardTile`: `.browser-card__image`. No leaks this time and no visual change. Result: 2,778 CSS lines (from 2,783), bundle 43,690 bytes raw and 8,176 bytes `gzip -9` (from 43,825 and 8,212); typecheck clean, lint 6 baseline errors, tests 64 of 66. Cascade model: 188 elements (filters static, floating and hidden, the overlay and the tile image, on all four pages), 4,360 comparisons, zero differences; class check on the three components; all 12 sabotages caught. **Phase 4 end state:** 6 element selectors left, all allowed exceptions: `.card-detail-overlay__close svg` and `.browser-card__action svg` (icon components), `.card-detail__mana-cost > div` and `.card-detail__renderer .scryfall-card__oracle-text p` (card renderer output), and two `.splash-logo img` in `splash.css`; `!important` only in `base.css`.
    - Original text: one block per component file named `block__element--modifier`. Replace the descendant element selectors (123 by the parser count below, e.g. `.deck-page button`) with class selectors, starting with the 4 pages, `Binder.css` (27) and `AdvancedSearchForm.css` (12). Give the form fields one shared set of classes, so `BinderFormDialog` no longer reuses `.binder-copy-form` and the input rules stop being repeated in `SearchControls.css` and `AdvancedSearchForm.css`. Remove the single `!important` in `AuthPages.css`. Element selectors only in `base.css`.
  - **5. Breakpoints (done 2026-11-21 on `feature/css-review-phases-5-7`, the developer's choices):** all five breakpoints are kept and documented in the `tokens.css` header: 480px (body text), 540px (phones), 760px (overlay one column), 860/861px (mobile and desktop) and 1040px (desktop navbar without labels between 861 and 1040px; it cannot fold into 860, which is the mobile bar). Folding 480 into 540 or 760 into 860 would change the layout at 481 to 540px and 761 to 860px, so it waits for a browser check. Viewport units are not changed: re-measured, only a few `100vw`/`100vh` remain (page `min-height`, card widths at 540px, the notice, two popovers, the splash), most `vw` uses are deliberate fluid sizes inside `clamp()`, and a blind `100vw` to `100%` swap would be wrong for the popovers (absolutely positioned inside a card tile, so `100%` is the tile's width). No visual change; Phase 5 is a comment only. Original text: keep two, `540px` and `860px` (CSS variables cannot be used in media queries, so document them as a comment in `tokens.css`); fold the one-off `480px`, `760px` and `1040px` rules into them after a visual check. Replace remaining `100vw` (25 uses, page widths) with `100%` and `100vh` (9 uses) with `100dvh`, except fixed overlays, which use `inset: 0`.
  - **6. Speed (done 2026-11-21 on `feature/css-review-phases-5-7`, the developer's choices; the splash was checked on reload, confirmed 2026-11-21):** (a) `content-visibility: auto` on `.browser-card` is **not** applied: it implies paint containment, which would clip the Binder and deck popovers that a tile positions outside itself (`right: 100%`); applying it only to the tile image button was offered and declined, since the images already use `loading="lazy"`. (b) Done: the splash `pulse` no longer animates `filter: drop-shadow`. The logo keeps the resting glow as a static `drop-shadow(0 0 10px …0.2)` and only scales; the bright glow is a new `.splash-background::before` layer (a 50vmin rounded square with `box-shadow: 0 0 25px …0.6`, `z-index: -1` behind the logo) whose `opacity` and `transform` pulse on the same 3 s timing (`@keyframes pulse-glow`). At the peak the two glows add up instead of one replacing the other, so it is close to, not identical with, the old look. The layer has no transition on purpose: `App.tsx` waits for the background's `opacity` `transitionend`, which a pseudo-element transition would also fire. `.splash-logo.ready` now also sets `filter: none`, as the old animation did when it stopped. (c) Not measurable here: the developer should record the 6 `backdrop-filter` blurs (navbar, filters, overlay, dialog backdrop, popover, `App.css`) in DevTools Performance at a phone-sized viewport and drop the weakest if it costs frames. (d) All 9 `-webkit-` declarations stay: Vite 8's default build target (Baseline widely available) includes Safari 16.4, which needs `-webkit-backdrop-filter` (unprefixed only from Safari 18); `-webkit-line-clamp` with `display: -webkit-box` is still the only widely supported line clamp; the two `::-webkit-*-spin-button` rules and their `-webkit-appearance` hide the number spinners in WebKit and Blink. Original text: no CSS file is large; gains come from rendering cost. (a) Add `content-visibility: auto` with `contain-intrinsic-size` to `.browser-card` (up to 175 cards per page); test scrolling, keyboard focus and the overlay. (b) Replace the splash `pulse` animation, which animates `filter: drop-shadow`, with `transform`/`opacity` only. (c) Keep the 6 `backdrop-filter` blurs (navbar, filters, three overlays, `App.css`), but verify their cost in DevTools Performance on a phone-sized viewport and drop the weakest one if it costs frames. (d) Review the 9 `-webkit-` declarations against the supported browsers.
  - **7. Guardrails and docs (done 2026-11-21 on `feature/css-review-phases-5-7`):** `docs/file-conventions.md` now holds the CSS rules (BEM naming, class selectors only, tokens for colors, z-index, radii and the shared durations, no `!important` outside `base.css`, no per-component focus rings or reduced-motion overrides, the breakpoint list, `npm run lint:css`); `AGENTS.md` lists the new command; `docs/theme/theme.md` says the palette page is historical and `tokens.css` is the source of truth; the navigation README and a `navbar-desktop.css` comment no longer suggest `rgba()` fallbacks or a `main { … }` element rule. `stylelint` 18.1 is a new dev dependency (the developer approved it), configured in `stylelint.config.mjs` with `color-no-hex`, `color-named: never` and a `function-disallowed-list` of the color functions (all off for `tokens.css` and `splash.css`), `declaration-no-important` (off for `base.css`) and `selector-max-type: 0` (off for `base.css` and `splash.css`); the four agreed exceptions carry a `stylelint-disable-next-line` comment with the reason. `npm run lint:css` passes, and it caught all 6 sabotages tried (a hex, an `rgba()` and a named color, an `!important`, an element selector and a page-wide `button` rule). `npm audit` reports the same 7 moderate findings (`minimatch`) with and without stylelint. Original text: update the CSS lines in `docs/file-conventions.md`, `docs/theme/theme.md`, `src/features/navigation/README.md` and `AGENTS.md` (paths, shared files, naming, token rule: no hard-coded colors, durations, z-index or radii; new CSS written after Phase 1 follows these rules). Optionally add `stylelint` as a dev dependency (needs approval) with rules: no hex/rgb colors outside `tokens.css`, no `!important`, no element selectors outside `base.css`, and a `lint:css` script.
- Why: First written on 2026-11-07 from an audit of `dev` @ `9a5d883`, before D-044 to D-057; refreshed on 2026-11-17 on `feature/css-review` @ `266cc9d`, after that work added 3 files and 295 lines and repeated some of the patterns this decision removes. Baseline (Phase 0): 20 CSS files and 3,142 lines; one built bundle, `dist/assets/index-D11-30hf.css`, of 51,742 bytes raw and 8,536 bytes gzip; 420 rules and 215 class names; 36 color literals outside the tokens file (listed in phase 1); 19 tokens, 4 of them unused (`--bg-color`, `--bg-overlay`, `--text-header`, and `--font-display`, which is deliberately kept); 12 z-index values (0, 1, 2, 10, 90, 95, 100, 101, 105, 110, 120, 9999); 10 transition and animation durations; 6 breakpoint values for 5 breakpoints (861/860, 540, 760, 480, 1040); 1 `!important`; `100vh` 9, `100vw` 25 and `100dvh` 5 uses; 6 `backdrop-filter` and 9 `-webkit-` declarations; 16 copies of the focus ring; 5 files that handle `prefers-reduced-motion`; `body` styled in both `style.css` and `App.css`; 123 descendant element selectors; 23 rule bodies of 3 or more declarations repeated across files (the page shell, notice, card list and card-width rules in the 4 pages, the Binder and Decks heading, toolbar and message rules, the page `h1` rule in three files); lint 6 errors, typecheck clean, 66 tests of which 64 pass. The 2 failures are binder palette tests unrelated to CSS: the palette now has 12 colors, and its "Gray" `#8da399` has about 1:1 contrast with the logo gold; they are the baseline until the palette is settled separately. The counts of rules, class names, selectors and duplicates come from a CSS-parser script, so they are comparable only with a later run of the same script; line counts and gzip size can be reproduced with the commands in Phase 0. Grep reports class names not found in source, but they are built dynamically (`browser-card--${kind}`, rarity, legality, color and deck kind pills), so none is safely deletable by grep alone.
- Alternatives considered: Rewrite with Tailwind or CSS-in-JS (new dependency, rewrites every component, loses the existing token system); one big global stylesheet (against `file-conventions.md`); merge all component CSS into layers (large change, little gain); only delete duplicates without tokens (leaves the literals and drift); a new decision for the refreshed plan instead of updating this one (two overlapping entries for one refactor).
- Consequences: Class names and CSS are not part of the public contract (AGENTS.md), so no `### Breaking` entry; no user-visible change is allowed except the three recorded ones, the Phase 2 focus ring, the Phase 4a leak fix and the Phase 4b login messages (acceptance = no other visual difference). Success = fewer CSS lines than 3,142 and a smaller gzip size than 8,536 bytes, not a promised percentage. Do not delete a class unless it is absent from source after expanding template strings; check unused rules with Chrome DevTools Coverage on each page. No CSS file split without a matching component split. Claude has no browser in this environment, so the token-resolution comparison covers phases 1 and 2 only; every later phase relies on the developer's visual check, and a phase is not accepted until that check is done. Phases 1, 3 and 4 touch about 10 to 15 files each and need a short plan before starting; phases 2 and 7 are small. Moving `theme.css` and `style.css` changes paths in `main.tsx`, `index.html` and the docs only. The Phase 0 numbers move whenever CSS is added, so later phases re-measure from the commit they start on. After Phase 1: 20 files and 3,197 lines (+55); one bundle of 53,739 bytes raw and 8,793 bytes gzip (+1,997 and +257, about 3 percent: the tokens are new declarations and `var(--name)` is not shorter than the value it replaces); 53 tokens, only `--font-display` unused; 7 color literals outside the token file; all global z-index layers, shared radii and the two shared durations tokenized. Phase 1 was checked by resolving every `var()` and `color-mix()` for both themes and comparing each rule's final declarations with the Phase 0 commit: 417 rules and 1,619 declarations per theme, zero differences (the comparison found one mistake, the check-mark color above, and also fails when a hex digit, a z-index, a duration or a radius is changed on purpose). Phase 1 grows the CSS, so the size target of this decision now depends on phases 2 to 4; the 23 single-use tokens are the first place to look if it is not met. **End state after Phase 7 (2026-11-21):** 23 CSS files and 2,830 lines (Phase 0: 20 and 3,142), one bundle of 44,055 bytes raw and 8,237 bytes `gzip -9` (Phase 0: 51,742 and 8,536; Phase 1 peak 53,739 and 8,793 `gzip -9`; the line count rose from 2,778 after Phase 4c through comments only, which the build strips), so both success criteria are met; 6 element selectors, all documented exceptions (from 101); `!important` only in `base.css`; one focus ring and one reduced-motion rule; `npm run lint:css` guards the rules. Three recorded visual changes (Phase 2 focus ring, Phase 4a leak fix, Phase 4b login messages) and the near-identical splash glow (Phase 6). The developer confirmed on 2026-11-21 that the browser checks of Phases 4a, 4b, 4c and 6 and the `backdrop-filter` measurement (6c) are done; nothing in D-053 remains open.
- Source: "[CSS] Audit and streamline"

## D-054: Set filter and form details for advanced search

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-08
- Decision: Add `s_set` (a set code) to `AdvancedSearchFilters`, with a nuqs parser and a `set:<code>` term in `toScryfallQuery`. `AdvancedSearchForm` (D-051) shows set names through `NameAutocomplete` and converts the chosen name (or a typed code) to its code on submit; an unknown set shows an inline error and does not submit. The form keeps a local draft and writes the `s_` parameters through `useQueryStates` only when Search is pressed; Reset clears them all. Colors, identity and rarity are checkbox groups; formats are a format + status pair added as removable chips. The mana select lists only symbols with `appears_in_mana_costs` that pass `isValidManaSequence` (now exported); the text select lists every non-funny symbol. A new `useCardSymbols` hook reads the existing `cardSymbols` query.
- Why: D-051 reuses the set autocomplete, but the D-050 model had no set field, and Scryfall's `set:` operator takes a code, not a name. Checkboxes avoid Ctrl-click on `<select multiple>`, which is awkward on mobile. Draft state keeps one request per search, as D-050 requires.
- Alternatives considered: Storing the set name in the URL (not a valid Scryfall value and breaks if a name changes); `<select multiple>` for colors and rarity (poor on touch); per-keystroke URL updates (many requests); changing `useOracleText` to share the new hook (unrelated change, left for later).
- Consequences: `s_set` is a new URL parameter (additive, not breaking). D-052 must mirror `s_set` in `matchesAdvancedFilters` against `card.set`, and tests must cover both implementations. Until D-052 ships, `source=collection` ignores the advanced filters and `SearchControls` says so; remove that notice with D-052. Hybrid Phyrexian costs such as `{G/W/P}` are not offered in the mana select because `isValidManaSequence` rejects them. The form copies the URL only on mount, so browser back/forward does not refresh an already-open form (known limitation). `useOracleText.tsx` still has its own copy of the symbol type guard. Not browser-tested: server render and query-builder checks only.
- Source: "[Search] Search refactor"

## D-055: Collection matcher semantics and tests

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-08
- Decision: `matchesAdvancedFilters(card, filters)` (D-052) mirrors `toScryfallQuery` field by field and shares its validators (`isValidSetCode`, `isValidManaSequence`, `isValidPrice`), so invalid input is ignored by both. Rules: name, type, flavor and oracle text are case-insensitive substrings; text and mana cost are checked on the card and on every face, and `~` in the oracle text is replaced by the card or face name; `set` compares `card.set` to the code; colors and identity use set equality, superset and subset (colors fall back to the front face, colorless passes "at most"); mana cost passes when the cost contains every chosen symbol at least as many times; `legal` accepts `legal` and `restricted`, `restricted` and `banned` are exact, and every chosen format must match; rarity is any of the chosen values; a card without a EUR price never passes a price bound. With no filters, every collection card is kept, like simple collection search with an empty name. `q` is ignored in advanced mode. Tests are a dependency-free `node:test` table in `tests/search/matchesAdvancedFilters.test.ts` that checks the query string and the kept cards for the same filters.
- Why: Hydrated collection cards are full Scryfall objects, so a pure function avoids a migration and Scryfall's query length limits. Face-level text matching copies Scryfall, which matches any face; D-052 only said "fallback", which would miss back-face text. One shared table is the cheapest way to keep two implementations in sync without a framework. Two rules were verified on scryfall.com on 2026-11-08: `m:R` returns Char ({2}{R}), so `m:` means "contains at least"; `f:vintage` returns Black Lotus (restricted), so `f:` accepts restricted cards.
- Alternatives considered: Matching only the front face (misses back-face text); exact mana cost matching (contradicted by the check above); adding Vitest (a new dependency, not needed yet); a `test` npm script (edits `package.json`, deferred).
- Consequences: Known approximations, not checked against Scryfall: `~` uses the full card or face name, so cards whose text uses a shorter name (for example "Niv-Mizzet" for "Niv-Mizzet, Parun") will not match; generic mana symbols are compared as separate symbols, so `{3}{U}` does not contain `{2}{U}` (whether Scryfall treats generic mana as a number was not checked); Scryfall's accent and punctuation normalization is not reproduced. Two implementations must still change together: edit the test table first. `tests/` is outside `tsconfig.json` and is not covered by `npm run typecheck`; it needs Node 22 with `--experimental-strip-types`. The temporary D-051 notice that advanced filters did not apply to the collection is removed. `CardBrowserCard` gains optional `color_identity` and `flavor_text`; a card with an invalid value in either field now counts as invalid card data.
- Source: "[Search] Search refactor"

## D-056: Colored binder covers

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-15
- Decision: A binder cover on the Binder page no longer shows a card print. It keeps the card shape (488:680, rounded corners), is filled with the binder's color and shows the vector app logo (`/logo.svg` in an `<img>` with `alt=""`) centered; deck covers do not change. The color is stored in a new `binders.color` column as lowercase `#rrggbb` (`text not null default '#1f2a6b'`, check `^#[0-9a-f]{6}$`, plus `grant update (color)`) and is chosen in one dialog: the page keeps only a "Create binder" button, which opens a dialog asking for a name and a color, and "Rename" becomes "Modify", which opens the same dialog to change both. The picker offers 10 colors, Navy `#1f2a6b` (default, first), Forest `#1f4526`, Olive `#3f3d14`, Violet `#4a3766`, Magenta `#6b1f5e`, Wine `#5a1a2e`, Oxblood `#7a2a2a`, Rust `#6e3312`, Umber `#523823` and Espresso `#2e1f1a`, and the "Loose" tile uses the same cover with a fixed Graphite `#33302d` that is not editable and not in the palette.
- Why: A color is quicker to scan than a card print that changes when the best card changes, and it gives the person a way to tell binders apart. Each palette color had to pass three checks against the logo: at least 3:1 contrast with the darkest logo gold (`#cb9131`), at least 3:1 with the darker sparkle teal (`#09a19f`), and a CIEDE2000 distance of at least 20 from both lens teals (`#067c85`, `#04505c`), so the lens does not vanish. The first two checks force dark colors, which also suits the dark teal theme. Storing hex lets a custom picker be added later without another migration. The grant is needed because updates on `binders` are granted per column: on a scratch PostgreSQL, removing it made a color update fail with "permission denied".
- Alternatives considered: A palette key such as `navy` instead of hex (a later palette change would recolor existing binders and custom colors would be impossible); browser storage for the color (does not sync between devices); keeping the card print (rejected); an inline SVG logo (the file carries a `:root` style block and fixed gradient ids that would leak into the page and clash across many covers); a single-color logo (needs a new asset); lighter colors (fail the gold contrast); teal, slate, charcoal and midnight-blue swatches that I first proposed (their distance from the lens teal is 4 to 18, so the lens disappears).
- Consequences: The migration `20261115163138_binder_color` and its rollback `supabase/rollback/20261115163138_binder_color_reverse.sql` must be applied to the linked project (dry run first) before an app version that reads or writes the color is deployed (applied, confirmed by the developer on 2026-11-21). The column default keeps older app builds working, because inserts without a color still succeed, and it fills existing binders with Navy. Rolling back drops every chosen color. The `Binder` type gains `color: string`, hand-edited in `src/types/database.ts` and to be confirmed by regenerating it. The app must accept any valid `#rrggbb` value from the database: if a binder's color is not in the palette, the dialog shows it as an extra "Current" swatch. `coverCard`, its rarity ranking and the binder use of `CardTile` are removed from `BinderPage.tsx`. The unique binder name index still applies, so a duplicate name in the dialog shows the database error. The lens teal blends into every cover by design; the gold ring and sparkle stay readable. In the dark theme covers sit close to the page background (contrast 1.1 to 1.6), so the edge comes from the existing gold hairline border and glow; in the light theme the contrast is 8 to 13. If the logo colors change, the palette must be re-checked. pgTAP assertions were added to `supabase/tests/binder_rls_test.sql` but not run, because that needs Docker; the same scenarios (default and backfill, constraint, own and other-user updates, grants, rollback and re-apply) were run against a scratch PostgreSQL with the repository's binder migrations. This entry covers the database change; the picker, cover, dialog and page changes are the next step.
- Source: "[Binder] Colored binder covers"
- Amendment (2026-11-21): the picker offers 12 colors. Gray `#8da399` and Black `#11161a`, added in `61b8585`, are kept by the developer's choice. Black passes every check above; Gray fails the gold and sparkle contrast (about 1:1), so `tests/binder/binderColors.test.ts` lists it in `CONTRAST_EXCEPTIONS` and reports that one test as skipped with the reason, while its lens and swatch-distance checks still run. The palette-size test now expects 12.

## D-057: Binder cover and dialog implementation

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-15
- Decision: D-056 is implemented with `binderColors.ts` (palette, default, fixed Loose color and a hex guard), `BinderCover.tsx` (a card-shaped color button with `<img src={BASE_URL + "logo.svg"} alt="">` at 76% of the cover width), and `BinderFormDialog.tsx` (one dialog for create and modify: a name field and a radio-group of named swatches). `useBinders` now has `createBinder({ name, color })` and `updateBinder({ id, name, color })`, which replaces `renameBinder`. The Binder page keeps one "Create binder" button, "Rename" becomes "Modify", `window.prompt` and the inline name field are gone, and `coverCard` with its rarity ranking is removed.
- Why: The dialog holds a local draft and only `onSave` talks to the database, so a failed save keeps the dialog open with the message inline. Real radio inputs, visually hidden behind card-shaped chips with a check mark, give keyboard arrows and screen-reader names without relying on color alone. A color that is not in today's palette is kept as an extra "Current" swatch, so Modify never silently changes it. At 76% the drawing, which fills two thirds of `logo.svg`, is about half the cover width.
- Alternatives considered: A native `<select>` for the color (cannot show colors); `window.prompt` for modify (cannot hold a color); new standalone dialog CSS (the field, label and button styles already exist in `.binder-copy-form`, so the dialog reuses them and adds only the swatches); a live cover preview inside the dialog (deferred); a focus trap (not added, to match `AddBinderCopyDialog`, which has none).
- Consequences: This corrects one consequence of D-056. A render of the real logo on all ten colors and on Loose (checked by eye) shows the lens as a clearly visible teal gem on every cover; only its dark outer edge is close to the cover colors. The rule of a CIEDE2000 distance of at least 20 from both lens colors is therefore stricter than needed, and it stays as a conservative guard. A duplicate binder name (PostgreSQL error 23505) shows "You already have a binder with this name." Save is disabled until the name or color changes. `tests/binder/binderColors.test.ts` has 28 cases, reads the logo colors from `public/logo.svg` and the default color from the `*_binder_color.sql` migration, and was checked by breaking the palette and the default on purpose. The dialog and page were typechecked, built and linted but not clicked through in a browser; only the covers were rendered, outside the app. `AGENTS.md` also loses its stale "Advanced search remains a placeholder" statement, which has been false since D-051. Later change (found on 2026-11-21, not covered by a decision): commit `61b8585` ("D-056 implementation", 2026-11-17) added Gray `#8da399` and Black `#11161a`, so the palette in `binderColors.ts` has 12 colors, not the 10 of D-056. Gray has about 1:1 contrast with the logo gold, so two `binderColors.test.ts` cases fail ("the palette has ten valid, unique, named colors" and "Gray #8da399: contrast…"). Resolved the same day by the D-056 amendment: both colors are kept.
- Source: "[Binder] Colored binder covers"

## D-058: Finish the TypeScript migration

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-21
- Decision: The last JavaScript in the app, the 17 files of `src/features/scryfall-card-renderer/` and `vite.config.js`, is converted to TypeScript, and `tsconfig.json` sets `allowJs: false` (with `checkJs` removed) and includes `vite.config.ts`. The renderer owns its types in `types.ts`: `RawScryfallCard`/`RawScryfallFace` list only the fields `normalizeCard` reads, and `NormalizedCard`/`NormalizedFace` describe the shape every component consumes. `scryfallCardLayouts.ts` builds each `LayoutConfig` (description plus `shape` and `faceRotations`) as a new object instead of mutating the description tables, and `CARD_SHAPES` is `as const` with a derived `CardShape` union, so `CardRenderer`'s `Record<CardShape, ...>` requires a component per shape. Bugs found during the conversion are fixed in separate commits: mana costs now pass `container="span"` to `OracleText` (the old `Component` prop was never read, so each cost rendered in a `<p>`); `SplitFacesCard` gets its missing list `key`, drops a `<p>` wrapped around the OracleText block and no longer reads the nonexistent `card.rotation`; the battle check in `normalizeCard` no longer throws on a transform card without faces; and the renderer's four debug `console.log` calls are removed. `MeldCard` replaces the never-passed `fetchCardByUri` prop with `useScryfallCardsSearch("cards/<id>")`: a meld piece shows "Melds into <name>" from `all_parts` right away and the result's image once loaded, and the meld result itself lists its pieces ("Melded from A and B"). `eslint.config.js` stays JavaScript.
- Why: With `checkJs: false`, the renderer, the code that draws every card in the details overlay, was not type-checked at all, and the conversion immediately surfaced the bugs above. `allowJs: false` keeps the guarantee: importing a `.js` file from `src/` now fails `npm run typecheck` with TS7016 (checked with a throwaway file). Renderer-owned raw types keep the pipeline separation (raw data in, normalized shape out) without a dependency on `card-browser` types; TypeScript compares object types by structure, so `CardBrowserCard` is accepted unchanged. Building configs instead of mutating them gives each object a complete type from the start. The meld fetch was wired rather than deleted because the meld result's image was wanted, not just its name, which `all_parts` already provides; it uses the same query key format as the overlay's `cards/<id>` request, so the cache is shared. A real Scryfall response for Bruna, the Fading Light confirmed the `meld_result`/`meld_part` components and their `id` fields.
- Alternatives considered: A pure type-only conversion that kept the bugs (rejected: chosen to fix everything found); deleting the meld fetch and showing only the name (no request, but no image); calling `createApiClient` from `MeldCard` to avoid importing a `card-browser` hook (duplicates the query hook; the single import was accepted); reusing `CardBrowserCard` as the renderer input type (couples the renderer to `card-browser`); `eslint.config.ts` (needs the `jiti` dev dependency); keeping `allowJs: true` (new JS could slip in untyped).
- Consequences: Visible changes in the details overlay: mana costs render inside a `<span>` instead of a `<p>`, which may change their spacing slightly; meld pieces show the meld result's image (sized with `--card-image-width`), the only image in the renderer panel because the overlay hides the face images; meld results show their pieces. Opening a meld piece makes one extra Scryfall request, cached for 24 hours. The renderer now imports one hook from `card-browser` (removed again by D-059, which uses `useScryfallCardsForIds` from `src/hooks/`). `npm run lint` passes (the six unused-`face` errors in the `extras/` stubs are gone, because the stubs take no parameters until they read `face`). `npm run typecheck` and `npm run build` pass; the matcher tests pass (34/34), and two `binderColors.test.ts` cases still fail, as they did on `dev` before this change. The developer confirmed on 2026-11-21 that the layouts were checked in the browser. Branch `typescript`, based on `dev`, so it does not contain the D-053 CSS work on `feature/css-review`; a trial merge with that branch on 2026-11-21 merged `CardDetailsOverlay.css`, `AGENTS.md`, `DECISIONS.md` and `docs/file-conventions.md` cleanly and conflicted only in `docs/architecture/code-reference.md`; `--card-image-width` still exists there (in `src/styles/tokens.css`).
- Source: "[TypeScript] Convert remaining JavaScript"

## D-059: Meld trio in the details overlay

- Status: Implemented
- Release: v2026.11.2
- Date: 2026-11-21
- Decision: Each card of a meld trio shows the other two in the details overlay, and each opens its own overlay when clicked. A meld piece (e.g. Bruna, the Fading Light) shows its partner ("Melds with Gisela, the Broken Blade") and the result ("Melds into Brisela, Voice of Nightmares"); the result shows both pieces ("Melded from"). The names come from `all_parts` right away, and both images load in one Scryfall collection request through `useScryfallCardsForIds` (24 h cache). Opening a card goes through a new optional `onOpenCard(cardId)` prop that the page passes to `CardDetailsOverlay`, which passes it through `CardRenderer` to `MeldCard`. Search and Favorites set `?card=<id>`; Binder and Decks set their local `cardId` and now show the overlay for any card id, letting it fetch cards that are not in their list. This replaces the D-058 meld display (result only, one card fetched with `useScryfallCardsSearch`).
- Why: The developer asked for every card in the trio to point at the other two. A callback prop keeps the renderer independent of routing and of each page's way of opening the overlay (URL or local state); without it, the related cards are shown but not clickable. Using the URL on Search and Favorites gives a working Back button for free. One collection request is lighter than one card request per related card, and `useScryfallCardsForIds` lives in `src/hooks/`, so the renderer no longer imports from `card-browser` (the trade-off D-058 accepted). A real Scryfall response for Gisela confirmed it lists the same trio as Bruna, with its own id as a `meld_part`.
- Alternatives considered: Linking only the meld result (the first plan, replaced by the trio at the developer's request); a combined image of both pieces on the result (the developer chose to show the two pieces like the other relations); making the cards clickable only on the URL-based pages (Binder and Decks would close the overlay instead); swapping the card inside the overlay like the print selector (rulings and prints come from the original card, so the whole overlay must change).
- Consequences: A related card is a `<button>` whose label ("Melds with …") is its accessible name, and its image has `alt=""`; the global focus ring applies. The images sit in an auto-fit grid in `CardDetailsOverlay.css` that stacks when narrow, with `--card-image-width` and `--radius-card`. On Binder and Decks there is no Back history, and an overlay opened for a card outside the page works like the Search overlay (it fetches the card; binder and deck actions use the page's existing props). Opening any meld card makes one collection request for its two related cards. `npm run typecheck`, `npm run build` and `npm run lint` pass. The developer confirmed on 2026-11-21 that the trio was clicked through in the browser. `npm run lint:css` failed after the merge because the images used an `img` type selector (against the D-053 rule); the follow-up commit gives them the `scryfall-card__meld-image` class.
- Source: "[Meld] Complete the meld feature"

## D-060: Build guard for Supabase variables and a route error page

- Status: Implemented
- Release: v2026.11.3
- Date: 2026-11-21
- Decision: `vite.config.ts` stops `vite build` when `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` is missing, reading them with Vite's `loadEnv` (the `.env` files for the mode and the process environment); dev and preview are unchanged. A new `RouteErrorPage` is the `errorElement` of both top-level routes: a code chunk that fails to load shows "A new version of Oracle Binder is available" with a Reload button (the Chromium, Firefox and Safari wordings of a failed dynamic import are recognized), an unknown address shows "Page not found" with a link home, and any other error shows "Something went wrong" with Reload; error details appear only in development. Pages are not lazy-loaded.
- Why: Vite warns that the main JavaScript file is larger than 500 kB (777 kB minified, 222 kB gzip). Looking into it showed that builds without the Supabase variables had silently produced a 266 kB bundle: `supabaseClient.ts` throws at load time, so the bundler removed Supabase and everything depending on it, and the app would crash on startup while the build passed (this also made the bundle sizes reported during D-058 wrong). Failing the build makes that visible. A prototype measured lazy loading: Favorites, Binder and Decks lazy gave 713 kB, adding `AdvancedSearchForm` 705 kB (205 kB gzip, about 9 percent less), and making Login and AuthCallback lazy as well gave 737 kB, because the bundler moved shared code back into the main file. The rest is React, the router and Supabase, which the Home page (`CardBrowserPage`, with its auth, favorites, binder and deck hooks) needs immediately. The developer judged 9 percent not worth the loading states. The app already loads the rarer card layouts and extras on demand, so a deploy while the app is open can make one of those chunks 404; the error page turns React Router's default screen into a clear reload prompt.
- Alternatives considered: Lazy pages (measured above, skipped); splitting React, the router and Supabase into separate cached files (same total size; removes the warning, not chosen now); raising `chunkSizeWarningLimit` (hides the warning only); a global `vite:preloadError` handler that reloads automatically (could loop on a real outage, and reloads without telling the user); leaving React Router's default error screen.
- Consequences: The 500 kB warning remains and is understood. Building in a folder without `.env.local` (for example a fresh worktree) now fails with a message naming the missing variable; set the variables first. The error page replaces the whole `/v2` layout, navbar included. Checked: with `.env.local` the build passes (778 kB main file); without either variable it exits with code 1 and names the missing one; with both set only in the environment it builds the full bundle; the dev server still starts. The error page was rendered on the server for every case (three chunk wordings, another error, unknown `/v2` and top-level paths) with the expected title and action, and without details in a production build. In the developer's first browser check, `/v2/nope` stayed on the pulsing splash logo: the splash was hidden by an effect in `App.tsx`, which the error page replaces. That effect moved into a `useDismissSplash` hook that both `App.tsx` and `RouteErrorPage` call (calling it again after the splash is gone changes nothing). The server-side render check could not catch this, because effects do not run there.
- Source: "[Build] Chunk size warning"

## D-061: Card scanning feature: scope, route and modes

- Status: Implemented. Route, navbar item, mode choice, Add-mode sign-in check, rear camera with error messages and guide are in `src/features/scan/`; recognition, Identify and Add are built on it (D-062 to D-066). Archived 2026-11-22.
- Release: v2026.11.3
- Date: 2026-11-21
- Decision: Add a card scanning feature on a new route `/v2/scan`, reached from a new navbar item (Scan). The page first asks for a mode:
  - **Identify** finds a card and opens its details (D-063). It works signed out, like search.
  - **Add** adds recognized cards one after another to a binder or a deck (D-064). It requires sign-in, because binders and decks belong to a user.

  Input is the live rear camera with automatic detection: a card is recognized as soon as it is held steady in the frame, with no capture button. Recognition must find the exact printing (set and collector number), because binder copies and deck entries store a Scryfall card id. When the printing can't be read, the app falls back to the recognized name and lets the user pick from that card's printings. The design targets phones first (portrait layout, one-handed controls) and must work in both iOS Safari and Chrome on Android. How recognition works is decided in D-062.

  **Guide frame (visual cue in the camera view):** *changed by D-065: one wide box for the code only, with the name fallback read in the same box.* Originally: a card-shaped outline (the 63 × 88 mm card ratio) is drawn over the camera picture, and the area outside it is dimmed. Two zones are marked inside the outline:
  - the **collector zone**, a box at the bottom left where the set code and collector number must sit;
  - the **title zone**, a box along the top where the card name must sit.

  A short line of text under the frame tells the user what to do, for example "Fit the card in the frame. Set and number in the lower box." While a zone is being read, it is highlighted. When the app falls back to the name (D-062 step 3), the title zone is highlighted and the text says so. When a card is found, the frame briefly turns to a success color.

  The zones are fixed positions in the frame, and the OCR reads exactly those areas, so the guide is what makes the user scan the right part of the card. The outline and zones use the theme tokens, stay visible on both light and dark cards (a light line with a dark edge), and the instructions are also given as text for screen readers (`aria-live`).
- Why: Adding a collection one card at a time through search is too slow. A camera flow that keeps running between cards makes rapid addition possible. One route for both modes shares the camera and recognition code.
- Alternatives considered:
  - Inputs: tap-to-capture, photo upload, or upload only. Each is slower than auto-detect; upload can be added later.
  - Precision: recognizing only the name and then always choosing a printing, or using a default printing. Both are simpler but slower or less accurate.
  - Entry points: camera buttons on Search, Binder and Decks instead of, or in addition to, a route. Rejected for now to keep a single entry point.
- Consequences:
  - A new public route and navbar item. The Add mode checks the session inside the page rather than protecting the whole route.
  - A new feature folder `src/features/scan/`. AGENTS.md (routes, source layout) and the architecture docs must be updated when this is implemented.
  - Camera access needs HTTPS (Netlify and `localhost` qualify) and a permission prompt. Denied permission must show a clear message.
  - No data model change: the feature reuses the binder copy and deck entry tables (D-064).
  - Out of scope: scanning several cards in one frame, binder proxies, price or collection valuation.
- Source: "[Scan] Visual card recognition plan"

## D-062: Card recognition technology

- Status: Implemented with tesseract.js: steady frame, collector-line OCR and name fallback (steps 1–3; guide changed by D-065). Not implemented: the optional cloud fallback (step 4). Archived 2026-11-22.
- Release: v2026.11.3 (name fallback in v2026.11.4)
- Date: 2026-11-21
- Decision (recommended, to be confirmed by a prototype): a staged pipeline that runs in the browser first and uses a cloud service only as a fallback.
  1. **Steady frame (no library):** draw camera frames on a canvas a few times per second and compare them. When the picture stops changing, take that frame. This avoids recognizing a card while it is still moving.
  2. **Collector line by in-browser OCR:** cut the small info line at the bottom left of the card (collector number and set code, printed on cards since Magic 2015 in 2014) out of the frame and read only that strip with tesseract.js (see "OCR library evaluation" below). The strip is cut out at the position of the guide frame's collector zone (D-061). tesseract.js runs in a Web Worker and is loaded only on `/v2/scan`. Look the printing up with Scryfall's `/cards/:code/:number`, which returns exactly one printing.
  3. **Name fallback:** if the line can't be read (older cards, glare, foreign language), OCR the title (cut out at the guide frame's title zone) and match it, allowing small errors, against the Scryfall card-name catalog the app already prefetches. Then show that card's printings to pick from (D-061).
  4. **Optional cloud fallback:** only if steps 2 and 3 fail, send that one still frame to a cloud vision service through a Supabase Edge Function, which keeps the API key secret. Never send video frames continuously.

  Since D-065, steps 2 and 3 read one guide box that the user fills with the info line, or with the name for the fallback, instead of zones of a card outline.

  Before this decision is accepted, a prototype on one iPhone (Safari) and one Android phone (Chrome) measures how often steps 2 and 3 succeed and how long they take. Based on that, the cloud step is either kept, with a chosen service and budget, or dropped. The prototype also settles the OCR library (see "OCR library evaluation" below).
- Why:
  - In-browser recognition is free, private and needs no backend. The app has only Supabase today.
  - Reading set and number gives the exact printing in one lookup, which recognizing the art or name can't do for reprints.
  - The cloud step covers the hard cases while its cost stays limited to failed scans.
- Alternatives considered:
  - **Browser built-in text detection (Shape Detection API `TextDetector`):** no library to add, but Chrome documents it as available only behind a flag or on some platforms, and no support in iOS Safari was found. Usable at most as an optional speed-up where it exists.
  - **Cloud vision for every scan (Google Cloud Vision, an LLM with vision, Azure as used by MTGScan):** most accurate, but needs an Edge Function and a secret. It costs money per image: Google Cloud Vision lists the first 1,000 text-detection units a month as free, then $1.50 per 1,000 (to verify on the official page when choosing). It also adds network delay to every card.
  - **Image matching (perceptual hash of the art):** used by open-source recognizers. It needs a reference hash for every printing, so a large download or a server. Reprints that share art can't be told apart without reading the set.
  - **Native app (VisionKit, ML Kit):** best camera and OCR quality, but leaves the web stack. Rejected.
- Consequences:
  - tesseract.js is a new dependency, chosen by the developer in this decision. It must be lazy-loaded so it doesn't grow the main bundle.
  - Scryfall limits: about 10 requests per second overall (2 per second for search and named lookups), and HTTP 429 must not be ignored. One lookup per steady frame, plus caching of recognized printings, stays well below this.
  - The cloud step, if kept, adds an Edge Function, a secret, a monthly cost limit, and image data leaving the device. It needs its own follow-up decision.
  - Camera quirks to handle: iOS may pick the ultra-wide lens for `facingMode: "environment"`, and camera streams have failed in iOS home-screen apps on some versions. The flashlight (torch) must be feature-detected, not assumed. Everything is tested on real devices.
- Source: "[Scan] Visual card recognition plan". Research references: Chrome Shape Detection docs (developer.chrome.com/docs/capabilities/shape-detection), Google Cloud Vision pricing (cloud.google.com/vision/pricing), Scryfall rate limits (scryfall.com/docs/api/rate-limits), MTGScan (github.com/fortierq/mtgscan), Yet Another Magic Card Recognizer (github.com/ForOhForError/Yet-Another-Magic-Card-Recognizer), WebKit bugs 252560 and 253186 (rear camera selection) and 273938 (camera in home-screen apps).

### OCR library evaluation

What the OCR has to do: read very short text from a region the app has already cut out of a steady frame. That text is a collector number (digits), a set code (three to five letters or digits) and, in the fallback, a card title (one line). It does not need page layout, document handling or many languages. What matters is accuracy on phone photos, speed per strip, download size (loaded only on `/v2/scan`), support in iOS Safari and Chrome on Android, the license and maintenance.

Package versions, licenses and dates below were read from the npm registry on 2026-11-21. "Unpacked size" is the npm package on disk, which contains several builds. It is not what a phone downloads, which the prototype measures.

| Library | Version, license, last publish | Engine and size | Fit for this task |
| --- | --- | --- | --- |
| **tesseract.js** | 7.0.0, Apache-2.0, Dec 2025 | Tesseract compiled to WebAssembly, runs in a worker, caches the language data in IndexedDB. English data is a separate download (`@tesseract.js-data/eng`). | Most widely used browser OCR. Can be limited to given characters (`tessedit_char_whitelist`), told to expect one text line (page segmentation mode 7), and given a rectangle to read. All three suit a fixed, pre-cut strip. Weak on raw photos, curved text and perspective (reviews), so the strip must be straightened, enlarged and turned to black and white first. Version 7 reports 15–35% faster runs than version 6. |
| **ppu-paddle-ocr** (+ `onnxruntime-web`) | 6.7.1, MIT, Nov 2026 (`onnxruntime-web` 1.31.1, MIT, Nov 2026) | PaddleOCR models run with ONNX Runtime Web, using WebGPU where available and WebAssembly otherwise. Default "tiny" model about 6 MB (multilingual); English mobile model about 12 MB. | PaddleOCR is described as clearly better than Tesseract on scene text and photos. The project's own receipt test reports 99.5% character accuracy, but there are no published phone or iOS timings. Two dependencies, a larger first download, and no documented character whitelist (a custom dictionary option exists). Accuracy drops with more than a few degrees of skew, so straightening is needed here too. Actively maintained. |
| **@paddleocr/paddleocr-js** (official) | 0.4.2, Apache-2.0, Jun 2026 | Official PaddleOCR browser SDK, 23.8 MB unpacked. | A 2026 comparison called the official JS SDK immature and based on older models. The June 2026 release may have changed that, but it is less proven than the community port above. Not recommended now. |
| **tesseract-wasm** | 0.11.0, BSD-2-Clause, Oct 2025 | Smaller Tesseract WebAssembly build: about 2.1 MB for the library plus English data, and uses SIMD (Safari 16.4+). | Smallest download, but a lower-level API, far fewer users, and character whitelisting is not confirmed. A fallback if tesseract.js turns out too heavy. |
| **Scribe.js** | (fork of tesseract.js) | Tesseract with an improved model and PDF support. | Aimed at documents and PDFs. Files must be served from the same origin. No benefit for short strips. Rejected. |
| **Transformers.js with TrOCR** | — | Transformer models of tens to hundreds of MB, best with WebGPU. | Accurate on hard text, but far too large and slow for scanning card after card on a phone. Rejected. |
| **ocrad.js** | 0.0.1, GPL-3.0, 2022 | Old pure-JavaScript OCR. | Unmaintained, low accuracy, and a GPL license that doesn't fit the app. Rejected. |
| **Browser `TextDetector`** | built in | Shape Detection API. | No library at all, but behind a flag or limited to some platforms in Chrome, and not found in iOS Safari. Only an optional speed-up. |

Decision (developer choice, 2026-11-21): **use tesseract.js** (version 7) as the OCR library of the card scanner.

- Why tesseract.js: it is the most proven and documented option, and it is one dependency with a permissive license (Apache-2.0). Its character whitelist, single-line mode and rectangle options fit the pre-cut strips exactly: digits and letters for the collector line, one line of text for the title. The guide frame in the camera view (D-061) makes the user place those strips where the app cuts them out, which avoids Tesseract's weak point: finding text in a busy photo.
- How it is used:
  - It is loaded with a dynamic `import()` only on `/v2/scan`, so the main bundle doesn't grow.
  - One worker with the English data is created when the scanner opens and reused for every card.
  - Each strip is straightened, enlarged and turned to black and white before it is read.
  - It sits behind one small interface in `src/features/scan/` (for example `readText(image, { characters })`), so the library can be swapped later without touching the camera or confirm code.
- The prototype (above) runs on 30–50 photos of real cards from the collection, covering new and old cards, foils, and normal and poor light, on both phones. It records:
  - how often the set and number are read correctly;
  - how often the title alone is read well enough to find the card;
  - time per strip, first time and later;
  - the download size on first use.
- Package: `tesseract.js` (with its English data) is added to `package.json` when implementation starts.

The other libraries in the table are kept as references. If the prototype shows tesseract.js reads too few cards, even with the guide frame, try them in this order:

1. ppu-paddle-ocr: reported to be better on photos, at the cost of two dependencies and a larger download.
2. tesseract-wasm: the same engine in a smaller build.

Switching would need a new or amended decision and approval for the new dependency.

Research references for this section: npm registry entries for each package (2026-11-21), "PaddleOCR vs Tesseract vs TrOCR: OCR in the Browser" (lofttools.com/blog/on-device-ocr-reviewed, June 2026), the ppu-paddle-ocr README (github.com/PT-Perkasa-Pilar-Utama/ppu-paddle-ocr), the tesseract.js 7.0.0 release notes, the tesseract-wasm README, the Scribe.js README, and "Deterministic OCR in JavaScript: PaddleOCR for Node, Bun, Deno, and the Browser" (dev.to).

## D-063: Scan Identify mode

- Status: Implemented. Archived 2026-11-22.
- Release: v2026.11.3
- Date: 2026-11-21
- Decision: When a card is recognized in Identify mode, the app stops the camera and navigates to `/v2/search?q=<card name>&card=<scryfall id>`. This pushes a normal browser history entry: the search runs for that name and the existing details overlay opens on the recognized printing. If only the name was recognized and the user picked a printing (D-061), that printing's id is used. No scan history is stored.
- Why: It reuses the existing search page and overlay (`?card=` already opens the overlay without replacing the search URL). Back returns to the scanner, and the URL can be shared.
- Alternatives considered: a stored list of recent scans (local or Supabase), alone or in addition. It needs new storage and UI, and was not wanted.
- Consequences:
  - Works signed out. The overlay's favorite, binder and deck actions behave as on search, so they need sign-in.
  - Going back to `/v2/scan` restarts the camera, which asks for permission again only if the browser forgot it.
- Source: "[Scan] Visual card recognition plan"

## D-064: Scan Add mode (rapid addition)

- Status: Implemented
- Release: v2026.11.3
- Date: 2026-11-21
- Decision: The Add mode has a session setup, then a loop of scan → confirm → next card.
  - **Session setup (once):**
    - Target: a binder folder, Loose, or a deck.
    - Type: owned or proxy. Proxy is offered only when the target is a deck, because the data model has no binder proxies.
    - For owned copies, default copy details applied to every card of the session (the fields of the binder copy form except finish, which is chosen per card). Individual copies are edited later in the Binder.
  - **Confirm step (per card):**
    - Shows the recognized printing (image, name, set, collector number), with a way to change the printing.
    - A finish slider with three positions, Non-foil → Foil → Etched foil, which are the finish values of the binder copy form. It starts at Non-foil for each card. It's a native range input (`min=0`, `max=2`, `step=1`) with the three labels visible under it and the current label announced to screen readers (`aria-valuetext`). The slider sets the finish of the copies created, so finish is not one of the session defaults. It's shown only for owned cards, because deck entries (proxies) have no finish.
    - A quantity stepper (default 1), so several copies of the same card take one scan.

    Confirm adds the cards.
  - **What Confirm creates:**
    - Owned into a binder or Loose: new binder copies.
    - Owned into a deck: new physical copies placed in the deck (a `kind='binder'` entry, as the add-copy dialog already does).
    - Proxy into a deck: proxy deck entries.

    The existing binder and deck mutations and cache updates are reused.
  - **After Confirm:** an "Added N × name — Undo" message appears briefly and the scanner resumes at once. Undo deletes exactly the copies or entries just created. To avoid adding the same card twice by accident, the same printing is not offered again until the card has left the frame.
- Why: Choosing target, type and details once, then confirming each card with one tap, is the fastest flow that still prevents wrong additions. Reusing the current data model and mutations means no migration.
- Alternatives considered:
  - Binder proxies (needs a data model change and its own decision).
  - Copy details per card, collapsed or empty (slower, or more editing later).
  - Rescanning each copy instead of a quantity stepper.
  - A session list instead of, or in addition to, the undo message.
- Consequences:
  - Requires sign-in.
  - Several copies in one confirm need several inserts. Whether that happens in one database call or a short loop is decided during implementation, and a partial failure must be reported clearly.
  - Undo must also handle a copy placed in a deck (copy and deck entry).
  - A two-state foil toggle was considered and replaced by the slider, so Etched foil can also be recorded.
- Implementation (2026-11-21): `AddScanner`, `AddSessionSetup`, `AddConfirm` and `useScanAdd` in `src/features/scan/`. Several copies are created one after another in a short loop with the existing mutations (no new database function); the first failure stops the loop and the notice says "Added N of M", with Undo for what was added. Undo deletes deck entries before their copies through the new `deleteDeckCards` mutation in `useDeckManagement`, so no virtual entry is left. The option lists of the copy form moved to `src/features/binder/copyOptions.ts` to be shared. A newer notice replaces an older one, and its Undo with it.
- Source: "[Scan] Visual card recognition plan"

## D-065: Scanner guide for the code only, with a name fallback in the same box

- Status: Implemented (steps 1 and 2). Step 3 (low-light help) was tried on the phone and read cards worse than without it; it is kept on the branch `feature/scan` (commit `4af85a5`; earlier notes called it `2026.11.3a-low-light`, a name that does not exist on `origin`) (flashlight button, sharpest of the still frames, automatic retry after a failed reading) and was not released. Seen in the test: the OCR found many characters that are not on the card. The likely cause is the sharpness measure (Laplacian variance), which also rises with sensor noise, so in poor light it picks the noisiest frame rather than the sharpest; the retries then add more misreadings. If this is tried again, measure sharpness after a light blur, or choose between frames by OCR confidence or by an agreeing reading.
- Release: v2026.11.4
- Date: 2026-11-21
- Decision: Replace D-061's card-shaped guide with one wide box (4:1) in the middle of a 4:3 landscape camera view, 90% of its width. The user fills the box with the card's info line (set code and collector number, bottom left), not the whole card. A small card sketch in the corner shows which part goes in the box. The steady-frame check and the OCR both use only this box.
  1. **Code in the box:** the strip is read as before (D-062 stage 2).
  2. **Name fallback in the same box:** after 2 captures in a row whose code can't be read or found (or with a "Read the name instead" button), the text asks the user to put the card name in the box. The OCR text is matched against the card-name catalog, allowing one wrong letter in five, and `/cards/named` gives the card. In Add mode the printing list then opens at once for the user to pick theirs (D-061, D-062 stage 3); in Identify mode the card opens on its default printing, and the details overlay lists the others. After a found card, the next card starts with the code again.
  3. **Low-light help:** a flashlight button only where the camera reports torch support, and the sharpest of the last few frames before giving up.
- Why:
  - Measured on an iPhone 13 Pro (Test mode, 2026-11-21): with the whole card in a 3:4 view at 4K, the info text gets about 31 px/mm, and the reading succeeds only about half the time in poor light. That is below the target of 75% in low light (90% in normal light, no wrong printings).
  - With only the 28 mm info line across the box, the same 4K video gives about 65–70 px/mm, more than twice the pixels per character.
  - Held this close, the iPhone switches to its macro lens by itself, which looked clearly sharper in the test. A whole card can't fit the frame at that distance.
  - A shorter camera view leaves more of the screen for the instruction and the Add-mode controls.
- Alternatives considered:
  - Keep the card guide and improve the clean-up filters (Sauvola, contrast stretch; benchmark at `/v2/scan-bench`): filters can't recover detail the camera didn't capture. They stay in the benchmark to tune the new strips.
  - Another OCR library (ppu-paddle-ocr, D-062): a new dependency and a larger download. Kept for later if the box isn't enough.
  - A cloud OCR step: cost and a backend. Kept as D-062's optional last fallback.
- Consequences:
  - Changes D-061's guide frame (card outline with title and collector zones) and the D-062 stages that cut strips "at the guide frame's zones": they now cut the box.
  - The user aims at a small part of the card instead of fitting the whole card, and moves the card once more for the name fallback.
  - Saved scan samples get a `guide` field (`"code"`; older files count as `"card"`). The benchmark groups by guide and scales each strip so the text is about 30 px tall.
  - Identify and Add both use `ScanCamera`, so both modes change.
- Source: hotfix "OCR reading is not consistent enough" (branch `2026.11.3a`, 2026-11-21).

## D-066: Read the finish mark and language from the collector line

- Status: Implemented (2026-11-21). Checked on the phone: the mark and the language are read and pre-select the finish and the language in Add mode.
- Release: v2026.11.6
- Date: 2026-11-21
- Decision: Extend `parseCollectorLine` so that, besides the set code and collector number, it returns:
  - **`foilMark`**: `"star"`, `"dot"` or `null` (not read). On modern cards the sign between the set code and the language is a dot (•) on nonfoil cards and a star (★) on foil and other premium cards, for example "FRA • EN" and "FRA ★ EN".
  - **`language`**: the printed two-letter code after that sign (EN, FR, DE, IT, ES, PT, JP or JA, KO, RU, CS, CT, PH), mapped to the app's language names where they exist (`LANGUAGES` in `binder/copyOptions.ts`), otherwise `null`.

  How they are used:
  - **Finish in Add mode (D-064):** the confirm step pre-selects the finish instead of always starting at Non-foil. A dot gives Non-foil. A star gives Foil, or Etched foil when the printing (Scryfall `finishes`) has `etched` but not `foil`. A finish the printing doesn't have is never pre-selected. With no mark read, the confirm step starts at the first finish the printing has. The user still confirms and can change it.
  - **Language in Add mode:** the confirm step has a Language choice for owned copies (the app's languages, or Not set). It starts at the read language when it maps to an app language, marked "(read on the card)", otherwise at the session default. The chosen value is saved on that card's copies.
  - **Lookup:** stays on the English printing (`/cards/:set/:number`). Binder copies already keep the language in their own `language` field, and the English card object always exists.
  - Identify mode (D-063) is unchanged: the card page shows every finish anyway.

  **Etched foil:** no source found shows a separate sign for etched foils in this line. Etched foils are told apart through the printing instead: Scryfall lists the finishes of each printing, and etched versions often have their own collector number. So a star together with the printing's finishes decides between Foil and Etched foil, as above. If samples show a distinct sign, this decision is amended.
- Why:
  - The scanner already reads this line, so the finish and language cost no extra step. They are the two copy fields a user otherwise sets by hand for almost every foreign or foil card.
  - A wrong guess costs little: it is only a pre-selection on a confirm screen.
- Alternatives considered:
  - Detecting foil from the picture (glare, rainbow sheen): unreliable under phone light and needs image analysis.
  - Looking up the localized printing (`/cards/:set/:number/:lang`): gives a different Scryfall id per language, which would split one card into several entries across binders and decks, and not every language has a Scryfall object. Rejected for now.
- Consequences:
  - The OCR character list (`COLLECTOR_CHARACTERS`) gains the dot and star signs and their likely misreads (`*`, `·`), checked with the benchmark so the set code and number don't get worse. If Tesseract can't tell the two apart reliably, `foilMark` stays `null` and only the language is used.
  - The scan-sample truth field accepts an optional finish mark and language ("ltc 277 star en"), so the benchmark can count both.
  - `CardBrowserCard` gains the Scryfall `finishes` list, used by the confirm step.
  - The app's language list has only six languages. Printed codes without a match are ignored until that list grows (a separate change).
- Sources: "How to Identify an Exact MTG Printing" (scanmtg.com/guides/how-to-identify-mtg-printing, star vs dot example), mtg.wiki "Parts of a card" and "Information below the text box" (seen in search results only; the pages refused automated reading), 2026-11-21.

## D-067: Account system: Supabase social sign-in only

- Status: Implemented. Archived 2026-11-22.
- Release: v2026.11.7
- Date: 2026-11-22
- Decision: Accounts use Supabase Auth with two OAuth providers: GitHub and Discord. Google was planned as a third provider and dropped on 2026-11-22 at the developer's request; it is not enabled in Supabase. Anyone can sign up, with no invite or allow-list. Email and password sign-up and sign-in are removed once the existing accounts are linked (D-070). Supabase stays the session issuer, so `auth.uid()`, RLS, `RequireAuth` (D-009) and every user table are unchanged. Keycloak (D-038 to D-040) stays deferred.
- Why: The goals are simplicity, security and no extra cost, using only services already in use (Supabase free, Netlify free, the Keycloak Pikapod). There is no mailbox or domain for sending email. Supabase's built-in mailer delivers only to members of the project team, at about 2 emails an hour, so today's sign-up confirmation emails never reach anyone else. Social sign-in sends no email: the provider confirms the address and handles forgotten passwords. That gives self-service sign-up and recovery for free. The app then stores no passwords, so there are none to leak, guess or reset.
- Users and requirements (answered on 2026-11-22): the developer plus a few people, open self-service sign-up, users must recover access on their own, no personal mailbox may send app email, and users have GitHub or Discord accounts.
- Alternatives considered:
  - Social sign-in plus email/password with "Confirm email" off. No mailbox needed, but password users without a linked social account cannot reset their password themselves. An unconfirmed password account could also be auto-linked to a social account that uses the same email. Rejected in favour of no passwords.
  - The same, plus a new Gmail used only by the app as custom SMTP. Gives full confirmation and reset emails, but adds an account to look after and sends from a `@gmail.com` address. Rejected.
  - Keycloak broker (D-038 to D-040). Keycloak needs its own SMTP for verification and reset, so it doesn't solve email. It adds a second admin console and a client secret, and makes sign-in depend on the shared Pikapod. Kept deferred.
  - Firebase Auth, Clerk or Auth0. They send email from their own domain on free tiers, but each is a new service to subscribe to. Rejected by the no-new-services rule.
  - Custom SMTP through a free email provider (Brevo, Resend, Mailgun). Each needs a verified sender mailbox or an owned domain. Not possible today.
- Consequences:
  - Each user needs a GitHub or Discord account. Someone without one cannot sign up. Google can be added later with a new provider step in D-068 and one entry in `SOCIAL_PROVIDERS`.
  - A user who signs in with two providers that report the same verified email gets one account (Supabase automatic identity linking). Different emails give separate accounts, each with its own data.
  - The provider apps (GitHub OAuth app, Discord application) are free. Their client secrets live only in the Supabase dashboard (D-068).
  - D-004's "Unused auth providers are off" still holds: these three are the providers in use, and Email is turned off at the end of D-070.
  - When implemented, D-008 and D-017 in `DECISIONS_HISTORY.md` get `Superseded by D-067`, and `AGENTS.md` ("App at a glance", Routes) is updated.
  - If the app ever has a domain and a mailbox, email sign-in can come back as a new decision.
- Source: "[Auth] Account management selection"

## D-068: GitHub and Discord provider configuration

- Status: Implemented: GitHub and Discord are enabled in Supabase. Archived 2026-11-22.
- Release: v2026.11.7
- Date: 2026-11-22
- Decision: Register one free OAuth app with each provider, then enable each provider in Supabase with that app's client ID and secret. Every provider app uses Supabase's callback, `https://<project-ref>.supabase.co/auth/v1/callback`, as its only redirect URI. The app's own `/v2/auth/callback` stays in the Supabase redirect allow-list (D-004, D-008).
- Why: Supabase finishes the OAuth exchange and then returns to the app, so the providers only ever see Supabase's address. The secrets never reach the browser, the repo or Netlify.
- Alternatives considered: Also enabling Google (planned, then dropped on 2026-11-22 at the developer's request; its console setup is the heaviest of the three, with a consent screen and publishing step).
- Consequences: Dashboard work only, with no code change. Labels and requirements in the provider consoles change over time, so check each step against the console and the Supabase provider guide when doing it.
- Source: "[Auth] Account management selection"

### Instructions (one provider at a time)

1. Note the Supabase callback URL from Authentication → Sign In / Providers → (provider). It is `https://<project-ref>.supabase.co/auth/v1/callback`.
2. **GitHub**: Settings → Developer settings → OAuth Apps → New. Set Homepage URL to `https://oraclebinder.netlify.app` and the authorization callback URL to the Supabase callback. Generate a client secret.
3. **Discord**: Developer Portal → New Application → OAuth2. Add the Supabase callback as a redirect and copy the client ID and secret.
4. In Supabase, enable each provider and paste its client ID and secret. Copy secrets straight from the provider console into the dashboard, never into a chat, the repo or `.env`.
5. Under Authentication → URL Configuration, confirm that the Site URL is `https://oraclebinder.netlify.app` and that the redirect URLs include the Netlify callback and `http://localhost:5173/**`.

Check: each provider shows as enabled. The sign-in test happens in D-069.

## D-069: App-side social sign-in

- Status: Implemented. Archived 2026-11-22.
- Release: v2026.11.7
- Date: 2026-11-22
- Decision: `/v2/login` shows one button per provider ("Continue with GitHub / Discord"). Each calls `supabase.auth.signInWithOAuth({ provider, options: { redirectTo: getAuthCallbackUrl(nextPath) } })`. The page carries the safe `next` path through to `/v2/auth/callback` exactly as today. `AuthCallbackPage` keeps its logic, and its wording changes from "Email confirmation" to a general sign-in message. The email/password form was removed in D-070 step 4.
- Why: The client already uses `flowType: "pkce"` with `detectSessionInUrl: true` (`src/services/supabaseClient.ts`). The callback page already waits for `AuthProvider` to pick up the session and then follows `getSafeNextPath`. So the OAuth return needs no new route and no new dependency.
- Alternatives considered: A Supabase auth UI package (new dependency, less control). Going straight to Supabase without a login page (loses the provider choice and the `next` handling).
- Consequences:
  - Touches `LoginPage.tsx`, `AuthCallbackPage.tsx` and `AuthPages.css`, so it needs a short plan and approval before coding (AGENTS.md).
  - Provider buttons use the existing tokens and BEM classes. Provider logos are optional, and any logo must follow the provider's brand rules.
  - Check: `npm run typecheck`, `npm run build` and `npm run lint` (against the existing baseline) pass. Then test each provider locally and on Netlify: sign in, return to the `next` page, reload and stay signed in, sign out.
  - Progress (2026-11-22, branch `claude/account-management-selection-85da20`): coded. `npm run typecheck`, `npm run build`, `npm run lint` and `npm run lint:css` pass with no errors; the build keeps the existing >500 kB chunk warning. On 2026-11-22 the developer signed in on `http://localhost:5173` with both GitHub and Discord using their existing app account: both returned through the callback to the app, signed in to that account. The Google button was then removed. Not yet tested: the Netlify site, and reload and sign-out after a social sign-in.
- Source: "[Auth] Account management selection"

## D-070: Moving existing password accounts to social sign-in

- Status: Implemented in the app (steps 1–5). Still open in the Supabase dashboard: turning off the Email provider (step 4). Archived 2026-11-22.
- Release: v2026.11.7
- Date: 2026-11-22
- Decision: Keep each existing email/password account and its data by attaching a social identity to it. Then remove password sign-in from the app and turn off the Email provider in Supabase.
- Why: All user data references `auth.users.id`. Linking keeps that id, so favorites, Binder and Decks need no data migration.
- Alternatives considered: Keeping password sign-in for existing accounts (keeps passwords in the app; rejected). Recreating the accounts (loses their data).
- Consequences: Not every existing account email is known to match an email on GitHub or Discord. A matching account links automatically; a mismatched one needs one of the manual paths below. Until step 4 is done, the old password sign-up stays reachable and its confirmation emails still fail.
- Source: "[Auth] Account management selection"

### Instructions (in order)

1. Ship D-069 with the password form still in place.
2. For each existing account, list its email in Supabase (Authentication → Users) and choose a path:
   - **Email matches a GitHub or Discord account**: the user signs in once with that provider. Supabase links the new identity to the existing user automatically. Check that the user now shows two identities and that their data is still visible. Done on 2026-11-22 for the developer's own account with both GitHub and Discord.
   - **No match**: change the account's email in Supabase to the email of the user's social account, then sign in with that provider. First check whether the dashboard lets you edit a user's email. If it doesn't, ask before choosing another way, because the Admin API needs the secret key and must never run from the app.
   - **Test accounts not worth keeping**: delete them in the dashboard. Their rows in `favorites`, `binders`, `binder_cards`, `decks` and `deck_cards` are removed by the existing `on delete cascade` foreign keys to `auth.users`.
3. Confirm every remaining account has a social identity.
4. Remove the email/password form and the sign-up mode from `LoginPage.tsx` (approval first). Then turn off the Email provider in Supabase.
5. Mark D-008 and D-017 as superseded by D-067 in `DECISIONS_HISTORY.md` and update `AGENTS.md`.

Check: signed-out password sign-up is no longer offered, and every user reaches their existing data through a provider.

Progress (2026-11-22, branch `claude/account-management-selection-85da20`): steps 1–3 done for the developer's account, which is linked to GitHub and Discord. Step 4, code part: the email/password form, the sign-up mode and their styles are removed from `LoginPage.tsx` and `AuthPages.css`. Still open: turning off the Email provider in the Supabase dashboard. Step 5: D-008 and D-017 are marked superseded and `AGENTS.md` is updated.

## D-079: Delete, dispose and remove cards in Binder and Decks, one by one or in bulk

- Status: Implemented (2026-11-23, branch `feature/d-079-card-removal`; migration applied to the linked project; pgTAP 39/39 passed there)
- Release: v2026.11.8
- Date: 2026-11-23
- Requires: D-071 (optimistic Binder and Deck actions), because D-079 changes the same hooks (`useBinderCopies`, `useDeckManagement`) and reuses its helpers in `src/features/optimisticCache.ts`. Met on 2026-11-23: D-071 was merged into `dev` (PR #38), and D-079 is built on `feature/d-079-card-removal` from there.
- Decision: Give Binder and Decks the same three ways to take cards out, each available for one card (in the card's popover) and for a selection (in a shared selection bar). The three actions have different meanings and keep distinct labels everywhere:

  | Action (label) | Where | What happens to the data | Undo |
  | --- | --- | --- | --- |
  | **Delete** | Binder (owned and history views) and Decks | The record is removed from the database. Binder: the `binder_cards` row is deleted; a deck entry linked to it turns virtual (D-034). In the history view this permanently forgets a disposed copy. Decks: the `deck_cards` entry is deleted; for an owned (Binder-kind) entry the physical copy is deleted too, because "delete" means the card is no longer in the collection at all. Proxy and virtual entries only have the entry. | 8 s undo buffer, no confirm dialog (dropped 2026-11-23: Undo covers a mistake); permanent after that |
  | **Dispose** (sold, lost, given away) | Binder and Decks (owned entries only) | The copy keeps its row with `status` set and appears under the Binder history filter, where Restore is available. A linked deck entry stays in the deck as virtual (D-034, existing `remove_or_dispose_binder_copy`). In Decks it applies only to Binder-kind entries; proxy and virtual entries in a selection are left untouched and the notice says how many were skipped. | 8 s undo buffer; later, Restore in the history view |
  | **Remove from deck** | Decks | The deck entry is deleted. An owned copy goes back to the Binder: the action always asks where it goes (a Binder folder or Loose), with no destination preselected; in bulk, one destination applies to all selected copies. Proxy and virtual entries are simply removed, and the question is skipped when the selection holds no owned copy. | 8 s undo buffer |

  Interface, the same on both pages:
  1. **Selection.** Each card tile in a Binder view and in the Decks views (All cards and a selected deck) gets the selection checkbox the Binder already has. Above the grid, a shared `SelectionBar` component shows the count, "Select all shown", "Clear", and the actions that apply to the page: Binder → Move to…, Dispose…, Delete; Binder history view → Delete (the checkbox, hidden there today, is shown); Decks → Remove from deck…, Dispose…, Delete. Without a selection the bar shows only "Select all shown"; the summary, Clear and the actions appear once something is selected. Binder selection stays per card (all of that card's copies in the current view); deck selection is per entry, since the All cards view already shows each entry as its own tile. Choosing individual copies of the same card stays in the popover.
  2. **One card.** The Binder copy popover and `DeckCardPopover` list the same actions per copy or entry, with the same labels and the same 8-second Undo as the bulk bar.
  3. **Feedback.** One notice per action, for example "Disposed 4 copies as sold." or "Removed 3 cards from Burn; 2 copies back to Loose." and an Undo button for 8 seconds. A newer action replaces the notice and sends the older action at once. (Replaced by D-080: notices go to an app-wide stack where every undo notice keeps its own Undo.) Partial failures are not possible because each bulk action is one transaction (see below).

  Database (one migration with rollback and pgTAP, as for D-034):
  - `delete_binder_copies(p_copy_ids uuid[])` and `dispose_binder_copies(p_copy_ids uuid[], p_status text)`: the bulk form of `remove_or_dispose_binder_copy`, all-or-nothing, ownership checked for every id, linked deck entries turned virtual in the same transaction. The single-copy RPC stays and may call the bulk one with one id.
  - Dispose from Decks uses `dispose_binder_copies` with the copy ids of the selected Binder-kind entries; no separate deck function.
  - `remove_deck_entries(p_entry_ids uuid[], p_binder_id uuid)`: deletes the entries and puts each owned copy in `p_binder_id` (null = Loose, chosen explicitly by the user) in the same transaction. Without it the `deck_cards_sync_binder_copy_location` trigger sends the copy to Loose and a second call would be needed to file it, which can leave it half-done.
  - `delete_deck_entries(p_entry_ids uuid[])`: deletes the entries and, for Binder-kind ones, their copies.
  - All `SECURITY INVOKER`, authenticated only, least-privilege grants, as the existing functions.

  Client: the mutations follow the D-071 optimistic pattern (`patchLists`/`restoreLists`, Realtime echo marking of the touched copy ids, refetch in `onSettled`).

  **Undo buffer (added 2026-11-23).** Every D-079 action, one card or bulk, gets an 8-second undo buffer: the screen changes at once, but the request to the database waits 8 seconds. Undo in that time cancels the request, so nothing reaches the database, and the cached lists go back. When the time runs out, the request is sent. `src/features/undoWindow.ts` (`createUndoWindow`, tested in `tests/binder/undoWindow.test.ts`) holds the timer; the page passes the window with the mutation (`deleteCopies`, `disposeCopies`, `removeDeckEntries`, `deleteDeckEntries` accept `undoWindow`), and the mutation awaits it before the request. Undo rejects with `UndoneError`, which the page shows as "Undone." rather than as an error. Open windows are sent early only when the page is closed or left (`pagehide`); a page that is merely hidden (tab switched, phone locked) keeps its Undo. If closing the tab cuts the request off, or a hidden page is frozen and never comes back, the change simply does not happen, which is the safe side for the data. (Changed 2026-11-23: the first version also sent on `visibilitychange` to hidden; in testing, a browser pane that hides itself in the background sent a delete at once and the Undo never showed.) The Realtime echo marks are set when the request is sent, and both lists are refetched after it, because a refetch during the window can bring the old rows back. The two deck actions are not counted in `isPending`, so buttons are not locked for 8 seconds.

  Settled on 2026-11-23:
  - Decks also offer **Dispose** for owned entries (a card sold straight out of a deck); the entry stays as virtual.
  - **Delete** from a deck also deletes the owned copy. Taking a card out of a deck while keeping it is **Remove from deck**, which moves the copy back to the Binder.
  - Remove from deck **asks every time** where the copy goes (a Binder folder or Loose). No default and no remembered previous folder, so no new column.
  - **Delete** is available in the Binder history view too, through the same `delete_binder_copies`.
- Why: Today the Binder can dispose, restore and delete one copy at a time and move copies in bulk, while Decks can only delete a whole deck or change an entry's kind; there is no way to take a card out of a deck back into a folder in one step, and no bulk version of any of this. Three clearly named actions, offered the same way on both pages, match what a collector actually does (throw away a mistaken entry, record a sale, rebuild a deck) without mixing them up.
- Alternatives considered: One "Remove" action with a follow-up question (delete, dispose, or back to the Binder): fewer buttons, but an extra step every time and easy to pick the wrong branch. Delete in Decks removing only the entry (the copy to Loose): rejected, it would make Delete and Remove from deck almost the same. Remove from deck defaulting to Loose or to the copy's previous folder: rejected in favor of asking, so a copy never lands somewhere the user did not choose; the previous folder would also need a new column. Bulk actions as a loop of the existing single-copy calls: no migration, but slower, and a failure halfway leaves a partial result (the reason D-034 used one transaction). Soft delete with a trash bin instead of real deletion: safer, but the history filter already covers "keep a record"; Delete is meant to forget.
- Consequences:
  - A new migration with matching rollback in `supabase/rollback/` and pgTAP tests (ownership, all-or-nothing on a bad id, deck entries turning virtual, copies landing in the chosen folder). It must be applied before the app version that uses it is deployed.
  - `SelectionBar` is a new shared component used by `BinderPage` and `DecksPage`; it reuses `.page__toolbar`/`.page__control` styles from `layout.css` rather than new page-wide rules (D-053 Phase 4a). Tiles in Decks gain the Binder's checkbox, so the checkbox moves to a shared place instead of being copied.
  - The existing single-copy actions in the Binder popover keep working; their labels are aligned with the table.
  - Touches more than two files: built in small steps (migration, hooks, `SelectionBar` on Binder, then Decks, then popovers), each with a plan and approval (AGENTS.md).
- Source: "[Binder & Decks] Delete, dispose and remove"
- Verification (2026-11-23): `supabase/tests/card_removal_test.sql` passed 39 of 39 on the linked project. Docker is not available, so `supabase test db` could not run; the file was run through `supabase db query --remote` in one transaction that installed pgTAP, collected each test's output in a temporary table and ended with a deliberate error, so the extension and all test rows were rolled back (checked afterwards: no pgTAP, no test users, binders or decks). Browser-checked signed in on Binder and Decks (bulk and popover actions, Undo, phone width); actions that really sent requests were tried on throwaway data only.

## D-080: App-wide notification stack

- Status: Implemented (2026-11-23, branch `feature/d-079-card-removal`)
- Release: v2026.11.8
- Date: 2026-11-23
- Related: D-079 (the 8-second undo buffer, `useUndoNotice`, `UndoNotice`)
- Decision: Replace the single notice that each page keeps today (Search, Binder, Decks, Favorites, the deck card popover and scanner Add mode) with one notification collection for the whole app. All of them move to the new stack in the same change.

  | Kind | How long it stays | Actions | Role |
  | --- | --- | --- | --- |
  | **Info** (confirmations such as "Moved 3 copies.") | 5 s | Dismiss | `status` |
  | **Undo** (D-079 delete, dispose, remove; scanner Add mode "Added N × name") | 8 s, the length of its undo window | Undo, Dismiss | `status` |
  | **Error** | Until the user dismisses it | Dismiss | `alert` |

  Behavior:
  1. **One stack for the app.** One provider in the app layout holds the stack, and every page adds to it. Notifications stay visible when the user moves to another page.
  2. **Order.** The newest notification is at the bottom; older ones move up.
  3. **Position.** The stack follows the navigation bar, not the viewport size: while the desktop navbar is shown it is fixed in the bottom-right corner; while the mobile navbar is shown it is fixed at the bottom center, above that bar. It has no breakpoint of its own, so if the navbar's breakpoint changes, the stack follows. (Changed 2026-11-23; the first version used `max-width: 480px`.)
  4. **Each one ends on its own timer.** A notification goes away when its own time runs out.
  5. **Every undo notice keeps its Undo.** Several undo windows can be open at once. Each Undo cancels only its own action, until its own 8 s end. This replaces D-079's rule that a newer action sends the older one at once. Scanner Add mode's Undo follows the same rules.
  6. **After Undo.** The notification's text changes to "Undone." in place, and it then counts as a 5 s info notice.
  7. **Dismiss.** Dismiss removes the notification. On an undo notice it also keeps the action: the request is sent at once instead of after 8 s, as in D-079 today.
  8. **Pause.** While the pointer is over a notification or it has keyboard focus, its countdown pauses. For an undo notice, the undo window pauses too.
  9. **At most 5 visible.** When a 6th arrives, the oldest non-error notification is removed at once. If that one is an undo notice, its action is sent. Errors are pushed out only when all 5 are errors.
- Why: Several commands show a message, and in bulk work several messages often show at once. With one notice per page, a newer message replaces an older one. The older undo action is then forced through, and errors can vanish before anyone reads them.
- Alternatives considered: Clearing the stack when the user changes page (rejected: the stack stays across navigation). Only the newest notice keeping Undo (rejected: each notice keeps its own). Errors disappearing by themselves (rejected: they stay until dismissed). No limit on visible notifications (rejected: the limit is 5). Moving Binder and Decks first and the other pages later (rejected: all pages move together).
- Consequences:
  - `useUndoNotice` and `UndoNotice` (D-079) are replaced by the app-wide provider.
  - Each page's `notice`/`setNotice` and each `.page__notice` block moves to the provider: `CardBrowserPage`, `BinderPage`, `DecksPage`, `FavoritesPage`, `DeckCardPopover` and `AddScanner`.
  - Scanner Add mode's own 8 s timer is removed, and its Undo goes through the stack.
  - `createUndoWindow` needs a pause and resume so that hovering can stop the 8 s window; the tests in `tests/binder/undoWindow.test.ts` grow to cover them.
  - Several undo windows can be open at once. Each one's request is sent separately when its time runs out, and every open window is still sent at once when the page is closed or left (`pagehide`); a page that is merely hidden keeps its Undo (D-079, changed 2026-11-23).
  - Touches more than two files: built in small steps, each with a plan and approval (AGENTS.md).
- Source: "[App] Notification collection"
- Verification (2026-11-23): stack rules tested in `tests/notifications/notificationList.test.ts`, undo-window pause/resume in `tests/binder/undoWindow.test.ts`, overlapping undo windows in `tests/binder/optimisticCache.test.ts`. Browser-checked: order and roles, Undo to "Undone.", 5 s info and 8 s undo timers, hover and focus pause, the limit of 5, placement above the mobile navbar and bottom-right with the desktop navbar, a notice surviving a page change, and two overlapping Undos. The stack uses its own layer, `--z-notifications` (115), above popovers and the card-details overlay and below dialogs. Not tried in the browser: the Search "Sign in" link (needs a signed-out session) and scanner Add mode (needs the camera).

## D-073: Home layout: "Hand of the day"

- Status: Implemented (2026-11-23, branch `feature/d-073-hand-of-the-day`, PR #40)
- Release: v2026.11.8
- Date: 2026-11-22
- Issue: #28
- Decision: Restyle the daily seven-card set on Home so it **looks like a hand of cards** and has the title **"Hand of the day"** (with the day's set name as a subtitle). The cards overlap in a slight fan, as if held, instead of the current grid of tiles. The data stays the same: up to seven cards from the booster-focused set chosen per UTC day (`mulliganSets.ts`, `CardBrowserPage` in mulligan mode).
  - Desktop: a fan of seven overlapping cards; hovering or focusing a card lifts it a little (no transform when `prefers-reduced-motion` is set; `base.css` rule plus the local block AGENTS.md asks for).
  - Phone: a tighter fan or a horizontal row that scrolls, so all seven stay reachable without horizontal page overflow at 390 px.
  - A tap/click still opens the card details overlay. The card action icons (favorite, binder, deck) stay available, for example on the lifted card or in the details.
  - The value dashboard (D-076) sits above the hand for signed-in users.
- Why: The issue asks to "simulate a hand of cards". The cards already form a daily hand; presenting them as one makes the page read as that instead of as a search result.
- Alternatives considered: A Mulligan button that redraws the hand (from the plan document; not asked for now, can be added on top later). A sample hand drawn from one of the user's decks (a different feature, on the Decks page).
- Consequences: Mostly CSS and the Home part of `CardBrowserPage`; tokens only, no new colors, radii or z-index values (`npm run lint:css`). `CardTile` is reused; if the fan needs a variant, add it as a modifier class rather than a copy.
- Source: "[Issues] Decision plan review"
- Implementation (2026-11-23): `CardBrowserPage` in mulligan mode (Home and `/v2/search/random`) shows a "Hand of the day" heading with the set name and renders the cards as an `<ol class="hand">` of `CardTile`s; the filter bar is not shown on the hand (seven cards need no filters). Each card gets `--hand-offset` (distance from the middle card); `CardBrowserPage.css` turns it into a `rotate` and an arc `translate`. Hover or keyboard focus (`:focus-within`) brings a card to the front (local `z-index` inside `isolation: isolate`) and lifts it, so its action icons are reachable; the lift is cancelled under `prefers-reduced-motion`. Card width follows the window (`clamp(6rem, 18vw, var(--card-image-width))`); at 540 px and below the hand is a sideways-scrolling row with a lighter fan. Browser-checked at 1440 px and 390 px (seven cards, no page overflow, click opens the details). The D-076 dashboard slot is not added, because D-076 is not built yet.

## D-074: Cards in other languages in search, Binder and Decks

- Status: Implemented (2026-11-28, branch `feature/d-074-card-languages`, PR #43)
- Release: v2026.11.9
- Date: 2026-11-22
- Issue: #12 (with D-075)
- Decision: Let the user find and manage **non-English printings** of a card.
  - **Search:** a language filter (Scryfall's `lang:` search syntax) in advanced search, and printing lists that include other languages (Scryfall's `include_multilingual` option), so a French printing can be found and opened. Cards show their printed name and text (`printed_name`, `printed_type_line`, `printed_text`) when present, with the English (oracle) text available as well.
  - **Binder:** today a copy stores the English printing's `scryfall_id` plus a free `language` text. To settle in fine-tuning:
    - A. Keep the English id and the language text (no data change; the copy still shows the English image).
    - B. Store the foreign printing's own `scryfall_id` when Scryfall has one, so the copy shows the right image and name; keep `language` as the user's statement and fall back to A when Scryfall has no such printing.
  - **Decks:** deck entries have no language today. With B, a Binder entry follows its copy; proxy/virtual entries could pick a printing in any language.
  - **Scanner:** Add mode already reads the printed language (D-066); with B it could look up that language's printing.
  - Recommendation: B, because it shows the card the user actually owns, and it needs no schema change (a foreign printing is just another Scryfall id).
  - **Settled (2026-11-28):** B. The language lists offer every language Scryfall prints cards in (20, per scryfall.com/docs/api/languages on 2026-11-28), not only the six the app had; the six keep their spelling, so stored copies still match.
- Implementation:
  - **Phase 1, done:** `src/features/cardLanguages.ts` holds the one language list (Scryfall code, app name, printed codes), used by advanced search, the Binder copy form, the scanner's Add mode and `languageNameOf`. Advanced search has a Language select that writes `s_lang` (a Scryfall code; new URL parameter) and adds `lang:<code>` to the Scryfall query; collection search keeps cards whose `lang` matches (a card without `lang` counts as English). `normalizeCard` adds `printedName`, `printedTypeLine` and `printedText` to each face and keeps the English fields; `withTextLanguage` swaps the printed text in, face by face, with English where Scryfall has none. `CardRenderer` takes `textLanguage` (default `printed`). The details overlay shows the printed name and text with a "Show English text" toggle. Its printings list loads every printing in every language once (`include_multilingual=true`, all pages through `fetchScryfallPages`: 100 ms between pages, at most 10 pages of 175, with a note when cut) and shows one pill per language the card has (amended 2026-11-28, replacing a single "other languages" checkbox): a toggle button (`aria-pressed`) with the language code (EN, FR, ZHS, ...), whose tooltip (`title`) and accessible name give the full name and the number of printings. English is selected by default, plus the opened printing's language when it is not English (or the card's first language when it has no English printing; this adaptive default was approved on 2026-11-28); each click adds or removes that language's printings, locally, without a new request. The pure rules are in `card-browser/printingLanguages.ts`. Each foreign printing names its language after its date. Tests: `tests/languages/`, `tests/renderer/printedText.test.ts`, `tests/card-browser/printingLanguages.test.ts`, `tests/services/fetchScryfallPages.test.ts`, and `lang:` cases in the search and scanner tests. Checked in a browser against the live Scryfall API on 2026-11-28 (dev server, Supabase stubbed): `lang:fr` search finds the two French Lightning Bolts; the MSC one opens as "Foudre" with French text and English type line (Scryfall has no `printed_type_line` for it) and switches to English; Language choices checked live the same day (as checkboxes; the pills that replaced them were checked too: codes, tooltips, clicks and both themes): Sol Ring loads its 438 printings over 3 pages, offers 11 languages with English (139) ticked, adding French shows 187 and removing English 48, with no new request; "Foudre" starts with English and French ticked; card images load; no horizontal overflow at 390 px. Many common cards pass 175 printings once all languages are included (Counterspell 227, Shock 195, Sol Ring over 400), which is why all pages are read.
  - **Phase 2, done (2026-11-28):**
    - Binder: a copy added from a non-English printing stores that printing's `scryfall_id` (as before, the tile's id) and its Language field starts at that language (`initialLanguage` on `BinderCopyForm`, set by `AddBinderCopyDialog`); an English printing leaves the field empty, as before. Existing copies are unchanged; moving one to a foreign printing stays a later, optional per-copy action.
    - Decks: no code change. A Binder entry copies its copy's `scryfall_id` in the database functions (`exclusive_deck_copy_storage`), and proxy/virtual entries take the id of the tile they are added from, so a foreign printing anywhere gives a foreign entry.
    - Scanner: with a non-English language read on the collector line, the lookup asks `/cards/:code/:number/:lang` first and falls back to the English printing on a 404 (`scan/printingRoutes.ts`, tested; 100 ms between the two requests; the query key names the first route). In Add mode the Language starts at the language read, else the printing's own language when not English, else the session default; "Change printing" uses the same all-languages loader as the details overlay (`card-browser/useCardPrintings.ts`) and lists the printings in the chosen language (else English; the current printing always stays listed, `printingsInLanguage`), each labelled with its language; changing the Language switches to the same set and number in that language when it is loaded; the title shows the printed name.
    - Checked live on 2026-11-28 in a temporary page on the dev server (removed): `msc/806` read with FR finds "Foudre" (`/fr` 200), with KO falls back to English (`/ko` 404, then 200); the French printing starts the Add and Binder forms at French; "Change printing" lists 13 French, then German, then Korean printings; switching to German selects the German MSC #806 and Add returns its id with language German.
- Why: The collection holds French and other non-English cards (the scanner already detects them), but the app only shows English printings.
- Alternatives considered: A only (simplest, but the binder shows the wrong image). Translating card text in the app (Scryfall already has printed text where it exists).
- Consequences:
  - Scryfall has fewer images and texts for non-English printings; every view needs an English fallback.
  - `normalizeCard.ts` and the renderer types gain the `printed_*` fields; the raw → normalized pipeline is kept.
  - Filters and sorting by name must decide between printed and English names (English stays the default for matching).
  - Existing copies keep working; moving them to foreign ids (option B) is optional and per copy.
- Source: "[Issues] Decision plan review"
- Build (2026-11-28): Accepted (2026-11-28): option B for the Binder; all of Scryfall's languages. Built on `feature/d-074-card-languages`: phase 1 (search and card details) and phase 2 (Binder, Decks, Scanner) done; one pull request into `dev` for the whole decision.

## D-075: App interface in several languages, with a user menu

- Status: Implemented (2026-11-28, branch `docs/d-075-user-menu`, PR #46)
- Release: v2026.11.9
- Date: 2026-11-22 (revised 2026-11-28)
- Issue: #12 (with D-074)
- Decision: Make the app's own text (buttons, labels, messages, page titles) translatable, and gather the personal settings on one **user preferences page** reached from a new last item in the navbar. Card data is not translated by this decision (that is D-074).
  - **Languages at first:** English, French, Dutch and German. The first visit follows the browser's language when it is one of them, otherwise English. `<html lang>` follows the chosen language. Numbers, dates and prices use the browser's `Intl` formatting for the chosen language.
  - **Translation library (option A):** `i18next` with `react-i18next` (new dependencies; exact packages and versions confirmed when building, per AGENTS.md). One file per language and area under `src/locales/<lang>/` (e.g. `common.json`, `binder.json`), loaded with the page code so a language costs nothing until used. The library provides plurals, interpolation (`{{count}} cards`) and fallback to English for a missing key.
  - **Custom wording:** certain words and idioms are not translated literally but chosen once per language, in a `glossary.json` per language (game terms such as Binder, Deck, Proxy, Mulligan, "Hand of the day", and fixed phrases). Other strings refer to them by nesting (`"addTo": "Add to $t(glossary:binder)"`), so one change in the glossary updates every sentence that uses the word. A glossary entry may keep the English word on purpose (e.g. "Mulligan" in every language).
  - **User menu:**
    - A new **user preferences icon** (`UserIcon`, an inline SVG React component in `src/assets/icons/navigation/` like the other navbar icons), the last item of both navbars, linking to a new route **`/v2/preferences`** (lazy-loaded like the other pages, preloaded on hover/focus, D-071).
    - The page is public and holds: the **language selection**; the **theme selector** (the existing `NavThemeToggle` control, moved here); **Log out** (the existing `LogoutIcon` action) when signed in; and, when signed out, the **sign-in component** (the GitHub and Discord buttons of `LoginPage`, extracted so `/v2/login` and this page share it; a first sign-in creates the account, D-067).
    - The theme toggle and Logout are **removed from the navbar**. The navbar then has seven items (Home, Search, Scan, Favorites, Binder, Decks, Preferences) whether signed in or not, so both bars are resized for a fixed seven-item row: on the mobile bar, items share the width evenly with the 1.9 rem minimum kept, checked at 390 px and 320 px; on the desktop bar the item spacing is retuned for seven items between 861 and 1040 px.
  - **Preferences remembered per account:** language and theme are saved for the signed-in user in Supabase, so another device signed in to the same account gets the same choices.
    - New table `user_preferences` (`user_id` primary key referencing `auth.users`, `language` limited to the supported codes, `theme` `dark`/`light`, `updated_at`), with least-privilege grants, RLS (a user reads and writes only their own row), pgTAP tests and a rollback file in `supabase/rollback/`.
    - On the device, both choices are also kept in `localStorage`, so the first screen uses them before the account is loaded, and a signed-out visitor keeps them too.
    - At sign-in: if the account has saved preferences they win and replace the device's; if not, the device's current choices are saved to the account. A change made while signed in is written to both. Realtime is not needed: another device picks the change up at its next load or sign-in.
    - The theme is no longer reset to dark on each page load (this replaces the "defaults to dark, not persisted" behavior in AGENTS.md): the remembered theme applies, dark when there is none.
- Why: The issue title is French ("Versions autres langues"); French-, Dutch- and German-speaking users should be able to use the app in their language. A library avoids hand-made plurals and interpolation, and the glossary keeps game vocabulary consistent and deliberate instead of literal. One preferences page frees navbar space and gives the settings, and signing in, a single obvious place; saving them per account makes them follow the user.
- Alternatives considered: Option B, a small own `ThemeContext`-style translation context (no dependency, but plurals and interpolation hand-made). Browser auto-translation (unreliable for card terms, breaks on dynamic content). Translating only some pages (mixed-language UI). A dropdown menu from the navbar icon instead of a page (less room for the sign-in buttons and for future settings). Preferences on the device only (simpler, no migration, but not shared across devices).
- Consequences:
  - Every user-facing string moves into translation files: a large but mechanical change, done page by page; new text must be added in all four languages from then on, and AGENTS.md conventions get a rule for it (including when to use the glossary).
  - Public contract: the new route `/v2/preferences`; the new `user_preferences` table, its grants and RLS (the release that ships it needs the migration applied first); two new `localStorage` keys (language and theme).
  - New dependencies `i18next` and `react-i18next` (approval when building).
  - The navbar no longer shows Logout or the theme toggle; signing out and switching theme take one more tap, through Preferences.
  - `/v2/login` stays (the auth callback and "Sign in" links in notifications use it) and shares the sign-in component with the preferences page.
- Source: "[Issues] Decision plan review"; revised in "[Issues] D-075 user menu" (2026-11-28)
- Build (2026-11-28): Accepted (2026-11-28) and built on `docs/d-075-user-menu`: phase 1 (user menu, `/v2/preferences`, navbar), phase 2 (preferences on the device and per account: `localStorage` keys `oracle-binder.theme` and `oracle-binder.language`, migration `20261128142627_user_preferences` with pgTAP test and rollback, `PreferencesSync`) and phase 3 (i18next translations in English, French, Dutch and German: 3a setup, glossary and language choice; 3b search, cards, filters, favorites, renderer; 3c Binder and Decks; 3d scanner). Migration applied to the linked project on 2026-11-28; its pgTAP test `supabase/tests/user_preferences_rls_test.sql` passed there (20/20) the same day, run with `npx supabase db query --remote --file …` in a rolled-back transaction (the test enables pgTAP inside that transaction). The development-only scanner Test mode, debug panel and benchmark stay English.

## D-076: Collection value dashboard on Home, Binder and Decks

- Status: Implemented (2026-11-28, branch `feature/d-076-value-dashboard`, PR #49)
- Release: v2026.11.10
- Date: 2026-11-22
- Issue: #29 (with D-077, D-078)
- Decision: Show the **current value** of the user's cards, using the Scryfall EUR prices the app already receives, split into three figures: **owned**, **proxies** and **virtual**.
  - **Home:** a small dashboard **above the hand of the day** (D-073), for signed-in users only: the three totals for the whole collection (owned Binder copies including Loose and deck copies; proxy deck entries; virtual deck entries).
  - **Binder list:** under each binder cover (and Loose), the same dashboard for that binder's cards. Binders hold only owned copies, so it shows the owned value; the layout stays the same so the lists look alike.
  - **Deck list:** under each deck cover, the three figures for that deck's entries.
  - Prices: a foil or etched copy uses `eur_foil` (falling back to `eur`), a non-foil copy `eur`. Cards without a EUR price are counted and shown as "n without price", not as 0 €. Disposed copies and favorites are not counted.
- Why: Issue #29 asks for value at every level, with Home as the summary. Scryfall prices are already in every card the app loads, so a first version needs no new data source and no database change.
- Alternatives considered: One total instead of three (mixes cards owned with cards not owned). Including purchase price and profit/loss (useful, possible next step; not asked for now). Waiting for better prices (D-077) before showing anything.
- Consequences:
  - Home needs the whole collection hydrated from Scryfall. It must load in the background after Home is visible (D-071), using the cached batch requests (`useScryfallCardsForIds`), and show a placeholder until then.
  - Scryfall's prices are a daily reference, not a market quote; the dashboard labels them as "Scryfall price (EUR)" with the date. D-077 may replace the source.
  - The binder/deck covers and Home get a new shared component (e.g. `ValueSummary`).
- Implementation (2026-11-28): `src/features/value/`. `collectionValue.ts` holds the pure rules (tested in `tests/value/collectionValue.test.ts`): `priceOf(card, finish)` (Foil and Etched foil use `eur_foil`, then `eur`; others `eur`; Scryfall has no EUR etched price) and `summarizeValue(copies, entries, cardsById)`, which counts owned copies (status `owned`) as owned, proxy and virtual entries apart, skips deck entries of kind `binder` (their copy is already owned), counts cards without a price as "n without price" and rounds totals to cents. `ValueSummary` shows the three figures (a figure with no priced card shows "—"); `compact` under covers, `ownedOnly` for binders (proxies and virtual "—"). Home: `HomeValueDashboard` above the hand heading (mulligan mode, signed in), fed with the copies and deck entries `CardBrowserPage` already loads; it hydrates their printings (`useScryfallCardsForIds`, source `collection-value`) only once `isBackgroundReady` is true, read from `App`'s outlet context (`src/app/backgroundReady.ts`, `useAppOutlet`). Binder list: each binder and Loose show their unallocated owned copies' value from the cards the page already hydrates. Deck list: each deck's entries, its Binder entries valued through their copy's finish. The date in "Scryfall price (EUR) · date" is when the app fetched the prices (`dataUpdatedAt`): Scryfall card objects carry no price date. Texts in `common.json` (`value.*`). Browser-checked signed in on 28 Nov 2026 (dev server, 560 px and 1280 px): Home, the binder list and the deck list agree (binders plus decks give Home's owned total and its "without price" count; the decks' proxies and virtual give Home's), no page overflow, no console errors. That check found that on small screens `useBackgroundReady` (D-071) never turned true: the carousel's side cards (D-081) sit outside the window, their lazy images never load, the image check counted them as on screen (it checked only top and bottom), and each 15 s time limit restarted the wait. Fixed in `src/hooks/useBackgroundReady.ts`: the check also tests left and right, and reaching the time limit counts as settled. This also lets the D-071 background work (card-name catalog, page preloads) run on small-screen Home again.
- Source: "[Issues] Decision plan review"

## D-081: Hand of the day on small screens: carousel or spotlight, chosen in the preferences

- Status: Implemented (2026-11-28, branch `bug/hand-of-the-day-mobile`, PR #48)
- Release: v2026.11.10
- Date: 2026-11-28
- Decision: At **860 px and below**, the mobile/desktop breakpoint where the navbar moves to the bottom (previously 540 px), the hand of the day (D-073) is no longer a sideways-scrolling fan that showed only the first two cards. It uses one of two layouts, which the user picks on the preferences page ("Hand of the day on small screens"):
  - **Carousel (default):** the cards scroll sideways and snap to the middle; the middle card is on top, its neighbours peek out smaller and tilted, the edges fade, and dots plus "4 / 7 · name" show the position. Tapping a neighbour brings it to the middle; tapping the middle card opens the details overlay.
  - **Spotlight:** one large card with its action icons, previous/next buttons and swipe; below it, the whole hand as a small fan that works as an index (tap, or slide a finger along it).
  - Above 860 px (desktop navbar) the desktop fan (D-073) is unchanged.
  - The choice is remembered like the theme and language (D-075): on the device (`oracle-binder.hand-layout`) and, when signed in, in the new column `user_preferences.hand_layout` (`carousel` | `spotlight`, default `carousel`).
- Why: On a phone the fan showed two cards, did not show that more cards were off-screen, and the only way to bring a card on top was the details overlay. Mobile carousel guidance (NN/g, Baymard, Smashing Magazine) says cut-off neighbours are the strongest "more this way" cue, with dots as a supporting cue that works up to about 7–8 items; card games on phones enlarge one card from a compact hand.
- Alternatives considered: Three mock-ups were tried in the dev server on the branch: **A · compact fan** (all seven cards fit, tap to raise and enlarge one; dropped), **B · carousel** and **C · spotlight** (both kept, B as default).
- Consequences:
  - Supabase migration `20261128192010_hand_layout` (rollback in `supabase/rollback/`) adds the column, its check and a column-level `update (hand_layout)` grant. It is additive (not `### Breaking`), but it **must be applied before the app is deployed**: `PreferencesSync` selects and upserts `hand_layout`, so without the column the account sync of theme and language stops too (the device copies keep working).
  - New public-contract item: the `oracle-binder.hand-layout` localStorage key.
  - New translations in `preferences` and `cards` (four languages).

## D-078: Price history pop-up for one printing (static files from mtg-price-history)

- Status: Implemented (2026-12-06, branch `feature/d-078-price-history`)
- Release: v2026.12.0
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
- Release: v2026.12.0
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
- Release: v2026.12.0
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

## D-084: Security headers with a Content-Security-Policy

- Status: Implemented (2026-12-12, enforced; PR #53)
- Release: v2026.12.1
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

- Status: Implemented (2026-12-12, PR #53)
- Release: v2026.12.1
- Migration: `20261212145611_value_checks` is applied to the linked (production) project, checked with `supabase migration list` on 2026-12-13 before the release.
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

- Status: Implemented (2026-12-12, PR #53)
- Release: v2026.12.1
- Date: 2026-12-12
- Decision: Add a job to `.github/workflows/pr-checks.yml` that runs `supabase start`, `supabase db reset` and `supabase test db` with the pinned `supabase` CLI devDependency (GitHub runners have Docker).
- Why: `supabase/tests/` holds pgTAP RLS tests, but no workflow runs them, so a migration can break a policy without CI noticing. D-085 adds more tests.
- Alternatives considered: Keep running them by hand (the current state).
- Consequences: Pull requests take longer (the Supabase containers start on every run). The job needs no secret, because it uses a local database only.
  - Implemented on 2026-12-12 (`feature/hardening`): a `database` job in `pr-checks.yml`, beside the existing `checks` job (same triggers), runs `npx supabase start` without the services the tests do not use (Studio, Realtime, Storage, edge functions and the like), then `npx supabase test db`, and always `supabase stop --no-backup`. `supabase db reset` is left out: on a fresh runner `start` already applies every migration to an empty database, so a reset would only restart it.
  - Two older test files never passed to the end: `binder_rls_test.sql` (1 call) and `decks_rls_test.sql` (6 calls) used `is_null(...)`, which pgTAP does not have, so each stopped at the first call. They now use `is(value, null, description)`. Run the way the job runs it, on a wiped local database, the suite passes: 9 files, 231 tests. First run on GitHub on 2026-12-12, on pull request #53: the `database` job passed in 1 min 20 s (9 files, 231 tests), beside the 28 s `checks` job.
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-087: Check the production Supabase auth settings

- Status: Implemented (2026-12-12, PR #53); development redirect entries need `**` (see below)
- Release: v2026.12.1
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

- Status: Implemented (2026-12-12, PR #53)
- Release: v2026.12.1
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

- Status: Implemented (2026-12-12, PR #54); error reporting deferred (open entry D-089 in DECISIONS.md)
- Release: v2026.12.1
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

- Status: Implemented (step 1, 2026-12-12, PR #55); step 2 rejected (2026-12-13)
- Release: v2026.12.1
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

- Status: Implemented (2026-12-12, PR #56); step 2 decided: keep `optimisticCache.ts`, refetch after a failure
- Release: v2026.12.1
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

- Status: Implemented (step 1, 2026-12-12, PR #57); step 2 deferred (open entry D-092 in DECISIONS.md)
- Release: v2026.12.1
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

- Status: Implemented (step 1, 2026-12-12, PR #58); step 2 rejected (2026-12-12)
- Release: v2026.12.1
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

- Status: Rejected (2026-12-12, PR #59)
- Release: v2026.12.1
- Date: 2026-12-12
- Decision: Replace the 10–12 `case when p_copy_changes ? 'field'` blocks per update RPC with `jsonb_populate_record(v_copy, p_copy_changes)`, which merges only the keys present.
- Why: About 150 fewer SQL lines, and a new column no longer needs a new `case` block.
- Alternatives considered: Keep the ladders (chosen).
- Rejected (2026-12-12): Only one live function has the ladder, `move_binder_copy_to_location` (11 blocks, about 55 lines, latest body in `20261212145611_value_checks.sql`); the other copies are in older migrations and cannot change, so the saving is about 45 lines, not 150. A new migration would repeat the whole function and its rollback the current body, so the repo would grow. A new column would still need an entry in the list of allowed keys (which must stay, so `id`, `user_id` and `scryfall_id` can never be changed this way) and in the `update … set` list. The rewrite would be a production migration with new pgTAP edge cases (`jsonb_populate_record` conversions) and no bug behind it. Reconsider if copy columns change often or more update RPCs with the same pattern appear.
- Consequences (had it been chosen): A migration that replaces the functions, with a rollback that restores the old bodies, and pgTAP tests showing that unknown or forbidden keys are still ignored (grants and D-085 checks still apply).
- Source: "[Review] Code review of 8 Dec 2026" (`docs/reviews/2026-12-08-code-review.md`)

## D-095: Dialogs and popovers from the platform or a library

- Status: Implemented (step 1, 2026-12-12, PR #60); step 2 rejected (2026-12-13, D-096 step 6)
- Release: v2026.12.1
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

- Status: Implemented (2026-12-13, steps 1 to 6, PR #61)
- Release: v2026.12.1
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

- Status: Implemented (2026-12-13, PR #63)
- Release: v2026.12.1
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
