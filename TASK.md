# Context

This project contains an offline-first web app to help with learning. It is written with vanilla HTML, CSS, and Javascript. It uses FPCL (`./tmp/fpcl`) as reference for its tech stack. It might use a backend called BaaS (source code on `./tmp/baas`).


# Ticket: Deck persistence model (js/model/decks.js)

**Goal:** Implement deck management functions utilizing localStorage for local state.

**Details:**
- `initDb`/`dropDb`, `uuidv4`, `deckIdKey`, `deckKey`.
- `getDecks` (parse `index` array), `getDeck`, `createDeck`, `deleteDeck`, `updateDeckName`.
- `exportDecks` (full local backup) and `importDecks(backup)` replacing local state.
- **Test:** Create/read/update/delete round-trips through `localStorage`; export then import restores state.

