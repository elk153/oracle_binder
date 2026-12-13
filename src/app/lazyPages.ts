import type { ComponentType } from "react";

// Code for pages other than Home, loaded on demand (D-071).
//
// Each entry is a function that returns a dynamic `import()`. Vite/Rolldown
// turns every dynamic import into its own JavaScript file ("chunk"), so the
// code of these pages is no longer in the startup download. The router calls
// these functions through React Router's `lazy` route property, and
// `preloadLikelyCode` calls them in idle time so the next tap is still fast.
//
// Calling the same import twice is cheap: the browser keeps the module after
// the first load, so a page preloaded in idle time opens without a new request.

export const lazyPages = {
  favorites: () => import("../features/favorites/FavoritesPage.tsx"),
  binder: () => import("../features/binder/BinderPage.tsx"),
  decks: () => import("../features/decks/DecksPage.tsx"),
  scan: () => import("../features/scan/ScanPage.tsx"),
  login: () => import("../features/auth/LoginPage.tsx"),
  authCallback: () => import("../features/auth/AuthCallbackPage.tsx"),
  preferences: () => import("../features/preferences/PreferencesPage.tsx"),
};

type PageModule = { default: ComponentType };

/**
 * Turns a page import into the shape React Router's `lazy` expects:
 * `{ Component }` instead of the module's `default` export.
 */
export function lazyRoute(load: () => Promise<PageModule>) {
  return async () => {
    const { default: Component } = await load();
    return { Component };
  };
}

/**
 * D-097: code parts of the main pages, loaded on demand so Home starts
 * without them. The components load them through these same functions
 * (`lazy`), and `preloadLikelyCode` fetches them in idle time, so they are
 * usually there before they are first opened.
 */
export const lazyParts = {
  /** The card tile's popover (Radix Popover); only signed-in users get one. */
  cardPopover: () => import("../features/card-browser/CardPopover.tsx"),
  binderPopover: () => import("../features/binder/BinderCopiesPopover.tsx"),
  deckPopover: () => import("../features/decks/DeckCardPopover.tsx"),
  binderCopyDialog: () => import("../features/binder/BinderCopyDialog.tsx"),
  advancedSearch: () => import("../features/search/AdvancedSearchForm.tsx"),
};

/**
 * Downloads, one at a time when the browser has nothing else to do, the code
 * a user most likely needs next: the parts of the current pages (D-097; the
 * popovers and the add-copy pop-up only when signed in), then the pages most
 * often opened after Home. Failures are ignored: the code loads again when it
 * is used.
 */
export function preloadLikelyCode({ isSignedIn }: { isSignedIn: boolean }) {
  const likely: (() => Promise<unknown>)[] = [
    ...(isSignedIn
      ? [lazyParts.cardPopover, lazyParts.binderPopover, lazyParts.deckPopover, lazyParts.binderCopyDialog]
      : []),
    lazyParts.advancedSearch,
    lazyPages.binder,
    lazyPages.decks,
    lazyPages.favorites,
  ];
  likely.reduce<Promise<unknown>>(
    (previous, load) => previous.then(() => load().catch(() => undefined)),
    Promise.resolve(),
  );
}
