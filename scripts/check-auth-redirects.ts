// D-087: checks that the Supabase redirect allow-list accepts the address the
// app sends back to after a GitHub or Discord sign-in, for each frontend.
//
// Run from the repository root (Node 22, linked Supabase CLI, read-only):
//
//   node --experimental-strip-types scripts/check-auth-redirects.ts [origin ...]
//
// Without origins it checks http://localhost:5173, http://localhost:4173 and,
// inside a GitHub Codespace, this codespace's port 5173 address.
//
// Why: the app asks Supabase to return to
//   <origin>/v2/auth/callback?next=<page>   (getAuthCallbackUrl, authRedirect.ts)
// Supabase accepts it only when the whole address, query included, matches an
// allow-list entry, or when its host is the Site URL's host. Otherwise it
// silently returns to the Site URL (the deployed site). An entry without a
// wildcard never matches because of the "?next=…" part, so each entry needs
// "**" at the end, e.g. https://example-5173.app.github.dev/v2/auth/callback**
//
// The matching below copies Supabase Auth's glob rules (separators "." and
// "/"): "*" matches within one part, "**" matches anything, "?" one
// character (character classes and "{a,b}" are not supported). It reads the settings with
// `supabase config diff --remote`, which changes nothing. Signing in once on
// each frontend remains the final check.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

type Change = { path: string[]; remote: unknown };

function remoteAuthSettings(): { siteUrl: string; allowList: string[] } {
  const output = execFileSync(
    "npx",
    ["supabase", "config", "diff", "--remote", "--output-format", "json"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const changes: Change[] = JSON.parse(output.slice(output.indexOf("{"))).changes;
  // A setting missing from the diff is the same remotely as in config.toml.
  const config = readFileSync("supabase/config.toml", "utf8");
  const local = (key: string) => config.match(new RegExp(`^${key} = (.*)$`, "m"))?.[1] ?? "";
  const remote = (key: string) =>
    changes.find((change) => change.path.join(".") === `auth.${key}`)?.remote;
  return {
    siteUrl: (remote("site_url") as string | undefined) ?? JSON.parse(local("site_url")),
    allowList:
      (remote("additional_redirect_urls") as string[] | undefined) ??
      JSON.parse(local("additional_redirect_urls")),
  };
}

/** A Supabase Auth allow-list pattern as a regular expression. */
function globToRegExp(pattern: string): RegExp {
  let source = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const char = pattern[i];
    if (char === "*" && pattern[i + 1] === "*") {
      source += ".*";
      i += 1;
    } else if (char === "*") source += "[^./]*";
    else if (char === "?") source += "[^./]";
    else source += char.replace(/[\\^$.|+()[\]{}]/g, "\\$&");
  }
  return new RegExp(`^${source}$`);
}

function defaultOrigins(): string[] {
  const origins = ["http://localhost:5173", "http://localhost:4173"];
  const { CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN } = process.env;
  if (CODESPACE_NAME && GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN) {
    origins.unshift(`https://${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`);
  }
  return origins;
}

const origins = process.argv.slice(2).length > 0 ? process.argv.slice(2) : defaultOrigins();
const { siteUrl, allowList } = remoteAuthSettings();
const siteHost = new URL(siteUrl).hostname;

console.log(`Site URL: ${siteUrl}`);
console.log("Allow-list:");
for (const entry of allowList) console.log(`  ${entry}`);
console.log("");

let failures = 0;
for (const origin of origins) {
  // What the app sends, with a "next" page as in a real sign-in.
  const redirect = `${origin}/v2/auth/callback?next=${encodeURIComponent("/v2/binder")}`;
  const entry = allowList.find((pattern) => globToRegExp(pattern).test(redirect));
  const sameHost = new URL(redirect).hostname === siteHost;
  if (entry || sameHost) {
    console.log(`OK    ${origin}  (${entry ? `matches ${entry}` : "same host as the Site URL"})`);
  } else {
    failures += 1;
    console.log(`FAIL  ${origin}  -> returns to the Site URL instead.`);
    console.log(`      Add to the allow-list: ${origin}/v2/auth/callback**`);
  }
}
process.exitCode = failures > 0 ? 1 : 0;
