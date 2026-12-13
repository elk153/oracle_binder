# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Release versions follow the CalVer policy in [AGENTS.md](./AGENTS.md).

## [Unreleased]

## [2026.12.1] - 2026-12-13

### Added

- On phones, pop-ups (add or edit a copy, create or modify a binder, price
  history) and the Binder and deck menus of a card open as full-width sheets
  from the bottom of the screen; swipe them down to close them.
- Editing a copy from a card's Binder menu opens it in a pop-up, in two
  columns on wider screens, instead of inside the small menu.

### Changed

- Pop-ups always fit the window: their title stays visible and only their
  content scrolls.
- A card's Binder and deck menus open beside their button and stay inside
  the window; their content scrolls as one, under a header that stays.
- Forms show what is wrong under the field (an invalid price, a deck chosen
  as location for a copy that is not owned, an unknown set, a missing name),
  and Save in an edit form is available once something changed.
- Groups of buttons (filters, search mode, page views, languages) are one
  stop for the Tab key; the arrow keys move between their buttons.
- A disabled button shows the "not allowed" pointer, and a button that is
  waiting for its request shows the busy pointer.
- Home downloads less code before the hand of the day shows, although this
  release adds new features: French, Dutch and German texts are downloaded
  only when chosen, and forms and card menus load in the background after
  Home shows.
- Hand of the day: the set's name is the page title.
- Binder covers show their number of copies as a badge next to the name,
  like deck covers.
- Signing out removes your collection data from the device, so the next
  person on a shared device does not see it.
- Requests to Scryfall are paced through one queue, so busy pages no longer
  run into Scryfall's rate limit.
- Cached card data is cleared once after this update.

### Fixed

- A change that fails no longer undoes another change you made just before
  it.
- Deleting, selling or removing cards and then closing the tab during the
  Undo time now still carries out the action.
- Live updates between devices no longer stop after quickly switching pages.

### Security

- The site sends security headers, including a Content-Security-Policy that
  only allows the app's own code and the services it uses.

### Breaking

- The database now refuses values the app does not offer (copy status,
  condition, finish, language, acquisition type and format), names of
  binders and decks longer than 100 characters, copy locations longer than
  200 and notes longer than 2,000 characters, and bulk actions on more than
  500 items at once. The app already keeps to these limits; a selection of
  more than 500 items now shows a message instead of the bulk actions.

### Database

- Migration `20261212145611_value_checks` (the value checks and limits
  above) is required before this release is deployed. It is already applied
  to the linked project.

## [2026.12.0] - 2026-12-06

### Added

- Price history: click a price pill on any card print (card details,
  Binder, decks, Favorites and printing search results) to see that
  printing's Cardmarket trend price over the last 90 days. The non-foil pill
  shows the non-foil price and the foil pill the foil price. The pop-up has
  a chart (hover, tap or use the arrow keys to read each day), today's
  price, the change over the period, and the lowest and highest prices with
  their dates. The data come from MTGJSON through the mtg-price-history
  project; printings without a history say so.
- Choose your deck's cover card: in a card's deck menu, "Use as deck cover"
  makes it the cover, and "Use automatic cover" goes back to the automatic
  choice. The choice is saved on your account.
- Preferences: a slider chooses the window width (620 to 1900 px) at which
  the hand of the day switches from the fan to the carousel or spotlight.
  It shows the chosen width and which layout Home shows right now.
- Collection search results show where your cards are: owned copies,
  proxies and virtual entries, as counts.

### Changed

- Card prints look the same everywhere: card details printings, Binder and
  deck covers, Binder copies, deck entries, Favorites and printing search
  results each sit in one frame, with the text above the print (card or set
  name, set / number · date · language, and the price pills).
- Proxies have a dashed accent frame and virtual cards a dashed gold frame,
  both with a faint diagonal pattern; the card image itself is no longer
  outlined or greyed. The kind label under deck entries ("Owned here",
  "Proxy", …) is gone.
