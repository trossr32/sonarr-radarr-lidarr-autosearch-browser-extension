/**
 * see content/js/core.js for the versionConfig table and getVersionConfig
 */
let versionConfig = [
    {
        id: 'sonarr',
        configs: [
            {
                versionMatch: /^2(\.|$)/,
                searchPath: '/addseries/',
                searchInputSelector: '.add-series-search .x-series-search'
            },
            {
                versionMatch: /^([3-9]|\d{2,})(\.|$)/,
                searchPath: '/add/new/',
                searchInputSelector: 'input[name="seriesLookup"]'
            }
        ]
    },
    {
        id: 'radarr',
        configs: [
            {
                versionMatch: /^[02](\.|$)/,
                searchPath: '/addmovies/',
                searchInputSelector: '.add-movies-search .x-movies-search'
            },
            {
                versionMatch: /^([3-9]|\d{2,})(\.|$)/,
                searchPath: '/add/new/',
                searchInputSelector: 'input[name="movieLookup"]'
            }
        ]
    },
    {
        id: 'lidarr',
        configs: [
            {
                versionMatch: /^[0|1|2|3]/,
                searchPath: '/add/search/',
                searchInputSelector: 'input[name="searchBox"]'
            }
        ]
    }
];

/**
 * see core.js for code
 * @param {string} siteType
 * @param {string} version
 * @returns {VersionConfigItem}
 */
let getVersionConfig = (siteType, version) =>
    versionConfig
        .find(v => v.id === siteType)
        .configs
            .find(c => c.versionMatch.test(version));

describe('version_config', () => {
    test.each`
      siteType     | version            | expectedSearchPath
      ${'radarr'}  | ${'0.2.0.1480'}    | ${'/addmovies/'}
      ${'radarr'}  | ${'2.0.0.5'}       | ${'/addmovies/'}
      ${'radarr'}  | ${'3.0.0.4544'}    | ${'/add/new/'}
      ${'radarr'}  | ${'4.7.5.7809'}    | ${'/add/new/'}
      ${'radarr'}  | ${'5.2.6.8376'}    | ${'/add/new/'}
      ${'radarr'}  | ${'6.0.1.1'}       | ${'/add/new/'}
      ${'radarr'}  | ${'7.0.3.10918'}   | ${'/add/new/'}
      ${'radarr'}  | ${'8.0.0.1'}       | ${'/add/new/'}
      ${'radarr'}  | ${'10.0.0.1'}      | ${'/add/new/'}
      ${'radarr'}  | ${'20.0.0.1'}      | ${'/add/new/'}
      ${'sonarr'}  | ${'2.0.0.5344'}    | ${'/addseries/'}
      ${'sonarr'}  | ${'3.0.10.1567'}   | ${'/add/new/'}
      ${'sonarr'}  | ${'4.0.20.3014'}   | ${'/add/new/'}
      ${'sonarr'}  | ${'6.0.0.1'}       | ${'/add/new/'}
      ${'sonarr'}  | ${'7.0.0.1'}       | ${'/add/new/'}
      ${'sonarr'}  | ${'10.1.0.0'}      | ${'/add/new/'}
      ${'sonarr'}  | ${'20.0.0.1'}      | ${'/add/new/'}
      ${'lidarr'}  | ${'2.13.3.4711'}   | ${'/add/search/'}
    `(`$siteType $version resolves to search path '$expectedSearchPath'`, ({ siteType, version, expectedSearchPath }) => {
        expect(getVersionConfig(siteType, version).searchPath).toBe(expectedSearchPath);
    })

    test.each`
      siteType     | version
      ${'radarr'}  | ${'7.0.3.10918'}
      ${'sonarr'}  | ${'7.0.0.1'}
    `(`$siteType $version returns a config rather than undefined`, ({ siteType, version }) => {
        expect(getVersionConfig(siteType, version)).toBeDefined();
    })
  })
