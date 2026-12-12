# Oracle's Binder code review

Review of [elk153/oracle_binder](https://github.com/elk153/oracle_binder), latest commit on the default branch, 8 December 2026. About 24,000 lines in `src/`, `supabase/` and `tests/`.

## Outcome (12 Dec 2026)

This review was turned into decisions D-084 to D-098 in [DECISIONS.md](../../DECISIONS.md), which are now the source of truth. The hardening decisions (D-084 to D-088) and the quick fixes for issues 1, 2, 3 and 7 (step 1 of D-090 to D-093) are decided. The library replacements and the remaining simplifications (D-089, D-090 to D-093 step 2, D-094 to D-098) are still being evaluated. Issue 8 (`theme-toggle.diff`) was fixed by deleting the file.

## Summary

The codebase is in good shape. The database security model is careful, the code is typed, and every automated check passes. The main gaps are missing browser security headers, loose data validation in the database, and several pieces of hand-written plumbing that existing libraries could replace.

| Check | Result |
| --- | --- |
| Typecheck (`tsc`) | Pass, 0 errors |
| ESLint and stylelint | Pass, 0 warnings |
| Unit tests (`node:test`) | 217 pass, 1 skipped, 0 fail |
| Production build | Pass, but the main JS chunk is 947 kB (275 kB gzip) |
| `npm audit` (runtime deps) | 0 known vulnerabilities |
| Secrets in the repo | None found (no service-role or secret keys) |

What is already done well:

- Row-level security is on for every table, grants are column-scoped, and every RPC is `security invoker` with `search_path = ''`.
- Sign-in uses OAuth with PKCE, and the post-login redirect is checked against an allow-list (`authRedirect.ts`).
- The Scryfall query builder escapes user text, and URL filters are parsed as fixed lists with nuqs.
- Dev-only pages (scan bench, devtools) are excluded from production builds.

Top three priorities:

1. Add security headers, starting with a Content-Security-Policy.
2. Add CHECK constraints and length limits for free-text columns.
3. Fix the optimistic-update rollback that can undo another action's change.

## Issues found

No critical bugs turned up. These are the issues worth fixing, most important first. **Confirmed** means the code path was traced. **Likely** means it follows from library behaviour but was not run against a live database.

1. **A failed action can undo another action's change** (Confirmed).
   `addCopy`, `updateCopy`, `moveCopies` and the other single mutations in `src/features/binder/useBinderCopies.ts` (lines 157, 215, 248, 290, 402, 471) roll back to a snapshot of the *whole list* taken before they started. `useDeckManagement.ts` and `useBinders.ts` follow the same pattern. Here is how it goes wrong:
   - action B succeeds while action A is still pending;
   - A then fails and restores its snapshot, which removes B's change from the screen;
   - B's Realtime echo is skipped because it counts as a local change, so the screen stays wrong until the next refetch.

   The bulk actions already avoid this with row-level `restoreRows`. Use `restoreRows` in the single mutations too, or invalidate the list in `onError`.

2. **Realtime channel name collisions** (Likely).
   `src/hooks/useRealtimeInvalidation.ts:40` gives every channel a fixed name, `invalidate-<table>-<userId>`. With supabase-js 2.x, `channel()` returns the existing channel when the name matches, and `removeChannel` is async. A quick unmount and remount can reuse a channel that is still closing. That happens under React StrictMode in dev, or when two hooks mount at once. The result can be the error *"cannot add postgres_changes callbacks after subscribe()"* or lost events. Fix: add a unique suffix such as `crypto.randomUUID()` to the channel name.

3. **Undo-window requests on tab close are probably lost** (Likely).
   On `pagehide`, `src/features/undoWindow.ts` sends any pending requests, but the fetch starts only after an awaited promise and has no `keepalive`. Browsers usually cancel it while the page unloads. The comment says the action is sent when the tab closes, but it is usually dropped. See the database-side undo idea under Simplification.

4. **`status` is free text** (Confirmed).
   `move_binder_copy_to_location` accepts any `status` from its JSON argument. A stray value such as `"Owned"` would never match the many `status = 'owned'` checks in policies and triggers.

5. **Debug logging in production** (Confirmed).
   `console.log` prints every Scryfall request and response. You can find these in `createApiClient.ts`, `useFetchUrl.ts`, `usePreFetchUrl.ts` and `PersistenceProvider.tsx`.

6. **Main bundle grew** (Confirmed).
   The main chunk went from 807 kB (the baseline in `docs/perf/d-071-measurements.md`) to 947 kB, and the build now warns about it.

7. **Scryfall rate limit** (Likely).
   The 100 ms gap only applies within one call. Parallel hooks can go past Scryfall's limit of 10 requests per second, and a 429 response is not retried with back-off.

8. **Stray file** (Confirmed). `theme-toggle.diff` sits at the repository root.

## Hardening recommendations

### How the layers fit together

Each layer protects against a different threat, and none of them is enough alone:

| Layer | What it stops | What it does not stop |
| --- | --- | --- |
| Database (RLS, CHECK constraints, length limits) | Writing other users' rows; bad or oversized values, whatever sends the request | Nothing in the browser |
| App rendering (React) | Stored text running as code when it is displayed | Bad data getting into the database |
| Security headers (CSP) | Injected scripts running, the site being framed, loading from untrusted sources | Requests that skip the site and call the API directly |

Points that affect this app in particular:

- **The publishable key is public by design.** It ships in the JavaScript bundle, so anyone can call the Supabase API directly with it, without going through the site. Supabase's redirect URLs only control where users land after signing in. They do not limit who can call the API. Row-level security is what protects the data, and it is set up well here. RLS decides *who* may write a row, not *what* goes in it, which is why the CHECK constraints and length limits below are still needed.
- **Why cell content matters.** A malicious value stored in a cell can harm the app in three ways:
  - stored cross-site scripting, if the text is ever rendered as HTML;
  - oversized values (megabytes in `notes`), which bloat the database and slow or crash the page;
  - unexpected values (an unknown `status`), which break code that assumes a fixed set.

  Today each user only sees their own rows, so the risk mostly falls on the person who stored the value. It becomes serious as soon as anything is shared, for example public binders or deck lists.
- **React already escapes text.** Anything rendered inside `{...}` is shown as text, so a note containing `<script>` just shows those characters. The risk is limited to the escape hatches. Checked in this review:

  | Escape hatch | Status in this codebase |
  | --- | --- |
  | `dangerouslySetInnerHTML` / `innerHTML` | Not used |
  | User data in `href` (a `javascript:` URL can still run) | Not used: no `href={...}` built from data |
  | Markdown or rich-text renderer | None installed |
  | `<img src>` | Only Scryfall image URLs, camera captures and canvas data |

  Keep it this way. If any of these is added later, for example notes in Markdown or a link field, sanitise the value (**DOMPurify** for HTML) and allow only `http:` and `https:` URLs. An ESLint rule such as `react/no-danger` makes the first one visible in review.
- **The headers are not secret.** `public/_headers` is read by Netlify at deploy time and sent as response headers. Every browser receives them and anyone can read them in dev tools, and that is expected. A CSP tells the browser what it may load; it hides nothing. Never put keys or passwords in it.
- **Allowed domains cannot be faked.** The browser checks the real domain over HTTPS. An attacker cannot pass for `api.scryfall.com` or your Supabase domain without a valid certificate for it.

### Browser and hosting

The site sends no security headers: there is no `public/_headers` and no `netlify.toml`. Add a `public/_headers` file, which Netlify picks up automatically:

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.scryfall.io https://svgs.scryfall.io; connect-src 'self' https://api.scryfall.com https://<project>.supabase.co wss://<project>.supabase.co; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(self), microphone=(), geolocation=()
```

- Start the policy as `Content-Security-Policy-Report-Only`, check the console on every page (scanner included), then enforce it.
- The OCR scanner loads Tesseract's engine and language data from jsDelivr at run time. Self-host those files under `public/` (the `workerPath`, `corePath` and `langPath` options) so the CSP doesn't have to allow a third-party CDN that runs code.
- Check that the font and image hosts you actually use are listed in the policy.

### Database (Supabase)

- **Constrain closed sets.** Add CHECK constraints, or Postgres enums, for `binder_cards.status`, `condition`, `finish`, `language`, `acquisition_type` and `acquisition_format`. Enums also turn the generated TypeScript types from `string` into unions, which catches typos at compile time.
- **Limit text length.** `notes`, `location`, `binders.name` and `decks.name/notes` have no upper bound, so any signed-in user can store megabytes per row. Add a limit such as `check (length(notes) <= 2000)`.
- **Limit array sizes in RPCs.** `delete_binder_copies`, `dispose_binder_copies`, `remove_deck_entries` and `delete_deck_entries` accept arrays of any size. Cap them, for example at 1,000 ids.
- **Validate status in `move_binder_copy_to_location`** against the allowed list, the same way `dispose_binder_copies` does.
- **Run the pgTAP tests in CI.** There are 8 good RLS test files in `supabase/tests/`, but `pr-checks.yml` never runs them. Add a job that runs `supabase start`, `supabase db reset` and `supabase test db`. GitHub runners have Docker.
- **Tidy the grants.** `grant execute ... sync_binder_copy_deck_location() to authenticated` isn't needed for a trigger function. Remove it.
- **Check production auth settings in the dashboard.** `config.toml` only covers local development. In production, check the redirect allow-list (callback URL only), rate limits, and that email sign-up stays off.

### Client

- **Remove `console.log`**, and turn on ESLint's `no-console` rule (allowing `warn` and `error`) so it stays out.
- **Check `next_page` URLs** before following them. `fetchScryfallPages` follows whatever URL the response gives. Confirm that it starts with `https://api.scryfall.com/`.
- **Clear the cache on sign-out.** On `SIGNED_OUT`, only `["favorites"]` is removed. Clear `binderCopies`, `deckCards`, `binders` and `decks` too, or call `queryClient.clear()`, so the next person on a shared device doesn't see the last user's collection.
- **Set a `buster` on the persisted Query cache** (`PersistQueryClientProvider`) and bump it on each release. Otherwise a change in the shape of Scryfall data can bring back an old cache that no longer fits the code.
- **Add an error-reporting service** (Sentry has a free tier) so production errors are visible.
- **Add Dependabot or Renovate** for dependency updates, plus `npm audit` in CI.

## Simplification: libraries and approaches

### Current stack, which stays

The app's state is already built on **TanStack Query** (server data, caching, optimistic updates, persisted cache) and **nuqs** (search filters in the URL). Both are good choices and are used well, so none of the suggestions below replace them. The new libraries fill gaps *underneath* or *beside* them:

```
Components
  └─ TanStack Query hooks (keep)        nuqs URL state (keep)
       └─ queryFn → one Scryfall client (new: ky + p-throttle + Valibot)
       └─ queryFn → Supabase client + Postgres RPCs (keep; add soft-delete RPCs)
```

What each suggestion would simplify:

- **One Scryfall client under the query functions.** Today four helpers each do their own fetch, error handling and type checks. One client puts retries, throttling (Scryfall allows about 10 requests per second) and validation in one place, so a fix there covers every call.
  - **ky** gives the request wrapper, timeouts and JSON errors.
  - **p-throttle** gives one shared queue for all Scryfall calls.
  - **Valibot** schemas replace the manual `isRecord` checks, and the TypeScript types are inferred from them.
  - For retries, you can use TanStack Query's own `retry` and `retryDelay` options rather than ky's, so there is only one retry policy. Retry on 429 and 5xx only, and wait longer each time.
- **Optimistic updates with TanStack Query's own tools.** Most of `optimisticCache.ts` could go if mutations used `invalidateQueries` in `onSettled`, or TanStack Query v5's variables-based optimistic UI (`useMutationState`). This is also the fix for issue 1, where a failed action rolls back another action's change.
- **Undo in the database.** A soft-delete column (`deleted_at`) and a Postgres function called as an RPC replace the 8-second client-side wait. No new library is needed. The delete happens at once, Undo clears the column, and nothing is lost when the tab closes (issue 3). A scheduled `pg_cron` job purges old rows.
- **Native `<dialog>`.** `showModal()` gives focus trapping, Escape to close and an inert background, so the four hand-written focus traps can go. If you'd rather use a component, **Radix UI Dialog** and **Popover** (or **React Aria**) are well-tested options that also handle popover positioning.

### Summary table

These are ordered by how much code they would remove or how many bugs they would prevent.

| Area | Today | Suggestion | Gain |
| --- | --- | --- | --- |
| Scryfall HTTP | Four hand-rolled fetch wrappers (`createApiClient`, `useFetchUrl`, `fetchScryfallPages`, `fetchScryfallCards`), each with its own error handling and type guards | One small client built on **ky** or **ofetch**, which give retry on 429 with back-off, timeouts and JSON errors | Less code, and fixes the rate-limit issue |
| Rate limiting | A 100 ms sleep inside each function | One shared queue with **p-throttle** or **p-limit** (10 per second) that every Scryfall call goes through | Correct under parallel loads |
| Runtime validation | Manual `isRecord` / `Array.isArray` checks | **Valibot** (small) or **Zod** schemas for Scryfall cards and RPC results; types are inferred from the schemas | Removes guards and catches API changes early |
| Optimistic updates | Custom `optimisticCache.ts` (211 lines) with snapshots | TanStack Query v5's **variables-based optimistic UI** (`useMutationState`), or simply `invalidateQueries` in `onSettled` | Fixes issue 1 and removes most of the helper |
| Undo window | Client-side 8 s delay, with requests lost when the tab closes | **Soft delete** in the database: a `deleted_at` / `disposed_at` column, Undo clears it, and a scheduled job (`pg_cron`) purges old rows | Simpler, and nothing is lost when the tab closes |
| RPC update ladders | 10–12 `case when p_copy_changes ? 'field'` blocks per function | `jsonb_populate_record(v_copy, p_copy_changes)` merges only the keys present, in one line | About 150 fewer SQL lines |
| Dialogs | Hand-written focus trap and Escape handling in 4 dialogs (`BinderFormDialog`, `AddBinderCopyDialog`, `PriceHistoryDialog`, `CardDetailsOverlay`) | Native `<dialog>` with `showModal()`, which gives a focus trap, Escape and an inert background for free; or **React Aria** / **Radix** for popovers | Less code and better accessibility |
| Forms | Large manual forms (`AdvancedSearchForm` 616 lines, `BinderCopyForm` 302) | **TanStack Form** or **React Hook Form** with the same Valibot schemas | Shared validation, less state code |
| Realtime | One channel per table per hook | One channel per user that listens to all tables and invalidates the matching query key | Fewer sockets, fixes issue 2 |
| Bundle size | 947 kB main chunk | Run **rollup-plugin-visualizer** to find what grew, then lazy-load it | Faster first load |
| Tests | `node:test` for pure logic only | Add **Vitest** + **Testing Library** for hooks and components, and keep pgTAP for the database | Covers the UI logic that has no tests today |

What not to change: the scanner's image maths, the nuqs URL state, the Scryfall query builder and the card renderer are well-structured and tested, and swapping them for libraries would not simplify them.

## Suggested order of work

1. Add `public/_headers` in report-only mode, then enforce it. (About an hour.)
2. Write one migration with the CHECK constraints, text limits and the RPC status check, plus pgTAP tests for them.
3. Add the pgTAP job to CI.
4. Fix the rollback issue (use `restoreRows` or invalidate on error) and the Realtime channel names.
5. Remove `console.log` and turn on `no-console`; clear all user caches on sign-out.
6. Build the single Scryfall client (ky + p-throttle + Valibot) and move the four call sites onto it.
7. Then the larger simplifications: soft-delete undo, native dialogs, the form library and the bundle analysis.
