# Context

This project contains an offline-first web app to help with learning. It is written with vanilla HTML, CSS, and Javascript. It uses FPCL (`./tmp/fpcl`) as reference for its tech stack. It might use a backend called BaaS (source code on `./tmp/baas`).

# Ticket Description

**Goal:** Implement local storage handlers for BaaS URL and Auth keys, and define public API wrappers supporting offline fallback.

**Details:**
- `getServerUrl`/`setServerUrl` (localStorage `baas_url`), `getBaasAppAuthKey`/`setBaasAppAuthKey` (localStorage `baas_app_auth_key`).
- `testServer(url, callback)` hitting `/health`.
- `logIn`, `logOff`, `isUserLoggedIn` (localStorage `auth_key`).
- Public `auth`, `createUser`, `downloadDeck`, `uploadDeck` that no-op with an offline response when offline mode is set, otherwise delegate to the `baas__` functions.
- **Test:** offline flag returns an offline callback; `isUserLoggedIn` reflects the stored key.

