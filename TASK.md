# Context

This project contains an offline-first web app to help with learning. It is written with vanilla HTML, CSS, and Javascript. It uses FPCL (`./tmp/fpcl`) as reference for its tech stack. It might use a backend called BaaS (source code on `./tmp/baas`).

There is an example BaaS instance running on `http://localhost:7780` with an example app whose `app_auth_key` is `eyJhbGciOiJIUzI1NiJ9.eyJhcHBfaWQiOjF9.xPvKH1hmwPpHX0sQV0aLg0k-YjQUpt6PBBmThj5j1M8`.

# Ticket: BaaS API client (`baas__` functions in `js/model/users.js`)

**Goal:** Implement the core client functions for communicating with the BaaS endpoints.

**Details:**
- `baas__auth`, `baas__createUser` POSTing to `/users/login` and `/users/signup` with `{app_auth_key, email, password}`.
- `baas__downloadDeck` (GET `/users/files`, header `x-filename: decks.json`) and `baas__uploadDeck` (POST `/users/files`, raw JSON body) using the `x-user-auth-key` header.
- Every request wraps JSON parsing and normalizes responses to a callback payload `{data|error}`.
- **Test:** Point at a running BaaS instance (example available on and assert the request body/headers and that the returned `auth_key` is surfaced.

