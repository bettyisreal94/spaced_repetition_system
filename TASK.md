# Context

This project is a static web app for an offline-first learning tool.

# Ticket: project scaffolding and HTML shell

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
	  - Test: open `index.html` in a browser, no console errors, header renders. To be done by someone else.

