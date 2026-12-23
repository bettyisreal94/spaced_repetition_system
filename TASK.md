# Context

This project contains an offline-first web app to help with learning. It is written with vanilla HTML, CSS, and Javascript. It uses FPCL (`./tmp/fpcl`) as reference for its tech stack. It might use a backend called BaaS (source code on `./tmp/baas`).



# Ticket: Service Worker and PWA Manifest

- `sw.js` that caches all local assets on install, clears stale caches on activate
  and serves cached-first on GET for same-origin fetches.
- `manifest.json` with name, `start_url: ./index.html`, `standalone` display,
  background/theme colors and 192/512 icons in `img/`.
- `js/sw-register.js` registering the service worker when supported.
- Test: app loads offline after first visit; manifest installs as a PWA.

