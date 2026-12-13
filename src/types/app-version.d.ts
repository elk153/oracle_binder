// The app version from package.json, filled in at build and dev time by the
// `define` option in vite.config.ts (D-088). Used as the persisted cache's
// buster in PersistenceProvider.tsx.
declare const __APP_VERSION__: string;
