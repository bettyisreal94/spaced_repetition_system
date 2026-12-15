# Spaced Repetition System - Action Plan

This file breaks the spaced-repetition flashcard app into small, independently
testable and reviewable tickets. The app is an offline-first static webapp built
with vanilla HTML, CSS and Javascript. It optionally connects to a Liberdade
BaaS instance (see `tmp/baas/docs/api.md`) to persist deck data and handle
authentication.

## Reference material

- `tmp/fpcl` is the reference static webapp. It establishes the layout, load
  order, folder structure (`css/`, `js/model/`, `js/view/`, `js/utils/`,
  `js/vendor/`), service worker caching strategy, BaaS client (`js/model/users.js`)
  and the mocha test page (`test.html`). Match these conventions.
- BaaS endpoints used: `GET /health`, `POST /users/login`, `POST /users/signup`,
  `GET /users/files`, `POST /users/files`, `DELETE /users/files`,
  `GET /users/files/list`. User login/signup return a JSON object containing an
  `auth_key`. Files are stored as a single raw body with the `x-filename` header.

## Key decisions / assumptions

- Deck state is persisted as one JSON document on the BaaS (`/users/files`),
  filename `decks.json`, stored under the logged-in user. Offline state lives in
  `localStorage` under an `index` array plus per-deck keys.
- The Leitner system uses 5 boxes with review intervals of 1, 2, 4, 8, 16 days.
  A card is "due" on the provided study day when `boxStartDay + interval <= day`.
  Correct answers advance the card to the next box (and bump `boxStartDay`); wrong
  answers send the card back to box 1.
- The "current day" is passed to the study page via the `day` query parameter
  (`?day=<integer>`). When absent, the page uses `Date.now()` converted to days
  since epoch.
- No default BaaS server URL ships in the app; the user must paste one on the
  profile page when not logged in, matching the offline-first intent.

---

## Ticket 1 - Project scaffolding and HTML shell

Create the directory structure and base HTML shell following `tmp/fpcl`.

- `index.html` with `<header>` (logo linking to `index.html`, profile link), a
  `#content` div, and `<script>` tags for `js/view/common.js`, `js/model/*.js`
  and `js/view/index.js`.
- Create folders `css/`, `js/model/`, `js/view/`, `js/utils/`, `js/vendor/`,
  `img/`.
- `<head>` declares `manifest.json`, theme-color meta, viewport, and a linkable
  favicon.
- Loads and calls `setup()` from `js/view/index.js` before the service worker
  register script.
- Test: open `index.html` in a browser, no console errors, header renders.

## Ticket 2 - Stylesheet and theming

- `css/main.css` with body/content layout, header bar, card/row classes and a
  `.monospaced` helper for JSON textareas.
- Exported CSS variables for theme colors (fore/back/blockquote).
- Test: pages render with visible header and content area; layout holds at a
  mobile width.

## Ticket 3 - Service worker and PWA manifest

- `sw.js` that caches all local assets on install, clears stale caches on activate
  and serves cached-first on GET for same-origin fetches.
- `manifest.json` with name, `start_url: ./index.html`, `standalone` display,
  background/theme colors and 192/512 icons in `img/`.
- `js/sw-register.js` registering the service worker when supported.
- Test: app loads offline after first visit; manifest installs as a PWA in a
  headless browser if available.

## Ticket 4 - Common utilities (`js/view/common.js`)

- `setCookie`, `getCookie`, `eraseCookie`.
- `getCurrentTheme`, `setExistingTheme` (swap stylesheet, honor `prefers-color-scheme`),
  `setTheme`, `toggleTheme` plus a `registerCycleThemeCallback` helper.
- Test: `setTheme` swaps the `<link id="pagestyle">` href and persists a cookie.

## Ticket 5 - Users / BaaS connection model (`js/model/users.js`)

- `getServerUrl`/`setServerUrl` (localStorage `baas_url`), `getBaasAppAuthKey`/
  `setBaasAppAuthKey` (localStorage `baas_app_auth_key`).
- `testServer(url, callback)` hitting `/health`.
- `logIn`, `logOff`, `isUserLoggedIn` (localStorage `auth_key`).
- Public `auth`, `createUser`, `downloadDeck`, `uploadDeck` that no-op with an
  offline response when offline mode is set, otherwise delegate to the
  `baas__` functions.
- Test: offline flag returns an offline callback; `isUserLoggedIn` reflects the
  stored key.

## Ticket 6 - BaaS API client (`baas__` functions in `js/model/users.js`)

- `baas__auth`, `baas__createUser` POSTing to `/users/login` and `/users/signup`
  with `{app_auth_key, email, password}`.
- `baas__downloadDeck` (GET `/users/files`, header `x-filename: decks.json`) and
  `baas__uploadDeck` (POST `/users/files`, raw JSON body) using the `x-user-auth-key`
  header.
- Every request wraps JSON parsing and normalizes responses to a callback
  payload `{data|error}`.
- Test: point at a running BaaS instance (or a stub `fetch`) and assert the
  request body/headers and that the returned `auth_key` is surfaced.

## Ticket 7 - Deck persistence model (`js/model/decks.js`)