- The non-foil and foil prices are shown side by side as pills.
- The automatic deck cover now prefers a possible commander (a legendary
  creature, Vehicle or Spacecraft, or a card that says it can be your
  commander), the rarest one first; without one, the rarest card.
- The collection value on Home uses the app's usual fonts and styles.

### Database

- Migration `20261206160813_deck_cover` (the chosen deck cover) and
  migration `20261206192306_hand_breakpoint` (the hand of the day switch
  width per account) are required before this release is deployed. Both
  are already applied to the linked project.

## [2026.11.10] - 2026-11-30

### Added

- Collection value: when you are signed in, Home shows what your cards are
  worth above the hand of the day, in three figures: the cards you own, your
  proxies and your virtual cards. Prices are Scryfall's (EUR), with the date
  they were fetched; cards without a price are counted as "n without price",
  not as 0 €. Foil and etched copies use the foil price.
- The Binder list shows the value of each binder and of Loose under its
  cover; the deck list shows the three figures under each deck.
- The hand of the day on phones and tablets (860 px wide and below): choose
  a carousel (the default; swipe through the cards, the middle one on top)
  or a spotlight (one large card, with the whole hand as a small fan below)
  on the Preferences page. The choice is remembered on the device and, when
  you are signed in, on your account.

### Changed

- The full navigation bar with labels shows down to 861 px wide; below
  that, the bar at the bottom takes over.
- In the dark theme the navigation bar icons are easier to see when not
  selected.
- Less empty space under the navigation bar on desktop pages without the
  filter bar (Home, the Binder and deck lists, Preferences, Scan).

### Fixed

- On phones, Home now prepares the search suggestions and the next pages in
  the background, as it already did on larger screens.

### Database

- Migration `20261128192010_hand_layout` (saved hand of the day layout per
  account) is required before this release is deployed. It is already
  applied to the linked project.

## [2026.11.9] - 2026-11-28

### Added

- The app in English, French, Dutch and German. The first visit follows your
  browser's language; you can change it on the new Preferences page. Game
  words chosen once per language keep the same meaning everywhere; Binder,
  Deck, Proxy and Mulligan stay in English. Prices and dates follow the
  chosen language. Rulings stay in English (they are only published in
  English), with a note saying so.
- A Preferences page, opened from the new last item of the navigation bar.
  It holds the language, the theme and Log out, or the GitHub and Discord
  sign-in when you are not signed in.
- Your language and theme are remembered on the device and, when you are
  signed in, on your account, so another device gets the same choices.
- Cards in other languages: advanced search has a Language filter, card
  details show the card as printed (French name and text, for example) with
  a "Show English text" switch, and the printings list has one button per
  language the card exists in.
- A copy added to the Binder from a non-English printing keeps that printing
  and starts with its language. The scanner looks up the printing in the
  language read on the card, and its Language list now offers every
  language Scryfall knows.

### Changed

- The theme switch and Log out moved from the navigation bar to the
  Preferences page; the bar always shows the same seven items.
- The theme you chose is kept after a reload instead of going back to dark.

### Fixed

- Edit in a card's Binder or deck popover opens the form instead of closing
  the popover.

### Database

- Migration `20261128142627_user_preferences` (saved language and theme per
  account) is required before this release is deployed. It is already
  applied to the linked project.

## [2026.11.8] - 2026-11-23

### Added

- Home shows the day's seven cards as a "Hand of the day": the cards are
  fanned out like a held hand, with the day's set name next to the title.
  Pointing at or tabbing to a card lifts it so its favorite, Binder and deck
  buttons are reachable; on a phone the hand scrolls sideways.
- Delete, dispose and remove cards in the Binder and in Decks, one card at a
  time or for a selection. Delete removes the card, Dispose moves an owned
  copy to the history as sold, lost or given away, and "Remove from deck"
  sends an owned copy back to a Binder folder or Loose that you choose.
  Every one of these can be undone for 8 seconds.
