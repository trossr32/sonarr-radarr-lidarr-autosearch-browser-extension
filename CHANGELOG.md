# Servarr Auto Search (Sonarr, Radarr, Lidarr and Readarr)

All notable changes to this project will be documented in this file.

## 3.4.0

### Added

- Add a *Search Servarr for this link* context menu entry for links that identify a title: IMDb, TMDb, TheTVDB and MusicBrainz ids are searched for exactly, and TV release names (such as `Some.Show.S01E01`) search Sonarr for the show - ([PR#373](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/373)). Thanks to [manonstreet](https://github.com/manonstreet).
- Add NZBPlanet integration that injects a Radarr icon on movie pages and a Sonarr icon on series pages, searching by IMDb and TheTVDB id - ([PR#372](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/372)). Thanks to [manonstreet](https://github.com/manonstreet). This needs access to nzbplanet.net, so browsers may ask for the new permission when updating.

### Fixed

- Fixed "duplicate id" errors, and the context menu sometimes keeping older settings, when settings were saved several times in quick succession - ([PR#371](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/371)). Thanks to [manonstreet](https://github.com/manonstreet).
- Fixed TVmaze showing no icons on show, countdown and show directory pages after its redesign.

## 3.3.0

### Added

- Add Orpheus integration that injects a Lidarr icon on artist and album pages, searching for the artist name or for the artist and album title - ([PR#368](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/368)). Thanks to [patrickclery](https://github.com/patrickclery).
- Add Radarr and Sonarr icons to individual IPTorrents torrent pages, picking the app from the torrent's category and searching movies by IMDb id - ([PR#367](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/367)). Thanks to [patrickclery](https://github.com/patrickclery).
- Add an optional custom icon URL for each instance (Settings → Show advanced → Icon palette), so instances of the same type, such as a separate 4K Radarr, can be told apart. The built-in icon is used if the image can't be loaded - ([#355](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/355)).
- Add an optional shortcut key for the *Search Servarr* context menu entry (Context menu tab), for when the default letter clashes with another entry in the browser's menu - ([#361](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/361)).

### Changed

- Search links now pass the search term in the query string (`/add/new?term=fringe`) rather than as a path segment (`/add/new/fringe`). Every v3 and later Servarr app reads it natively, so the term no longer has to be typed into the search box, and titles containing dots are searched for exactly as written. Saved settings using the old default paths are upgraded automatically, and old path-style URLs (bookmarks, custom search engines) opened on a configured instance are forwarded to the new form.
- The API connection test now reports why it failed (rejected API key, no API at the address, not a Servarr instance) instead of a JSON parsing error.
- Lidarr and Readarr version detection no longer has an upper version limit, so a future major version won't fail the connection test.
- Unit tests now run against the extension's real code rather than copies of it.
- Updated dependencies, including the bundled jQuery (3.7.1 to 4.1.0) and Font Awesome (7.2.0 to 7.3.1), and Playwright for the integration tests.

### Fixed

- Fixed searches opening Sonarr v5's "page not found" page. Sonarr v5 only serves the exact add page, so the path-style search URL no longer worked - ([#354](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/354)), ([#356](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/356)).
- Fixed the API connection test failing with "Unexpected end of JSON input" on Radarr v7 (and any future Sonarr or Radarr major version) - ([PR#363](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/363)). Thanks to [manonstreet](https://github.com/manonstreet).
- Fixed the Trakt integration for the redesigned app.trakt.tv, including the discover listings - ([PR#351](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/351)). Thanks to [scottreed](https://github.com/scottreed).
- Fixed titles containing dots (e.g. "S.W.A.T.") producing a 404 on instances that still use a path-style search URL - ([PR#352](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/352)). Thanks to [vBm](https://github.com/vBm).
- Fixed Simkl showing no icons on its mobile layout - ([#350](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/350)).
- Fixed Metacritic showing no icons after its latest page redesign.
- Fixed SensCritique showing a second icon in the footer's app promotion heading.
- Fixed integration warnings being matched to integrations by list position rather than by id, which could show a warning against the wrong site.
- The IMDb integration tests now run against stubbed pages, because IMDb refuses automated browsers - ([#349](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/349)).

## 3.2.0

### Added

- Add TVMaze integration support for the /shows directory listing pages, injecting a Sonarr search icon on each show card - ([PR#343](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/343)). Thanks to [vBm](https://github.com/vBm).

### Fixed

- Fixed the TVMaze countdown page injecting the first show's name into every search icon; each icon now searches for its own show's name - ([PR#342](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/342)). Thanks to [vBm](https://github.com/vBm).
- Tightened the TVMaze /shows directory URL matcher so the trailing-slash variant is also matched and unrelated URLs containing the substring are not.

## 3.1.1

### Fixed

- Add Lidarr V3 version support to the API connection test.

## 3.1.0

### Added

- Add Wikipedia integration that injects Sonarr, Radarr and Lidarr icons on Wikipedia articles, classifying each article as a TV series, film or music artist/album from its page categories - ([PR#320](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/320)). Thanks to [bambinofresco](https://github.com/bambinofresco).

### Changed

- Updated build and test dependencies (Tailwind CSS, Font Awesome, Jest, Grunt, Playwright) and declared web-ext as a dev dependency.
- Raised the minimum supported Firefox version to 140 (desktop) / 142 (Android) and declared the `data_collection_permissions` manifest key (`none` — no data collected), to meet Firefox add-on store requirements for the built-in data-consent feature.
- Trakt is now community-supported. Trakt requires a paid subscription that the maintainer does not hold, so the Trakt integration can no longer be verified or maintained directly and now relies on community contributions. Its automated integration tests are skipped.

### Fixed

- Fixed styling in Firefox add-ons manager options view.
- Fixed test button not requesting permissions for servarr hosts in Firefox.
- Add SPA support to engines and activate to Trakt. Introduces a URL listener to detect client-side navigation and re-run the engines when the URL changes.
- Fixed the Metacritic integration broken by their site redesign (the search icon no longer appeared): detect Sonarr vs Radarr from the URL path, target the updated title markup, and re-run until the late-rendered hero title is present so the icon reliably injects.
- Made search-icon injection reliable on supported sites. They are now declared as manifest content scripts and injected by the browser at page load, instead of relying solely on programmatic injection from the background service worker, which could be delayed or missed under load (occasionally leaving no icon until the page was reloaded). The programmatic path is retained for configured Servarr instances and now clears its lock and retries if an injection is interrupted.
- Fixed the IPTorrents integration, whose host match never matched any page because the pattern was missing its top-level domain. It now covers IPTorrents across its common domains (.com, .net, .me, .eu, .ru) and the engine matches any IPTorrents TLD.
- Fixed the MusicBrainz integration picking up a link injected by a userscript instead of the canonical entry link; it now targets the entry's `bdi` element, with a fallback for browsers without `:has()` support - ([PR#316](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/316)). Thanks to [StormPooper](https://github.com/StormPooper).
- Fixed RateYourMusic album searches including an encoded newline (`%0A`) by trimming the album title before searching - ([PR#319](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/319)). Thanks to [Xeldarflo](https://github.com/Xeldarflo).

## 3.0.1

### Fixed

- Fix trakt integration ([#296](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/296))

## 3.0.0

### Changed

- Merge advanced tab functionality into the settings tab
- Allow addition and deletion of multiple Servarr instances
- Customise Servarr icon colours and names per instance
- Replace site integration configuration object array with an inheritable engine pattern to allow greater customisation of site integration behaviour
- Restrict extension permissions to only the enabled site integrations, allowing configured Servarr instances to be added as optional permissions
- Add a permissions tab to view and manage the extension's permissions
- Allow resetting all settings to their default values from the backup & restore tab
- Move Edge to MV3
- Split letterboxd functionality from only Radarr to Sonarr & Radarr

## 2.13.0

### Added

- UI update to use Font Awesome 7 icons and tailwindcss v4, removing Bootstrap dependency
- Add reviewer guide documentation
- Preload Servarr API status on options page load (shows version or error immediately)
- Backup & restore of settings from Options → Backup & restore tab (export to JSON; import with validation; merge or replace modes)

## 2.12.0

### Added

- Changes to allow the extension to run on Firefox Android - ([#113](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/113)). Thanks to [StormPooper](https://github.com/StormPooper).
- Add RateYouMusic integration - ([PR#269](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/pull/269)). Thanks to [Xeldarflo](https://github.com/Xeldarflo)

## 2.11.0

### Fixed

- Fixed Radarr/Sonarr `/add/new/{searchTerm}` fails to prefill search term - ([#255](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/255)). Thanks to [0xdevalias](https://github.com/0xdevalias).

## 2.10.0

### Fixed

- Fixed Rotten Tomatoes icon location selectors - ([#229](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/229)).
- Removed browser.tabs dependency in Firefox content script as it wasn't being used - ([#224](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/224)).
- Remove "Reviews" from metacritic title - ([#218](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/218)). Thanks to [theotherp](https://github.com/theotherp).

### Added

- Allow context menu to be disabled. ([#225](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/225)).

## 2.9.0

### Changed

- Migrate to manifest v3 for chromium browsers (Firefox staying on manifest v2 for now - [more info](https://blog.mozilla.org/addons/2024/03/13/manifest-v3-manifest-v2-march-2024-update/)). - ([#143](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/143)).
- Fixed Letterboxd missing Radarr icon - ([#193](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/193)). Thanks to [MozPri](https://github.com/MozPri).
- Fix bug where colon is replaced by "%3A". ([#196](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/196)). Thanks to [dynamiccookies](https://github.com/dynamiccookies).

## 2.8.8

### Added

- Add playwright tests for site integrations.

### Fixed

- Fix Trakt sonarr link.

## 2.8.7

### Fixed

- Icon missing for metacritic show overview and movies - ([#184](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/184)).
- Fixed broken Rotten Tomatoes integration due to site redesign - ([#185](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/185)).
- Fix imdb integration for media types of _other_. Fix to display both Sonarr and Radarr icons - ([#186](https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/186)).

## 2.8.6

### Changed

- Improved allocine integration. Thanks to [cyberden](https://github.com/cyberden).

## 2.8.5

### Fixed

- IMDB TV episode

## 2.8.4

### Fixed

- Fix Rotten Tomatoes Radarr logo prepend. Thanks to [3vanlock](https://github.com/3vanlock).
- Fix API testing for Lidarr v2.

## 2.8.3
  
### Changed

- Radarr v5 now accounted for when testing API connection.

### Fixed

- Fix Metacritic integration following their site redesign.
- Fix Trakt integration.

## 2.8.2

### Fixed

- Fix regex for username/password removal in domain matching. Thanks to [carsso](https://github.com/carsso).

## 2.8.1

### Fixed

- Fix Betaseries integration.  Thanks to <a href="https://github.com/carsso">carsso</a>.
- Revert change to manifest to allow all URLs again. This is required as the extension performs the automated searching on servarr pages and v2.8.0 broke this. (<a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/145">#145</a>)

## 2.8.0

### Added

- New feature: Limit extension permissions to integration sites only (<a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/145">#145</a>)
- New feature: Add release-group and release URLs for musicbrainz integration. Thanks to <a href="https://github.com/Pompiedom">Pompiedom</a>. (<a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/146">#146</a>).
- New feature: Add betaseries.com integration. Thanks to <a href="https://github.com/carsso">carsso</a>.
- New feature: Add primevideo.com integration. Thanks to <a href="https://github.com/carsso">carsso</a>.

### Fixed

- Adding user:password syntax handling in site domain & fixing grunt release on linux. Thanks to <a href="https://github.com/carsso">carsso</a>.

## 2.7.1

### Fixed

- TmdbId not parsed correctly from Trakt to Radarr search for some titles (https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/131)
- Icon not showing on IMDB <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/134">#134</a>

## 2.7.0

### Added

- Add Readarr integration to context menu

## 2.6.1

### Fixed

- Fix lidarr test failing

## 2.6.0

### Added

- MyAnimeList integration. (Thanks to <a href="https://github.com/dannyvink">dannyvink</a> for making this contribution.)

## 2.5.0

### Added

- New feature to allow absolute positioning of the servarr icon either anchored to the side of the page or floating at a user defined position. Only works when one instance of the icon should be injected to the page, otherwise falls back to default positioning. Unsure if this is a feature anyone will actually want to use, but if you find it useful or have any suggestions for improvement please let me know.

### Removed

- Remove 'tabs' permission for the extension as not required. Google took down the package because of this permission being included and not required, so this release should see the extension available on the Chrome Web Store soon.

### Fixed

- IMDb was not correctly identifying TV shows and was falling back to everything being identified as a movie when viewing the German version of the site.

## 2.4.2

### Fixed

- SensCritique config update following site redesign

## 2.4.1

### Fixed

- IMDB icon/search locator bug fix

## 2.4.0

### Added

- Allocin?? integration. (Thanks to <a href="https://github.com/ledge74">ledge74</a> for making this contribution.)
- SensCritique integration. (Thanks to <a href="https://github.com/ledge74">ledge74</a> for making this contribution.)

### Fixed

- Context menu wasn't updating correctly when servarr integrations were enabled or disabled. (<a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/86">#86</a>)

## 2.3.2

### Added

- Cater for Radarr v4 by amending the API url to include the /api/v3/ prefix. The extension will attempt with /api/v3/ first, then /api/ if it fails.

## 2.3.1

### Fixed

- Fix multiple lidarr icons showing on musicbrainz integration when activating browser tab

## 2.3.0

### Added

- IPTorrents integration.
- Last.fm integration.

### Fixed

- Servarr sites search term discovery in search URL was adding 'new' with no search parameter.
- Reduce z-index on Simkl icon to prevent it from displaying above the site header.

## 2.2.0

### Added

- Add simkl and metacritic integrations.
  
### Changed

- Change Radarr image from the version 0 logo to the version 3 logo.

### Fixed

- Fix trakt integration.

## 2.1.0

### Added

- Rotten tomatoes integration.
- Grunt added as a task runner and all external libs now added via npm.

### Changed

- Improved Trakt integration.
- Fully consolidate chromium and firefox dists.

### Fixed

- Potential bug found where waiting 1 second for the Servarr search input element to be available wasn't always long enough. Set the wait time when searching for a servarr search input element to 6 seconds and add debugging settings to allow increasing/decreasing this time.

## 2.0.0

### Added

- Add TV Calendar integration.
- Add functionality to call Sonarr, Radarr or Lidarr API to ascertain the version and automatically configure settings.
- Redesign option UI

### Changed

- Update jquery/bootstrap/font awesome to the latest versions.
- Refactor entire codebase to consolidate the Chromium and Friefox extensions using browser polyfills.
- Update code to use promises (async/await).
- Add jsdoc and improved comments throughout the code.

## 1.7.0

### Added

- Search by id from IMDb, TVDb, TMDb, Trakt and letterboxd

## 1.6.0

### Added

- Added a new debug tab to the options page which allows turning on logging to console for debugging/development.

### Fixed

- IMDB has a new design in beta which this fix caters for. The config for the old (current) layout is still included until the new IMDB design is fully released.

## 1.5.0

### Added

- Added letterboxd integration. (Thanks to <a href="https://github.com/aommm">aommm</a> for making this contribution.)

## 1.4.1

### Changes

- Optimise lidarr searching from the MusicBrainz integration to use id rather than artist name. Fixes <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/28">#28</a>

## 1.4.0

### Added

- Add MusicBrainz artist pages as a site integration for Lidarr.

## 1.3.2

### Fixed

- Fixes issue <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/21">#21</a> where the search input was rendering after the extension had tried to find the field. Code added to watch for the element being available prior to referencing.

## 1.3.1

### Fixed

- Fixes bug <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/22">#22</a> where context menu items were incorrectly displayed when certain integrations had been disabled.

## 1.3.0

### Added

- Add version documentation for v3 of Sonarr and Radarr following update in <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/1">#1</a>

### Fixed

- Couple of bug fixes

## 1.2.0

### Added

- Add TVmaze as an integration, both on a show page and the countdown results page. Fixes <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/13">#13</a>.

### Changed

- Change the settings paypal page to a ko-fi integration, fixes <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/12">#12</a>

### Fixed

- Fix mini-series bug on IMDB; fixes <a href="https://github.com/trossr32/sonarr-radarr-lidarr-autosearch-browser-extension/issues/10">#10</a>

## 1.1.0

### Added

- Add Sonarr and Radarr icon direct search links from TV or movie pages on IMDb, TVDb, TMDb & Trakt.

### Fixed

- Fix bug where searching for a term with multiple consecutive periods fails
- Fix bug where no search term results in a search