- `initDb`/`dropDb`, `uuidv4`, `deckIdKey`, `deckKey`.
- `getDecks` (parse `index` array), `getDeck`, `createDeck`, `deleteDeck`,
  `updateDeckName`.
- `exportDecks` (full local backup) and `importDecks(backup)` replacing local state.
- Test: create/read/update/delete round-trips through `localStorage`; export then
  import restores state.

## Ticket 8 - Card model and Leitner logic (`js/model/decks.js`)

- `addCard(deckId, front, back)` returning a card `{id, front, back, box, day,
  boxStartDay}` (box defaults to 1).
- `updateCard`, `removeCard`, `getCards`.
- `nextIntervals = [1,2,4,8,16]`.
- `isCardDue(card, day)` = `card.boxStartDay + intervals[card.box - 1] <= day`.
- `markCard(card, correct, day)` returning a mutated card: correct advances box
  (bounded by interval count) and sets `boxStartDay = day`; wrong resets to box 1.
- `dueCards(cards, day)` returns due cards sorted by box then `boxStartDay`.
- Test: asserting `isCardDue` transitions and `markCard` box movement for a few
  `day` values.

## Ticket 9 - Main page view (`js/view/index.js`)

- `renderDeckList(decks)` building a row of deck cards, each with an "Edit" link
  to `edit.html?id=<deckId>` and a "Study" link to `study.html?id=<deckId>&day=<day>`.
- Empty-state message when there are no decks.
- `setup()` reads decks from local storage and renders the list.
- Test: with two decks in `localStorage` the list shows two edit/study links.

## Ticket 10 - Profile link and deck download on main page

- Header profile link always present.
- When `isUserLoggedIn()`, render a "Download deck" button that calls
  `downloadDeck` and, on success, replaces local state with the server copy.
- When not logged in, keep the local `initDb` path.
- Test: logged-in header contains a download button; click triggers a
  `downloadDeck` call (assert with a stub).

## Ticket 11 - Profile page HTML (`profile.html`)

- Static markup with `#profile-logged-out` and `#profile-logged-in` sections,
  a `#backup-contents` textarea for raw deck JSON, and buttons
  `#save-backup`.
- Loads `users.js`, `decks.js`, `common.js`, `profile.js`.
- Test: page renders both sections and the textarea.

## Ticket 12 - Profile page logic (`js/view/profile.js`)

- Not logged in: render a connection form (`server-link`, `auth-key`) with a
  "Check" button (`testServer`), a login form (`#username`, `#password`,
  `#login`) and a signup form (`#signup`). Wiring `login`/`signup` calls must save
  the returned auth key, then `downloadDeck` and redirect to `index.html`.
- Logged in: render a "Log off" button that calls `logOff` and redirects.
- Both views expose the `#backup-contents` textarea pre-filled with
  `exportDecks()` and a `#save-backup` action that imports from the pasted JSON.
- Test: submit login with a stubbed `auth`/`downloadDeck` and assert auth key
  storage and redirect; logged-off view is hidden when logged in.

## Ticket 13 - Edit deck page HTML (`edit.html`)

- Markup with `#deck-name` field, `#card-list` container, and an "Add card" form
  with `#front` and `#back` inputs plus an "Add" button.
- Loads `decks.js`, `common.js`, `edit.js`.
- Test: page renders the name field, card list, and add-card form.

## Ticket 14 - Edit deck page logic (`js/view/edit.js`)

- Reads `id` query param, loads the deck.
- `renderCards(cards)` shows each card's front/back with a remove button.
- "Add" button calls `addCard` and persists to local storage; "Remove" calls
  `removeCard` and persists.
- When logged in, persist a sync call via `uploadDeck` after edits.
- Test: add a card and assert it appears and is persisted; remove deletes it.

## Ticket 15 - Study deck page HTML (`study.html`)

- Markup with `#study-area` (front/back display), `#flip` button, `#correct`
  and `#wrong` buttons, and a session-complete region.
- Loads `decks.js`, `common.js`, `study.js`.
- Test: page renders the study area and the three buttons.

## Ticket 16 - Study deck page logic (`js/view/study.js`)

- Reads `id` and `day` query params. Computes `dueCards(cards, day)` shuffled.
- Displays the current card front; `#flip` toggles to the back.
- `#correct`/`#wrong` call `markCard(card, ...)` and persist, then advance to the
  next card.
- When cards run out, hide controls and show a session-complete message with a
  link back to `index.html`.
- Test: a shuffled due set renders front first, flip shows back, and a correct
  answer advances the box and moves to the next card.

## Ticket 17 - Unit tests page

- `test.html` wired with mocha/chai (via CDN, like `tmp/fpcl`) loading
  `decks.js` and a new `js/test.js`.
- `js/test.js` covers deck CRUD, card add/remove, `isCardDue`, `markCard` box
  movement, and `dueCards` ordering.
- Test: `test.html` runs without failures in a headless browser.

## Ticket 18 - Documentation

- Update root `README.md` describing the app, how to point it at a BaaS instance,
  and a short note on the Leitner model.
- Test: README renders and mentions running the app from a local server (service
  worker requires HTTP, not `file://`).
