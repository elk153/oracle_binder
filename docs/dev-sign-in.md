# Signing in on a development frontend (Codespace or localhost)

Sign-in uses GitHub or Discord through Supabase (D-067). After the provider,
Supabase sends the browser back to the address the app asked for,
`<frontend>/v2/auth/callback?next=<page>`, but only if that address is on the
project's **Redirect URLs** allow-list. If it is not, Supabase silently sends
you to the **Site URL**, the deployed site. Landing on the deployed site after
signing in from a Codespace means the Codespace's entry is missing or wrong.

Dev and production share one Supabase project (D-004), so the allow-list holds
both the deployed site and the development frontends.

## Allow-list entries

Each entry ends in `**`, because the app adds `?next=…` after `/callback` and
Supabase compares the whole address. An entry without `**` never matches.

| Frontend | Entry |
| --- | --- |
| Deployed site | `https://oraclebinder.netlify.app/v2/auth/callback` (the Site URL's host is always accepted) |
| `npm run dev` on your machine | `http://localhost:5173/v2/auth/callback**` |
| `npm run preview` | `http://localhost:4173/v2/auth/callback**` |
| A GitHub Codespace | `https://<codespace name>-5173.app.github.dev/v2/auth/callback**` |

Only add the ones you use. Do not add `/**` for a whole site (D-087).

## Sign in from a Codespace

1. In the Codespace terminal, print its name:

   ```sh
   echo "$CODESPACE_NAME"
   ```

2. In the Supabase dashboard, open Authentication → URL Configuration →
   Redirect URLs and add
   `https://<that name>-5173.app.github.dev/v2/auth/callback**`.
   If an entry for the same address without `**` is there, replace it. Save.
   Nothing changes in the GitHub or Discord apps: they return to Supabase,
   not to the app.
3. Run the check (read-only; needs the linked Supabase CLI):

   ```sh
   node --experimental-strip-types scripts/check-auth-redirects.ts
   ```

   It lists the Site URL and the allow-list, then prints `OK` or `FAIL` for
   this Codespace, `localhost:5173` and `localhost:4173`, with the entry to add
   for each `FAIL`. Pass other origins as arguments to check those instead.
4. Start the app with `npm run dev`. In the Ports panel, open port 5173 with
   the globe icon, so the browser uses
   `https://<name>-5173.app.github.dev`. The port can stay Private: the
   same browser is signed in to GitHub.
5. Open Login (or Preferences), choose GitHub or Discord, and approve. You
   should come back to the Codespace address, on the page you started from.
   If you land on the deployed site instead, run the check again.

A new Codespace has a new name and needs its own entry. Remove the entry of a
Codespace you delete.
