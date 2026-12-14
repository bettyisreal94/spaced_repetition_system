# TODO: Spaced Repetition System

Plan for an offline-first flashcard app. It uses vanilla HTML, CSS and JavaScript, and it can sync with a BaaS instance.

## What I read

- `TASK.md` for the app and technical specs.
- `tmp/fpcl`, the example app. I copied its patterns:
  - One global-function script per concern, split into `js/model`, `js/view` and `js/utils`.
  - State lives in `localStorage`. A `getServerUrl`/`setServerUrl` pair stores the BaaS URL, and `getBaasAppAuthKey` stores the BaaS app key.
  - The BaaS user logs in through `POST /users/login` and signs up through `POST /users/signup`. Both return `auth_key`.
  - The app stores the whole database as one file, `notes.json`, through `POST /users/files` and `GET /users/files`. It sends the user key in `X-USER-AUTH-KEY` and the file name in `X-FILENAME`.
  - `GET /health` checks that a server works.
  - A service worker (`sw.js`) caches a fixed asset list, so the app works offline.
  - `manifest.json` makes the app installable.
- `tmp/baas`, the backend. Its docs and `api.clj` confirm these points:
  - CORS is open (`Access-Control-Allow-Origin: *`).
  - The email field must match an email regex. A plain username fails validation.
  - A BaaS app key (`app_auth_key`) must exist before users can sign up. The user creates it on the server side, so the connect form needs a field for it.

## Assumptions

I picked defaults where `TASK.md` was silent. Each one is a question below, so say so if I guessed wrong.

- **Data model.** One JSON document holds all decks:
  ```json
  {
    "version": 1,
    "decks": {
      "<deck-id>": {
        "id": "<deck-id>",
        "name": "Spanish",
        "cards": [
          {"id": "<card-id>", "front": "hola", "back": "hello", "box": 1}
        ]
      }
    }
  }
  ```
  This document is the "raw deck information" from the profile page. The BaaS file is named `decks.json`.
- **Study day.** The user types a whole number (day 1, day 2, ...). The app does not read the system clock.
- **Leitner schedule.** There are 5 boxes. Box `n` is due on day `d` when `d` is divisible by `2^(n-1)`. That gives intervals of 1, 2, 4, 8 and 16 days, and it needs no stored due dates. A correct answer moves the card up one box, capped at box 5. A wrong answer sends the card to box 1.
- **Wrong cards.** A card answered wrong does not come back in the same session.
- **"Download the current deck state."** I read this as pulling `decks.json` from the BaaS into local storage. Tickets 14, 15 and 18 cover it.
- **Sync direction.** While logged in, every local change uploads the full document. This is last write wins.

## Open questions

1. Is "download" a pull from the BaaS or a JSON file saved to disk? Ticket 18 assumes a pull. A file download would be a small ticket.
2. Is the study day a whole number, or a calendar date? Dates would need a stored due date per card.
3. Do you want 5 boxes with doubling intervals, or other intervals?
4. Should a wrong card repeat later in the same session?
5. Should sign up and login ask for an email? The BaaS rejects other usernames.
6. Is last write wins acceptable for sync conflicts, or do you want a merge?
7. Do you want a visual theme (light/dark) like fpcl, or one plain stylesheet?

## Conventions for every ticket

- Pure logic lives in `js/model` and takes plain data. Views call the model.
- Each ticket lists how to test it. Model tickets get tests in a `test.html` runner (Mocha and Chai, as in fpcl). View tickets get a manual check.
- A ticket should take under a few hours and produce a diff a reviewer can read in one sitting.

## Proposed layout

```
index.html  edit.html  study.html  profile.html
manifest.json  sw.js
css/main.css
js/sw-register.js
js/model/{storage,decks,leitner,session,baas,sync}.js
js/view/{common,index,edit,study,profile}.js
test.html  js/test.js
```

---

## Tickets

### Foundation

#### 1. Project skeleton and shared stylesheet
Create the folder layout, a shared header (title plus profile link), `css/main.css` and an empty `js/view/common.js`.
- Done when: opening `index.html` in a browser shows an empty page with the header and no console errors.
- Test: manual.

