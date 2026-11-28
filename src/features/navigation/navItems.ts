import HomeIcon from "../../assets/icons/navigation/HomeIcon.tsx";
import AdvancedSearchIcon from "../../assets/icons/navigation/AdvancedSearchIcon.tsx";
import ScanIcon from "../../assets/icons/navigation/ScanIcon.tsx";
import FavoritesIcon from "../../assets/icons/navigation/FavoritesIcon.tsx";
import BinderIcon from "../../assets/icons/navigation/BinderIcon.tsx";
import DecksIcon from "../../assets/icons/navigation/DecksIcon.tsx";
import UserIcon from "../../assets/icons/navigation/UserIcon.tsx";
import type { ComponentType } from "react";
import { lazyPages } from "../../app/lazyPages.ts";

/** The ids double as translation keys: `nav.<id>` in the common namespace. */
type NavItem = {
  id: "home" | "search" | "scan" | "favorites" | "binder" | "decks" | "preferences";
  path: string;
  preload?: () => Promise<unknown>;
  Icon: ComponentType;
};

// Single source of truth for the 7 options (Preferences last, D-075).
// The visible label is the translation `nav.<id>` (common namespace). Both NavBarDesktop and
// NavBarMobile map over this so labels/icons/paths never drift apart.
// `preload` (D-071) downloads the page's code; the bars call it when the
// pointer enters an item or it gets keyboard focus, so the code is usually
// there before the click. Home and Search are in the main chunk: no preload.
const navItems: readonly NavItem[] = [
  { id: "home", path: "home", Icon: HomeIcon },
  { id: "search", path: "search", Icon: AdvancedSearchIcon },
  { id: "scan", path: "scan", preload: lazyPages.scan, Icon: ScanIcon },
  { id: "favorites", path: "favorites", preload: lazyPages.favorites, Icon: FavoritesIcon },
  { id: "binder", path: "binder", preload: lazyPages.binder, Icon: BinderIcon },
  { id: "decks", path: "decks", preload: lazyPages.decks, Icon: DecksIcon },
  { id: "preferences", path: "preferences", preload: lazyPages.preferences, Icon: UserIcon },
];

export default navItems;

/**
 * Starts downloading a page's code, if the nav item has a loader. A failed
 * download is ignored here: the route loads the code again on navigation and
 * shows its own error if that fails too. Repeated calls are cheap, because the
 * browser keeps a module once it has loaded it.
 */
export function preloadPage(preload: (() => Promise<unknown>) | undefined) {
  preload?.().catch(() => undefined);
}