- Messages from all pages now appear in one stack: confirmations disappear
  after 5 seconds, undo messages after 8 seconds (each keeps its own Undo),
  and errors stay until you dismiss them.

### Changed

- The app opens faster: only the first screen loads at startup, other pages
  and Scryfall catalogs load in the background, and pages start loading when
  you point at their menu item.
- Favorites, Binder and deck actions update the screen at once instead of
  waiting for the server, and are rolled back if the server refuses them.
- The filter bar is no longer shown above the daily cards on Home.

### Database

- Migration `20261123185905_card_removal` (bulk delete, dispose and
  remove-from-deck functions) is required before this release is deployed.
  It is already applied to the linked project.

## [2026.11.7] - 2026-11-22

### Added

- Sign in with GitHub or Discord. The login page offers one "Continue with"
  button per provider; a first sign-in creates the account, and returning
  to the page you came from works as before.

### Removed

- Email and password sign-in and sign-up. Existing email and password
  accounts keep their data once a GitHub or Discord identity is linked to
  them.

### Database

- No migration in this release. In the Supabase dashboard, the GitHub and
  Discord providers must be enabled; turning off the Email provider is
  still open.

## [2026.11.6] - 2026-11-21

### Added

- Scanner Add mode reads the foil mark and the language printed next to the
  set code. A star selects Foil (or Etched foil when the printing only
  exists etched), a dot selects Non-foil, and a new Language choice on the
  confirm step starts at the card's language (English, French, German,
  Italian, Spanish, Japanese) or the session's default. Both can still be
  changed before adding.

### Database

- No migration in this release.

## [2026.11.5] - 2026-11-21

### Fixed

- Scanner Add mode: after a card is recognized, the confirm step no longer
  hides the quantity and the Add button. The camera area now grows to fit
  it.

### Database

- No migration in this release.

## [2026.11.4] - 2026-11-21

Scanner hotfix: more consistent reading of the set and number.

### Changed

- The scanner no longer needs the whole card in the frame. One wide box in
  the middle of a shorter camera view takes the set code and collector
  number (bottom left of the card), held close: the small text gets more
  than twice as many camera pixels, and iPhones switch to their macro lens.
  A small card sketch shows which part goes in the box.
- The camera asks for 4K by default.
- The number row and the set row are read one at a time, each with only the
  characters it can contain.

### Added

- Name fallback: when the set and number can't be read twice in a row, or
  with "Read the name instead", the scanner asks for the card name in the
  same box and recognizes it even with a few misread letters. In Add mode
  the printing list then opens so you can pick the printing you hold; in
  Identify mode the card opens on its default printing.

### Fixed

- Collector numbers of basic lands (rarity L) and numbers with the rarity
  letter read without a space are recognized.
- A 5 read as S in the collector number is corrected.

### Database

- No migration in this release.

## [2026.11.3] - 2026-11-21

### Added

- Card scanner on the new Scan page (`/v2/scan`, navbar item Scan), using the
  phone's rear camera. A card-shaped guide frame shows where to hold the card;
  a card held still is recognized by the set code and collector number on its
  bottom line (cards printed since 2014), read in the browser with OCR, and
  looked up on Scryfall.
  - Identify mode (works signed out) opens the recognized printing on the
    Search page with its details.
  - Add mode (signed in) adds cards one after another to a binder, Loose or a
    deck, as owned copies or as deck proxies, with copy details chosen once
    per session, and per card a printing check, finish (non-foil, foil,
    etched foil) and quantity. A notice confirms each addition and offers
    Undo.
- A page for routing errors: after a new deploy it offers to reload, an
  unknown address shows "Page not found", and other errors show "Something
  went wrong".

### Changed

- Production builds stop with a clear message when the Supabase settings are
  missing, instead of producing an app that crashes on start.