#### 2. Test runner
Add `test.html` and `js/test.js` using Mocha and Chai (fpcl's `test.html` is the template). Include one passing placeholder test. Fix the script path that `test.html` in fpcl gets wrong (`js/model.js` does not exist there).
- Done when: opening `test.html` shows a green run.
- Depends on: 1.

#### 3. Storage layer
Write `js/model/storage.js` with `loadState()`, `saveState(state)` and `clearState()`. They read and write one `localStorage` key and return an empty state (`{version: 1, decks: {}}`) when nothing is stored. Handle corrupt JSON by returning the empty state.
- Test: unit tests for empty, round trip and corrupt data.
- Depends on: 2.

#### 4. ID generation
Add `uuidv4()` (copy from fpcl `notes.js`) in `js/utils/ids.js`.
- Test: two calls return different strings that match the UUID v4 pattern.
- Depends on: 2.

### Deck and card model

#### 5. Deck model
Write `js/model/decks.js` with `listDecks(state)`, `createDeck(state, name)`, `renameDeck(state, id, name)` and `deleteDeck(state, id)`. Each function returns a new state and does not touch storage. Reject empty names.
- Test: unit tests for each function, including the empty name.
- Depends on: 3, 4.

#### 6. Card model
Add `addCard(state, deckId, front, back)` and `removeCard(state, deckId, cardId)` to `decks.js`. New cards start in box 1. Reject empty fronts or backs, and unknown deck ids.
- Test: unit tests, including removal of a missing card (no change, no throw).
- Depends on: 5.

#### 7. Deck state validation
Write `validateState(obj)` that returns `{ok: true}` or `{ok: false, error}`. Check the version, deck shape, card shape and box range (1 to 5). The profile import (ticket 28) and the sync (tickets 14 and 15) both use it.
- Test: unit tests with valid input and one case per failure.
- Depends on: 5, 6.

### Leitner logic

#### 8. Due-card selection
Write `js/model/leitner.js` with `isDue(box, day)` and `dueCards(deck, day)`. Box `n` is due when `day % 2^(n-1) === 0`. Reject days below 1.
- Test: a table of (box, day) pairs. Day 1 returns only box 1. Day 16 returns all boxes.
- Depends on: 6.

#### 9. Answer handling
Add `answerCard(deck, cardId, correct)` to `leitner.js`. A correct answer moves the card up one box, capped at 5. A wrong answer moves it to box 1.
- Test: unit tests for each box on both outcomes.
- Depends on: 8.

#### 10. Shuffle
Add `shuffle(list)` in `js/utils/shuffle.js` (Fisher-Yates, returns a new array). Accept an optional random function so tests stay deterministic.
- Test: same elements, input unchanged, deterministic with a fake random function.
- Depends on: 2.

#### 11. Study session model
Write `js/model/session.js`. `startSession(deck, day)` returns `{queue, index, total}` built from the shuffled due cards. Add `currentCard(session)`, `flip`, `answer(session, correct)` and `isOver(session)`. Track whether the back is showing. Keep the session separate from the deck. The caller applies `answerCard` and saves.
- Test: a full run through a three-card deck, an empty queue (over at once), and answering before flipping (refused).
- Depends on: 8, 9, 10.

### BaaS client

#### 12. Server settings and health check
Write `js/model/baas.js` with `getServerUrl`, `setServerUrl`, `getAppAuthKey`, `setAppAuthKey` and `testServer(url)`. `testServer` calls `GET /health` and returns a promise. Use `fetch` with promises, not callbacks. Do not fall back to a default server URL.
- Test: unit tests for the setting functions. Run `testServer` by hand against a local BaaS.
- Depends on: 3.

#### 13. Auth calls
Add `signUp(email, password)`, `logIn(email, password)`, `logOff()`, `isLoggedIn()` to `baas.js`. They call `/users/signup` and `/users/login`, store `auth_key` on success and surface the server's `error` text. `logOff` removes only the auth key. It keeps the decks.
- Test: unit tests with a stubbed `fetch` for success, server error and network failure.
- Depends on: 12.

#### 14. Deck file upload and download
Add `uploadDecks(state)` and `downloadDecks()` to `baas.js`. They use `POST` and `GET /users/files` with `X-USER-AUTH-KEY` and `X-FILENAME: decks.json`. The downloader must handle a double-encoded JSON string (fpcl does) and a missing file (new account), which returns the empty state. Run the result through `validateState`.
- Test: unit tests with stubbed `fetch`, including the missing file and the invalid payload.
- Depends on: 7, 13.

#### 15. Persist helper that syncs when logged in
Write `js/model/sync.js` with `commit(state)`. It saves locally first. When the user is logged in and online, it uploads too. An upload failure never loses the local save, and it returns a status the UI can show. Also add `pullFromServer()`, which replaces local state with the server copy after validation.
- Test: unit tests for logged out, logged in, upload failure and invalid server data.
- Depends on: 3, 14.

### Pages

#### 16. Main page: deck list
Build `index.html` and `js/view/index.js`. List every deck by name, with an "Edit" link (`edit.html?deck=<id>`) and a "Study" form. The form has a day field (whole number, minimum 1) and a button that goes to `study.html?deck=<id>&day=<n>`. Show an empty message when there are no decks. Escape deck names before they reach the DOM.
- Test: manual, with decks inserted through the console. Check an empty list and a name containing `<b>`.
- Depends on: 1, 5.

#### 17. Main page: create and delete decks
Add a "New deck" form and a delete button (with a confirm) to `index.html`. Save through `commit`.
- Test: manual. Reload keeps the changes.
- Depends on: 15, 16.

#### 18. Main page: profile link and pull button
Add the link to `profile.html`. When logged in, show a "Download from server" button that calls `pullFromServer`, asks for confirmation (it replaces local data), then redraws the list. Hide the button when logged out. Show errors in the page, not in `alert`.
- Test: manual, logged in and logged out.
- Depends on: 15, 16.

#### 19. Edit deck page: card list
Build `edit.html` and `js/view/edit.js`. Read `deck` from the query string. Show the deck name and a list of cards (front and back). Show a "deck not found" message and a link home for a bad id.
- Test: manual, with a good and a bad id.
- Depends on: 6, 16.

#### 20. Edit deck page: add card
Add a form with front and back fields. Submit adds the card through `commit` and redraws. Keep the focus on the front field after adding. Show a message for empty fields.
- Test: manual. Reload keeps the card.
- Depends on: 19, 15.

#### 21. Edit deck page: remove card
Add a remove button per card. Confirm first, then remove through `commit`.
- Test: manual. Reload keeps the removal.
- Depends on: 19, 15.

#### 22. Study page: setup and empty state
Build `study.html` and `js/view/study.js`. Read `deck` and `day`. Show an error and a home link for a missing deck or an invalid day. Start the session. If no card is due, show "No cards due on day N" with a home link.
- Test: manual. Check a bad deck, a bad day and a day with no due cards.
- Depends on: 11, 16.

#### 23. Study page: show front and flip
Show the front of the current card with a "Flip" button. After a flip, show the back and hide the Flip button. Show progress ("3 of 12").
- Test: manual.
- Depends on: 22.

#### 24. Study page: answer and advance
After the flip, show "Correct" and "Wrong" buttons. Each button calls `answerCard`, saves through `commit`, then shows the next front. The view uses the updated deck and keeps the session queue.
- Test: manual. Check box values in the console after answering. Reload and check they stayed.
- Depends on: 23, 15.

#### 25. Study page: end of session
When the queue ends, show "Session over" and a button back to `index.html`. Show a count of right and wrong answers.
- Test: manual with a three-card deck.
- Depends on: 24.

#### 26. Profile page: logged-out view
Build `profile.html` and `js/view/profile.js`. When logged out, show a connect form (server URL, app key, "Check" and "Save" buttons) and an email and password form with "Sign up" and "Login" buttons. On login, pull the server decks. On sign up, upload the local decks. Show progress and errors inline.
- Test: manual against a local BaaS. Check a wrong password, a bad URL and a new account.
- Depends on: 12, 13, 15.

#### 27. Profile page: logged-in view
When logged in, show the server URL, a "Log off" button and no connect form. Log off removes the auth key and keeps local decks, then reloads the page.
- Test: manual. Check that the decks are still on the main page after log off.
- Depends on: 26.

#### 28. Profile page: raw deck JSON field
In both views, show a textarea with the current state as formatted JSON and a "Save" button. Save runs `validateState`, shows the error text when it fails and calls `commit` when it passes. Never replace the local data on invalid input.
- Test: manual. Check valid JSON, broken JSON and valid JSON with the wrong shape.
- Depends on: 7, 15, 26.

### Offline and packaging

#### 29. Service worker
Add `sw.js` and `js/sw-register.js`, modeled on fpcl. List every page, script and stylesheet in the cache list. Bump the cache name when assets change. Register the worker on every page.
- Test: manual. Load the app, switch the browser to offline mode and reload each page.
- Depends on: 25, 28.

#### 30. Web manifest and icons
Add `manifest.json` and two icons (192 and 512 pixels). Link them from every page.
- Test: the browser reports the app as installable.
- Depends on: 29.

#### 31. Error and sync status messages
Replace any `alert` calls with an inline status element in the shared header. The element shows "Saved", "Saved locally, upload failed" and "Offline".
- Test: manual. Stop the BaaS and edit a card.
- Depends on: 15, 20.

### Wrap-up

#### 32. README
Document how to run the app (any static server), how to run `test.html`, how to set up a BaaS app key, and the Leitner rules.
- Test: a person follows the steps from a clean checkout.
- Depends on: 29.

#### 33. End-to-end manual test plan
Write `TESTING.md` with a checklist that covers each page, offline use, login, sync from two browsers and the Leitner schedule over days 1 to 16.
- Test: run the checklist once and fix any gaps it finds.
- Depends on: 31, 32.
