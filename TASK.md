# Context

This repository contains an offline-first web application for a spaced
repetition learning system. It uses vanilla HTML, CSS and Javascript.
Reference application on `tmp/fpcl`.

# Task Description

**Goal**: implement common utilities on `js/view/common.js`

- `setCookie`, `getCookie`, `eraseCookie`.
- `getCurrentTheme`, `setExistingTheme` (swap stylesheet, honor `prefers-color-scheme`),
  `setTheme`, `toggleTheme` plus a `registerCycleThemeCallback` helper.
- Test: `setTheme` swaps the `<link id="pagestyle">` href and persists a cookie.

