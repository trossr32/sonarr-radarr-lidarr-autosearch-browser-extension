# ORCHESTRATOR.md

Purpose
- This file is the durable source of truth for repository context used by the orchestrator workflow.
- Keep this document updated as architecture, conventions, risks, and decisions evolve.
- When chat context is compacted, restore working context from here first.

Scope And Rules
- Orchestrator does not implement tasks directly by default.
- For each requested task, spawn one or more subagents with explicit ownership and boundaries.
- Subagent prompts must include: goal, owned files, forbidden files, conventions, and verification steps.
- After subagents complete: review outputs, capture new insights here, and update decisions/risks.

Current Baseline (2026-03-22)

Repository Overview
- Browser extension for Servarr workflows (Sonarr/Radarr/Lidarr/Readarr):
  - Search prefill from Servarr URL patterns.
  - Context-menu search from selected text.
  - Third-party site icon/link injections for direct Servarr search.
- Cross-browser dual-manifest setup:
  - Chromium MV3 service worker runtime.
  - Firefox MV2 background/event page runtime.

Runtime Entry Points
- Chromium MV3 background: src/eventPage.chrome.js
- Firefox MV2 background: src/eventPage.js
- Content runtime orchestrator: src/content/js/content_script.js
- Engine registry bootstrap: src/content/engines/index.js
- Engine factory/helpers: src/content/engines/default.js
- Popup UI: src/popup.html + src/content/js/popup.js
- Options UI shell: src/options.html + src/content/js/options.js

Core Module Boundaries
- src/content/js/core.js
  - Default settings schema.
  - getSettings/setSettings/resetSettings.
  - Storage migration-on-read behavior.
  - API probing and version-based selector/path autopopulation.
  - Search URL building (buildServarrSearchUrl) shared by the content script and both backgrounds.
  - Shared logging utilities.
- src/content/js/content_script.js
  - runServarrSearchInjection for Servarr pages.
  - runEngines for integration pages.
  - SPA URL-change detection and reinjection flow.
- src/content/engines/default.js
  - Declarative DefaultEngine pattern for integrations.
  - Candidate discovery and insertion mechanics.
  - Dedupe attributes for safe reinjection.
- src/content/engines/integrations/*.js
  - Per-site selectors and search-term extraction rules.
  - Some integrations have defer and SPA config.
- src/content/js/options-*.js
  - Tab-specific options logic:
    - settings, integrations, custom icons, context menu, debug, backup/restore, permissions.

Settings Model
- Primary storage key: sonarrRadarrLidarrAutosearchSettings
- Stored in browser.storage.sync.
- Main branches:
  - sites[] (instance configs: id/type/name/domain/searchPath/searchInputSelector/apiKey/icon/etc.)
  - integrations[] (enabled toggle per integration id)
  - config (enabled, contextMenu, debug, wait/retry, custom icon mode)
  - injectedIconConfig (floating/anchored placement and style)
- Migration strategy is additive/defaulting at read/write time (no strict schema migration framework).

Build And Packaging
- Task runner: Grunt (Gruntfile.js)
- Build outputs:
  - dist/chromium
  - dist/firefox
- Build pipeline includes:
  - copy source + vendor assets
  - Tailwind build for both targets
  - packaging script (PowerShell on Windows, bash on non-Windows)

Dependencies (High Signal)
- jQuery, webextension-polyfill, spectrum-colorpicker2, Font Awesome, Tailwind.
- Jest for unit tests.
- Playwright (tests/playwright package) for integration tests.

Test Architecture
- Unit tests (run against the real src scripts via tests/unit-tests/helpers/load-extension-scripts.js):
  - tests/unit-tests/servarr_search_url.test.js
  - tests/unit-tests/version_config.test.js
  - tests/unit-tests/core_settings.test.js
- Integration tests:
  - tests/playwright/site.integrations.tests/*.spec.ts
  - fixtures load extension from dist/chromium in persistent Chromium context
  - helpers include hard reload and Trakt cookie overlay handling
  - sites that need a login or refuse automated browsers (IPTorrents, Orpheus, IMDb) are tested against stubbed pages served with context.route

Conventions And Patterns
- Legacy JS + jQuery style; no app bundler/transpilation pipeline.
- Engine registration contract:
  - engine.id must match settings.integrations[].id to be runnable.
- Dedupe/marker pattern:
  - data-servarr-icon and data-servarr-ext-{siteId}-completed attributes.
- Browser compatibility wrappers are common in permissions/runtime APIs.
- Prefer minimal, targeted changes over broad refactors.

Known Fragile Areas
- SPA sites and timing-sensitive reinjection (Trakt, Metacritic).
- Selector brittleness on third-party DOM changes.
- Cross-browser permissions behavior (Chrome callback APIs vs Firefox/browser promises).
- Servarr search input wait/retry tuning can regress behavior if changed globally.
- Integration regressions often require site-specific adjustments.
- Bot protection (IMDb 403, Cloudflare on Trakt/SensCritique) can fail live Playwright specs without any regression; confirm in a normal browser before changing an engine. The SensCritique spec skips its live tests when it is served the bot check and keeps one stubbed test for the engine logic; never work around a bot check.
- Mobile user agents can get a completely different server-rendered DOM (Simkl): desktop-only selectors silently inject nothing on phones.

Known Inconsistencies To Watch
- Version mismatch risk:
  - package.json version may diverge from manifest/changelog release line.

Critical Path Files
- src/content/js/content_script.js
- src/content/engines/default.js
- src/content/js/core.js
- src/eventPage.chrome.js
- src/eventPage.js
- src/content/js/options-1-settings.js
- src/content/js/options-2-site-integrations.js
- src/content/engines/integrations/*.js
- src/manifest-chromium/manifest.json
- src/manifest-firefox/manifest.json
- Gruntfile.js
- tests/playwright/**/*