- The OCR engine and its English data (a few MB) are downloaded from the
  jsDelivr CDN the first time the scanner is used, then cached by the browser.

### Database

- No migration in this release.

## [2026.11.2] - 2026-11-21

### Added

- Advanced search on the Search page, for both Scryfall and the personal
  collection: name, oracle text, type, flavor text, set, colors and color
  identity (exactly, includes or at most), mana cost built from symbols,
  format legality, rarity and EUR price range. Filters are kept in `s_` URL
  parameters and applied when Search is pressed.
- Collection search covers favorites, owned Binder copies and all deck
  entries, with name search and filters and sorting by place (Binder or deck)
  and kind (owned, proxy, virtual, favorite).
- Card-name autocomplete for simple search and the advanced name and set
  fields, after four characters and up to 20 suggestions.
- Colored binder covers: each binder gets a color from a 12-color palette,
  chosen in one dialog for creating and modifying a binder.
- Meld cards show the other two cards of their meld trio (partner and result,
  or both pieces) with images; clicking one opens its details.

### Changed

- The Search page holds the source (Scryfall or collection) and mode (simple or
  advanced) controls; the navbar no longer has a search field, and the theme
  toggle sits between Decks and Logout. `/v2/search/advanced` redirects to
  `/v2/search?s_mode=advanced`.
- The Scryfall card-name catalog is no longer persisted in localStorage because
  the combined query cache exceeded the 2-million-character safety threshold.
- Streamlined CSS on shared design tokens, with one keyboard focus ring and
  one reduced-motion rule across the app; controls that showed the browser's
  default focus outline now show the app's ring.
- In the card details, mana costs render inline, and Binder and Decks can open
  cards that are not in their own list (for example a meld partner).

### Fixed

- Controls inside the card overlay, filters and dialogs on the Binder and
  Decks pages no longer pick up those pages' button and field styles.
- Login error messages use the error color and their own spacing.
- A transform card without faces no longer breaks the card renderer.

### Database

- Apply the Supabase migration `20261115163138_binder_color` (adds
  `binders.color`) before deploying this release. Its rollback is
  `supabase/rollback/20261115163138_binder_color_reverse.sql`.

## [2026.11.0] - 2026-11-07

### Added

- V2 card browsing with a daily seven-card home set, Scryfall name search,
  local color/rarity/type filters, sorting, card details, rulings, legalities,
  printings, and current EUR/foil prices.
- Email/password authentication and protected Favorites, Binder, and Decks
  pages.
- Favorites with paginated loading, card-printing actions, and personal
  collection search.
- Binder folders and per-copy metadata, including acquisition details,
  condition, finish, language, purchase price, disposal history, and bulk
  moves.
- Deck management with Binder-copy, proxy, and virtual card entries, deck
  covers, entry counts, and per-card deck actions.

### Changed

- Binder and Decks now open to their folder/deck lists by default. Their
  URL-backed All cards views remain available, and selecting a folder or deck
  opens its cards.
- Owned copies can be added directly to a deck instead of requiring a
  separate Binder-to-deck step.

### Fixed

- Binder/deck action popovers in the card-details overlay now layer above the
  card content and align with their card controls on mobile.

### Breaking

- Removed the legacy V1 routes; `/` opens the V2 home page.
- Each owned physical copy now has exactly one storage location: a Binder
  folder, a deck, or Loose. Moving a deck copy to a Binder folder leaves its
  deck entry virtual; deleting its deck releases assigned copies to Loose.

### Database

- Apply the Supabase migrations required for the current schema:
  `20261027145744_favorites`,
  `20261028102553_set_updated_at`,
  `20261028104954_binder_schema`,
  `20261028113029_binder_realtime`,
  `20261102174623_decks_schema`,
  `20261104200558_handle_deck_copy_removal`, and
  `20261107084804_exclusive_deck_copy_storage`.
