// Types for the Node.js functions vite.config.ts uses: readFileSync for the
// inlined splash logo (D-071), readFileSync/writeFileSync with text for the
// Supabase host in the built security headers (D-084), and readFileSync with
// text for the app version in package.json (D-088). The project has no
// @types/node; if it is ever added, delete this file.
declare module "node:fs" {
  export function readFileSync(path: URL): { toString(encoding: "base64"): string };
  export function readFileSync(path: string | URL, encoding: "utf8"): string;
  export function writeFileSync(path: string, data: string): void;
}