Subagent Execution Template
- Goal:
- Owned files (allowed to modify):
- Forbidden files (must not touch):
- Constraints/conventions:
  - Keep edits minimal and localized.
  - Preserve existing behavior unless explicitly requested.
  - Respect MV2/MV3 parity where relevant.
  - Follow existing naming/marker patterns.
- Verification:
  - Run only targeted tests first.
  - If behavior is integration-specific, add/adjust matching Playwright spec.
  - Summarize risks and any unverified assumptions.

Review Checklist For Subagent Output
- Did changes stay within owned files?
- Any unintended architecture or API contract changes?
- Any selector/timing regressions introduced?
- MV2/MV3 parity maintained where required?
- Tests added/updated and relevant tests executed?
- Clear rollback or follow-up noted for uncertain areas?

Decisions Log
- 2026-03-22: Established orchestrator-first workflow; default behavior is subagent delegation instead of direct implementation.
- 2026-03-22: Added this ORCHESTRATOR.md as persistent context anchor for compaction resilience.
- 2026-07-03: Documented the standard release process for contributor PRs into staging (version bump locations, changelog format, contributor credits) in CLAUDE.md "Release process".
- 2026-07-03: TVMaze /shows directory engine (PR#343) matcher tightened to a regex (`/tvmaze\.com\/shows\/?($|[?#])/i`) covering the trailing-slash variant while still excluding show detail pages.
- 2026-07-03: Built the arrsearch.app website in `docs/` (static HTML/CSS/JS, no build step) to replace the Jekyll-rendered README on GitHub Pages; `_config.yml` deleted. Pages source must be switched to `master:/docs`. Site is canonical for user docs; wiki remains canonical for contributor docs. See CLAUDE.md "Website (docs/)".
- 2026-08-25: Simkl (issue #350) serves a separate mobile layout to mobile user agents (body gets `simkl-is-mobile`; `td.SimklTVDetailPoster` is replaced by `.simkltvdetailmobilehead*` divs), so the tv/movie detail engines injected nothing on phones. Added `simkl-tv-mobile` / `simkl-movie-mobile` engine variants keyed on `div.simkltvdetailmobileheadinfotopleft`; desktop and mobile variants coexist because each one's container selector only exists in its own layout. Icons are appended to the poster's parent column and absolutely positioned over the poster rather than injected into it, because the mobile poster carries Simkl's `openLogin` class and any click inside it opens the login overlay. The mobile calendar reuses the desktop table markup and was never affected.
- 2026-08-25: Playwright device emulation for extension specs goes through `emulateMobile(page)` in `tests/playwright/helpers.ts` (CDP `Emulation.*` overrides), since the extension runs in a persistent context that has no per-test `devices` support.
- 2026-09-25: Trakt engine rewritten for the app.trakt.tv SvelteKit redesign. Detail pages: icon prepended to `.trakt-summary-title h1`; IMDb links only exist in the details drawer (`?view=details`), so the search term is `imdb:tt…` when present, else the title (drawer toggles change the URL, so the SPA watcher re-runs and upgrades the link). Listings moved to `/discover/*` with mixed `?mode=show|movie|media`; cards are routed per card via `:has(a.trakt-link[href^="/shows/"|"/movies/"])` and the icon goes in `.trakt-card-action-bar`. The first `runEngines()` usually fires before the SPA renders, cards fill lazily on scroll, and navigation keeps the old page rendered ~2s before swapping, so trakt.js runs a Trakt-only MutationObserver (150ms debounce) that keys each title/card by its search term (`data-servarr-trakt-key`), clears stale icons when a key changes, and calls `runEngines()` (bare name, not `window.runEngines`, for Firefox sandbox safety). Engines have no `deferMs`; detail terms are skipped until `og:url` matches the URL.
- 2026-12-20: Added the Orpheus integration as two engines (artist, album) sharing the id `orpheus`. New entries must go last in `defaultSettings.integrations`, because `getSettings` restores `warning` text by array index. `tests/playwright/site.integrations.tests/orpheus.spec.ts` runs the built extension against locally served pages, because Orpheus needs a login.
- 2026-12-22: Search links are query-style by default (`/add/new?term=`, `/add/search?term=`) for every v3+ Servarr app (issues #354/#356). Sonarr v5 moved to a router that only matches the exact add page, so the path-style `/add/new/<term>` is a "page not found" there, and every v3+ UI already reads `?term=` natively. Consequences: `runServarrSearchInjection` no longer types into the search input for query-style paths (the selector is only used by legacy path-style paths such as `/addseries/`); it forwards a path-style URL opened on a query-style instance to the query form (`getQueryStyleRedirectUrl`). Stored settings holding the old defaults are upgraded on read via `legacySearchPaths` in `getSettings`. All search links are built by `buildServarrSearchUrl` in core.js (content script and both event pages); dots are only stripped (`sanitizeSearchTerm`, PR#352) for path-style paths, because Servarr serves any path containing a dot as a static file.
- 2026-12-22: `callApi` checks `response.ok` and reports the cause (rejected key / 404 / not JSON) instead of a JSON parsing error; an unrecognised version no longer fails the call, a 401/403 is not retried against the legacy API, and when both API URLs fail the v3 failure is the one reported (issue #362). Version matchers have no upper bound for any app.
- 2026-12-22: `getSettings` matches stored integrations to defaults by id when restoring `warning` text (it used the array index), so new integrations no longer have to be appended last.
- 2026-12-22: Per-instance custom icon (`site.icon.customUrl`, issue #355) is a plain http(s) image URL validated by `sanitizeCustomIconUrl` (icons.js) and used directly as the image source; both injection paths fall back to the built-in icon if it fails to load (bad URL or the host page's CSP). Deliberately not stored as a data URI: the whole settings object is one `storage.sync` item with an 8KB limit.
- 2026-12-22: Context menu access key (`config.contextMenuAccessKey`, issue #361) is applied to the top-level entry by `applyMenuAccessKey` (core.js) using the `&` marker; empty keeps the browser default. Applied in both event pages.
- 2026-12-22: Metacritic rebuilt its pages again (Tailwind, no BEM classes); the title is now matched by `[data-testid="hero-title"] h1` as well as the previous `product-hero__title` wrapper. SensCritique added a second `<h1>` in its footer app promo, so its engines target `h1:not([class*="HeroSection"])`.
- 2026-12-22: IMDb returns 403 (or a CAPTCHA) to automated browsers, so `imdb.spec.ts` serves stubbed title pages via `context.route` (same pattern as the IPTorrents and Orpheus specs) - it guards the engine logic but cannot detect IMDb DOM changes (issue #349). Do not work around bot detection in tests; stub or skip instead.
- 2026-12-22: Unit tests load the real `icons.js`/`core.js` into a `vm` context via `tests/unit-tests/helpers/load-extension-scripts.js` instead of mirroring code; `servarr-search.spec.ts` covers the Servarr-page content script flow by loading the built content scripts into a routed stand-in page (the extension can't be granted a Servarr host from a test). `options.spec.ts` drives the real options page (`chrome-extension://<id>/options.html`) for the custom icon URL and menu shortcut key fields, with the icon and target page served by routes.
- 2026-12-29: Context menu rebuilds are queued in `buildMenus` (PR#371), because install, tab events and settings saves can overlap. Links have a separate menu tree from selected text (PR#373), because Firefox applies `targetUrlPatterns` to the whole entry. `linkTargetPatterns` (what the menu is offered on) and `getSearchTermFromUrl` (what is searched for) in core.js must stay in step: a link that matches only the pattern gives an entry that does nothing when clicked. TMDb ids are only offered to the matching app, as movies and shows are numbered separately.
- 2026-12-29: Added the NZBPlanet integration (PR#372) as two engines (movie, series) sharing the id `nzbplanet`, tested against stubbed pages because the site needs a login.
- 2026-12-29: TVmaze redesigned its site (Tailwind, `tvm-*` classes), so its engines match `.tvm-show-header h1`, `.tvm-countdown-card-title` and `h2.tvm-show-card-title` as well as the previous selectors. Show subpages (cast, episodes) use a different heading ("Fringe - Cast") and deliberately get no icon.

Open Risks Queue
- Monitor SPA engines for recurrent regressions on Trakt/Metacritic.
- Track version metadata consistency across package.json, manifests, and changelog.
- Expand unit coverage around settings migration and permissions edge cases.

Update Protocol
- After every meaningful task:
  - Append a brief decision or discovery.
  - Update fragile areas and critical-path files if changed.
  - Record any new convention a future subagent should follow.
