/**
 * Exercises the real versionConfig table and getVersionConfig from content/js/core.js
 */
const { loadExtensionScripts } = require('./helpers/load-extension-scripts');

const getVersionConfig = loadExtensionScripts().evaluate('getVersionConfig');

describe('version_config', () => {
    test.each`
      siteType                | version            | expectedSearchPath
      ${'radarr'}             | ${'0.2.0.1480'}    | ${'/addmovies/'}
      ${'radarr'}             | ${'2.0.0.5'}       | ${'/addmovies/'}
      ${'radarr'}             | ${'3.0.0.4544'}    | ${'/add/new?term='}
      ${'radarr'}             | ${'4.7.5.7809'}    | ${'/add/new?term='}
      ${'radarr'}             | ${'5.2.6.8376'}    | ${'/add/new?term='}
      ${'radarr'}             | ${'6.0.1.1'}       | ${'/add/new?term='}
      ${'radarr'}             | ${'7.0.3.10918'}   | ${'/add/new?term='}
      ${'radarr'}             | ${'8.0.0.1'}       | ${'/add/new?term='}
      ${'radarr'}             | ${'10.0.0.1'}      | ${'/add/new?term='}
      ${'radarr'}             | ${'20.0.0.1'}      | ${'/add/new?term='}
      ${'sonarr'}             | ${'2.0.0.5344'}    | ${'/addseries/'}
      ${'sonarr'}             | ${'3.0.10.1567'}   | ${'/add/new?term='}
      ${'sonarr'}             | ${'4.0.20.3014'}   | ${'/add/new?term='}
      ${'sonarr'}             | ${'5.0.0.3190'}    | ${'/add/new?term='}
      ${'sonarr'}             | ${'6.0.0.1'}       | ${'/add/new?term='}
      ${'sonarr'}             | ${'7.0.0.1'}       | ${'/add/new?term='}
      ${'sonarr'}             | ${'10.1.0.0'}      | ${'/add/new?term='}
      ${'sonarr'}             | ${'20.0.0.1'}      | ${'/add/new?term='}
      ${'lidarr'}             | ${'0.8.1.2135'}    | ${'/add/search?term='}
      ${'lidarr'}             | ${'2.13.3.4711'}   | ${'/add/search?term='}
      ${'lidarr'}             | ${'3.1.0.4875'}    | ${'/add/search?term='}
      ${'lidarr'}             | ${'4.0.0.1'}       | ${'/add/search?term='}
      ${'lidarr'}             | ${'10.0.0.1'}      | ${'/add/search?term='}
      ${'readarr_ebook'}      | ${'0.4.18.2805'}   | ${'/add/search?term='}
      ${'readarr_audiobook'}  | ${'2.0.0.1'}       | ${'/add/search?term='}
    `(`$siteType $version resolves to search path '$expectedSearchPath'`, ({ siteType, version, expectedSearchPath }) => {
        expect(getVersionConfig(siteType, version).searchPath).toBe(expectedSearchPath);
    });

    test.each`
      siteType     | version
      ${'radarr'}  | ${'7.0.3.10918'}
      ${'sonarr'}  | ${'7.0.0.1'}
    `(`$siteType $version returns a config rather than undefined`, ({ siteType, version }) => {
        expect(getVersionConfig(siteType, version)).toBeDefined();
    });

    test.each`
      siteType      | version
      ${'sonarr'}   | ${'1.0.0.1'}
      ${'radarr'}   | ${'1.0.0.1'}
      ${'sonarr'}   | ${''}
      ${'sonarr'}   | ${'not-a-version'}
      ${'unknown'}  | ${'4.0.0.1'}
    `(`'$siteType' '$version' has no config and doesn't throw`, ({ siteType, version }) => {
        expect(getVersionConfig(siteType, version)).toBeUndefined();
    });
});
