/**
 * API request variables
 * @typedef {Object} ApiRequest
 * @property {string} siteId - (sonarr / radarr / lidarr)
 * @property {string} endpoint - (Version / Status / Lookup / GetEntity / SetEntity / QualityProfiles)
 */

/**
 * An API response
 * @typedef {Object} ApiResponse
 * @property {Object} data - the API response
 * @property {ApiRequest} request - the API method request variables
 * @property {bool} success - success flag
 * @property {string} error - error details
 */

/**
 * All settings
 * @typedef {Object} Setting
 * @property {SiteSetting[]} sites - all site settings
 * @property {Integration[]} integrations - all integrations
 * @property {InjectedIconConfig} injectedIconConfig - injected icon type and position configuration
 * @property {bool} enabled - is enabled
 * @property {bool} contextMenu - whether to show context menu
 * @property {string} contextMenuAccessKey - keyboard access key for the top level context menu entry (empty for the browser default)
 * @property {bool} debug - log to console
 * @property {int} searchInputWaitForMs - jQuery selector for the search input on the search page
 * @property {int} searchInputMaxAttempts - text that is shown for this site's entry in the context menu
 * @property {bool} customIconPosition - The type of injected icon. 'false' injects in the element defined in the config. 'true' injects a custom icon.
 */

/**
 * A Servarr site setting
 * @typedef {Object} SiteSetting
 * @property {string} id - site identifier (sonarr / radarr / lidarr)
 * @property {string} domain - site domain
 * @property {bool} enabled - is enabled
 * @property {string} searchPath - URL path to the site search / add new page
 * @property {string} searchInputSelector - jQuery selector for the search input on the search page
 * @property {string} menuText - text that is shown for this site's entry in the context menu
 * @property {string} apiKey - API key
 * @property {bool} autoPopAdvancedFromApi - whether the search path / selector settings should be updated from the API
 * @property {SiteIconConfig} icon - icon configuration
 */

/**
 * Site icon configuration
 * @typedef {Object} SiteIconConfig
 * @property {string} type - (sonarr / radarr / lidarr / readarr)
 * @property {string} fg - foreground colour
 * @property {string} bg - background colour
 * @property {string} [customUrl] - optional http(s) URL of an image to show instead of the built-in icon
 */

/**
 * A site integration
 * @typedef {Object} Integration
 * @property {string} id - integration identifier
 * @property {string} name - integration name
 * @property {string} image - logo
 * @property {bool} enabled - is enabled
 */

/**
 * All instance API specific configurations
 * @typedef {ApiConfig[]} ApiConfigs
 */

/**
 * API configuration endpoints for a Servarr instance
 * @typedef {Object} ApiConfig
 * @property {string} id - site identifier (sonarr / radarr / lidarr)
 * @property {ApiConfigEndpoint[]} endpoints - API endpoints for the Servarr instance
 */

/**
 * API configuration endpoint details
 * @typedef {Object} ApiConfigEndpoint
 * @property {string} key - identifier
 * @property {string} value - API URL part
 */

/**
 * All site version specific configurations
 * @typedef {VersionConfig[]} VersionConfigs
 */

/**
 * Version configurations for a site
 * @typedef {Object} VersionConfig
 * @property {string} id - site identifier (sonarr / radarr / lidarr)
 * @property {VersionConfigItem[]} configs - configs for all versions to be matched against current version
 */

/**
 * Version configuration for a site version
 * @typedef {Object} VersionConfigItem
 * @property {string} versionMatch - regex pattern to match against the site version
 * @property {string} searchPath - URL path to the site search / add new page
 * @property {string} searchInputSelector - jQuery selector for the search input on the search page
 */

/**
 * Version configuration for a site version
 * @typedef {Object} InjectedIconConfig
 * @property {string} type - 'anchored' for left or right side anchoring, 'floating' for floating.
 * @property {string} side - 'left' or 'right'. for anchored this sets which side is anchored to, for floating this combined with the sideOffset sets the absolute horizontal position.
 * @property {string} sideOffset - for floating only. this combined with the side sets the absolute horizontal position.
 * @property {string} position - 'top' or 'bottom'. for anchored and floating this combined with the positionOffset sets the absolute vertical position.
 * @property {string} positionOffset - this combined with the position sets the absolute vertical position.
 * @property {string} backgroundColor - The background colour of the icon container.
 * @property {string} fontColor - The font colour of the icon container.
 */

/**
 * Global variables
 */
// Minimal browser API shim for non-extension (file://) contexts used in Playwright tests.
if (typeof browser === 'undefined') {
    // eslint-disable-next-line no-var
    var browser = {};
    browser._listeners = { storage: [] };
    browser.storage = {
        _data: {},
        sync: {
            get: async (keys) => {
                if (typeof keys === 'object') {
                    const result = {};
                    for (const k in keys) {
                        result[k] = browser.storage._data[k] || keys[k];
                    }
                    return result;
                }
                return browser.storage._data;
            },
            set: async (obj) => {
                const changes = {};
                for (const k in obj) {
                    changes[k] = { oldValue: browser.storage._data[k], newValue: obj[k] };
                }
                Object.assign(browser.storage._data, obj);
                browser._listeners.storage.forEach(fn => fn(changes, 'sync'));
            }
        }
    };
    browser.storage.onChanged = { addListener: (fn) => browser._listeners.storage.push(fn) };
    browser.runtime = { connect: () => ({ postMessage: () => {}, onMessage: { addListener: () => {} } }) };
    browser.contextMenus = null;
}

let sessionId,
    defaultSettings = {
        sites: [
            {
                id: 'sonarr',
                type: 'sonarr',
                name: 'Sonarr',
                domain: 'http://my.sonarr-url.domain:8989',
                enabled: true,
                searchPath: '/add/new?term=',
                searchInputSelector: 'input[name="seriesLookup"]',
                menuText: 'Search Sonarr for tv',
                apiKey: '',
                autoPopAdvancedFromApi: true,
                icon: {
                    type: 'sonarr',
                    fg: '#0cf',
                    bg: '#eee'
                }
            }, {
                id: 'radarr',
                type: 'radarr',
                name: 'Radarr',
                domain: 'http://my.radarr-url.domain:7878',
                enabled: true,
                searchPath: '/add/new?term=',
                searchInputSelector: 'input[name="movieLookup"]',
                menuText: 'Search Radarr for movie',
                apiKey: '',
                autoPopAdvancedFromApi: true,
                icon: {
                    type: 'radarr',
                    fg: '#ffc230',
                    bg: '#24292e'
                }
            }, {
                id: 'lidarr',
                type: 'lidarr',
                name: 'Lidarr',
                domain: 'http://my.lidarr-url.domain:8686',
                enabled: true,
                searchPath: '/add/search?term=',
                searchInputSelector: 'input[name="searchBox"]',
                menuText: 'Search Lidarr',
                apiKey: '',
                autoPopAdvancedFromApi: true,
                icon: {
                    type: 'lidarr',
                    fg: '#009252',
                    bg: '#e5e5e5'
                }
            }, {
                id: 'readarr_ebook',
                type: 'readarr_ebook',
                name: 'Readarr (ebook)',
                domain: 'http://my.readarr-ebook-url.domain:8787',
                enabled: false,
                searchPath: '/add/search?term=',
                searchInputSelector: 'input[name="searchBox"]',
                menuText: 'Search Readarr (ebook)',
                apiKey: '',
                autoPopAdvancedFromApi: true,
                icon: {
                    type: 'readarr',
                    fg: '#8e2222',
                    bg: '#eee'
                }
            }, {
                id: 'readarr_audiobook',
                type: 'readarr_audiobook',
                name: 'Readarr (audiobook)',
                domain: 'http://my.readarr-audiobook-url.domain:8788',
                enabled: false,
                searchPath: '/add/search?term=',
                searchInputSelector: 'input[name="searchBox"]',
                menuText: 'Search Readarr (audiobook)',
                apiKey: '',
                autoPopAdvancedFromApi: true,
                icon: {
                    type: 'readarr',
                    fg: '#8e2222',
                    bg: '#eee'
                }
            }
        ],
        integrations: [
            {
                id: 'imdb',
                name: 'IMDb',
                image: 'imdb.png',
                enabled: true
            },
            {
                id: 'tmdb',
                name: 'TMDb',
                image: 'tmdb.svg',
                enabled: true
            },
            {
                id: 'tvdb',
                name: 'tvdb',
                image: 'tvdb.png',
                enabled: true
            },
            {
                id: 'trakt',
                name: 'Trakt',
                image: 'trakt.png',
                enabled: true,
                warning: 'Trakt requires a subscription. The developer does not maintain an active account. This integration is entirely community supported.'
            },
            {
                id: 'tvmaze',
                name: 'TVmaze',
                image: 'tvmaze.png',
                enabled: true
            },
            {
                id: 'musicbrainz',
                name: 'MusicBrainz',
                image: 'musicbrainz.svg',
                enabled: true
            },
            {
                id: 'letterboxd',
                name: 'Letterboxd',
                image: 'letterboxd.svg',
                enabled: true
            },
            {
                id: 'tvcalendar',
                name: 'TV Calendar',
                image: 'tvcalendar.png',
                enabled: true
            },
            {
                id: 'rottentomatoes',
                name: 'Rotten Tomatoes',
                image: 'rotten-tomatoes.svg',
                enabled: true
            },
            {
                id: 'metacritic',
                name: 'metacritic',
                image: 'metacritic.svg',
                enabled: true
            },
            {
                id: 'simkl',
                name: 'simkl',
                image: 'simkl.png',
                enabled: true
            },
            {
                id: 'iptorrents',
                name: 'IPTorrents',
                image: 'iptorrents.png',
                enabled: true,
                warning: 'IPTorrents requires an account to be actively used or it is removed. The developer does not maintain an active account. This integration is entirely community supported.'
            },
            {
                id: 'lastfm',
                name: 'last.fm',
                image: 'lastfm.png',
                enabled: true
            },
            {
                id: 'allocine',
                name: 'Allociné',
                image: 'allocine.png',
                enabled: true              
            },
            {
                id: 'senscritique',
                name: 'SensCritique',
                image: 'senscritique.png',
                enabled: true
            },
            {
                id: 'betaseries',
                name: 'BetaSeries',
                image: 'betaseries.png',
                enabled: true,
                warning: 'This integration was created by a community member for the French version of the website and is not maintained by the developer.'
            },
            {
                id: 'primevideo',
                name: 'Prime Video',
                image: 'primevideo.png',
                enabled: true,
                error: 'This integration is currently broken (2025-09) as it\'s not possible to determine a servarr instance identifier, or a reliable servarr search term from the page source.'
            },
            {
                id: 'myanimelist',
                name: 'MyAnimeList',
                image: 'myanimelist.png',
                enabled: true
            },
            {
                id: 'rateyourmusic',
                name: 'Rate Your Music',
                image: 'rateyourmusic.jpg',
                enabled: true,
                warning: 'This integration was created by a community member and is not maintained by the developer due to the site blocking VPN traffic.'
            },
            {
                id: 'wikipedia',
                name: 'Wikipedia',
                image: 'wikipedia.svg',
                enabled: true
            },
            {
                id: 'orpheus',
                name: 'Orpheus',
                image: 'orpheus.png',
                enabled: true,
                warning: 'Orpheus requires an account to be viewed. The developer does not maintain an active account. This integration is entirely community supported.'
            },
            {
                id: 'nzbplanet',
                name: 'NZBPlanet',
                image: 'nzbplanet.svg',
                enabled: true,
                warning: 'NZBPlanet requires an account to be viewed. The developer does not maintain an active account. This integration is entirely community supported.'
            }
            // {
            //     id: 'nextepisode',
            //     name: 'Next Episode',
            //     image: 'nextepisode.png',
            //     enabled: true
            // }
        ],
        injectedIconConfig: {
            type: 'anchored', // anchored, floating
            side: 'left', // left, right
            sideOffset: '5%',
            position: 'bottom', // top, bottom
            positionOffset: '5%',
            backgroundColor: '#222',
            fontColor: '#fff',
        }, 
        config: {
            enabled: true,
            contextMenu: browser.contextMenus != null,
            contextMenuAccessKey: '',
            debug: false,
            searchInputWaitForMs: 300,
            searchInputMaxAttempts: 20,
            customIconPosition: false
        }
    },
    /* may need to expand this out differently for use with v3, as adding a v3 to the URL for a v3 of radarr or sonarr gives some more or different info. 
     * the issue is the version can only be detected from the API, and you can't call a different API version without first knowing the version!
     * may need to do v3 try and fallback, or call the base, save the version setting and use going forward? 
     * Will need to do periodic checks for updates, but this will be done anyway for checking search path / selector configs.
     * For now we're only interested in the version so leaving as is.
     */ 
    apiConfig = [
        {
            id: 'sonarr',
            endpoints: [
                {
                    key: 'Version',
                    value: 'system/status'
                },
                {
                    key: 'Status',
                    value: 'system/status'
                },
                {
                    key: 'QualityProfiles',
                    value: 'profile'
                }
            ]
        },
        {
            id: 'radarr',
            endpoints: [
                {
                    key: 'Version',
                    value: 'system/status'
                },
                {
                    key: 'Status',
                    value: 'system/status'
                },
                {
                    key: 'QualityProfiles',
                    value: 'qualityProfile'
                }
            ]
        },
        {
            id: 'lidarr',
            endpoints: [
                {
                    key: 'Version',
                    value: 'v1/system/status'
                },
                {
                    key: 'Status',
                    value: 'v1/system/status'
                },
                {
                    key: 'QualityProfiles',
                    value: 'v1/qualityprofile'
                }
            ]
        },
        {
            id: 'readarr_ebook',
            endpoints: [
                {
                    key: 'Version',
                    value: 'v1/system/status'
                },
                {
                    key: 'Status',
                    value: 'v1/system/status'
                },
                {
                    key: 'QualityProfiles',
                    value: 'v1/qualityprofile'
                }
            ]
        },
        {
            id: 'readarr_audiobook',
            endpoints: [
                {
                    key: 'Version',
                    value: 'v1/system/status'
                },
                {
                    key: 'Status',
                    value: 'v1/system/status'
                },
                {
                    key: 'QualityProfiles',
                    value: 'v1/qualityprofile'
                }
            ]
        }
    ],
    /* Search paths ending in '?term=' are "query-style": the Servarr UI reads the term itself, so nothing has to be typed
     * into the search input. Every v3+ UI supports it, and Sonarr v5 supports nothing else (its router only matches the exact
     * add page, so the old '/add/new/<term>' form is a 404 there). Only the legacy (pre v3) UIs still need a path-style URL
     * plus a search input selector.
     */
    versionConfig = [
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
                    searchPath: '/add/new?term=',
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
                    searchPath: '/add/new?term=',
                    searchInputSelector: 'input[name="movieLookup"]'
                }
            ]
        },
        {
            id: 'lidarr',
            configs: [
                {
                    versionMatch: /^\d+(\.|$)/,
                    searchPath: '/add/search?term=',
                    searchInputSelector: 'input[name="searchBox"]'
                }
            ]
        },
        {
            id: 'readarr_ebook',
            configs: [
                {
                    versionMatch: /^\d+(\.|$)/,
                    searchPath: '/add/search?term=',
                    searchInputSelector: 'input[name="searchBox"]'
                }
            ]
        },
        {
            id: 'readarr_audiobook',
            configs: [
                {
                    versionMatch: /^\d+(\.|$)/,
                    searchPath: '/add/search?term=',
                    searchInputSelector: 'input[name="searchBox"]'
                }
            ]
        }
    ],
    /* Path-style search paths that used to be the defaults for the v3+ UIs, and their query-style replacements.
     * Stored settings holding one of these are upgraded when read (see getSettings).
     */
    legacySearchPaths = {
        '/add/new/': '/add/new?term=',
        '/add/search/': '/add/search?term='
    };

/**
 * Logs to console if the debug flag is set. 
 * Always warns or errors regardless of if the debug flag is set. 
 * Should be a string or array of objects.
 * Adds an identifier to the start of the content if it's a string, otherwise as a string object at the beginning of the array.
 * @param {any[]} content 
 * @param {string} logLevel
 */
async function log(content, logLevel = 'info') {
    const settings = await getSettings();

    if (!settings.config.debug && logLevel === 'info') {
        return;
    }

    const identifier = `[ServarrExt ${new Date().toISOString()}]`;

    // concat identifier if it's a string
    if (typeof content === "string" || content instanceof String) {
        content = `${identifier} ${content}`;
    } 
    // otherwise it's an array
    else {
        try {
            content.unshift(identifier);            
        } catch (e) {
            content = new Array(identifier, content);
        }
    }

    switch (logLevel) {
        case 'info':    
            console.log(content);
            return;
          
        case 'warn':
            console.warn(content);
            return;
          
        case 'error':
            console.error(content);
            return;  
    }
}

/*
* Log old and new values when an item in a storage area is changed
*/
let logStorageChange = function(changes, area) {
    let changedItems = Object.keys(changes);
  
    for (let item of changedItems) {
        log(`Change in storage area: ${area} to item ${item}`);
        log(['Old value: ', changes[item].oldValue]);
        log(['New value: ', changes[item].newValue]);
    }
};

browser.storage.onChanged.addListener(logStorageChange);

/**
 * Retrieves settings from local storage
 * Checks for potentially missing properties in the settings object (caused by new properties being added on new versions of the code) 
 * and create those properties as defaults or from the defaultSettings object.
 * @return {Setting} - the settings
 */
async function getSettings() {
    let data = await browser.storage.sync.get({ 'sonarrRadarrLidarrAutosearchSettings': defaultSettings });

    if (!data.sonarrRadarrLidarrAutosearchSettings.hasOwnProperty('integrations')) {
        data.sonarrRadarrLidarrAutosearchSettings.integrations = defaultSettings.integrations;
    }

    if (!data.sonarrRadarrLidarrAutosearchSettings.hasOwnProperty('config')) {
        data.sonarrRadarrLidarrAutosearchSettings.config = defaultSettings.config;
    }

    if (!data.sonarrRadarrLidarrAutosearchSettings.hasOwnProperty('injectedIconConfig')) {
        data.sonarrRadarrLidarrAutosearchSettings.injectedIconConfig = defaultSettings.injectedIconConfig;
    }

    // check integrations array, matching stored entries to the defaults by id (the stored order is not guaranteed to match)
    const storedIntegrationsById = data.sonarrRadarrLidarrAutosearchSettings.integrations.reduce((acc, integration) => {
        if (integration && integration.id) acc[integration.id] = integration;
        return acc;
    }, {});

    for (let i = 0; i < defaultSettings.integrations.length; i++) {
        const defaultIntegration = defaultSettings.integrations[i];
        const storedIntegration = storedIntegrationsById[defaultIntegration.id];

        if (storedIntegration) {
            if (defaultIntegration.hasOwnProperty('warning')) {
                storedIntegration.warning = defaultIntegration.warning;
            }

            continue;
        }

        // integration not found
        data.sonarrRadarrLidarrAutosearchSettings.integrations.push(defaultIntegration);
    }

    // check sites array
    for (let i = 0; i < defaultSettings.sites.length; i++) {
        /* jshint ignore:start */
        
        // try to find the site
        if (data.sonarrRadarrLidarrAutosearchSettings.sites.some(integration => integration.id === defaultSettings.sites[i].id)) {
            continue;
        }

        /* jshint ignore:end */

        // site not found
        data.sonarrRadarrLidarrAutosearchSettings.sites.push(defaultSettings.sites[i]);
    }

    // Precompute default icons map to avoid creating functions inside the loop (lint friendliness)
    const defaultIconsByType = defaultSettings.sites.reduce((acc, s) => {
        acc[s.type.indexOf('readarr') >= 0 ? 'readarr' : s.type] = s.icon;
        return acc;
    }, {});

    // Migrate per-site fields and ensure required props exist
    for (let i = 0; i < data.sonarrRadarrLidarrAutosearchSettings.sites.length; i++) {
        if (!data.sonarrRadarrLidarrAutosearchSettings.sites[i].hasOwnProperty('apiKey')) {
            data.sonarrRadarrLidarrAutosearchSettings.sites[i].apiKey = '';
        }

        if (!data.sonarrRadarrLidarrAutosearchSettings.sites[i].hasOwnProperty('autoPopAdvancedFromApi')) {
            data.sonarrRadarrLidarrAutosearchSettings.sites[i].autoPopAdvancedFromApi = true;
        }

        // Upgrade the old path-style default search paths to their query-style equivalents (required by Sonarr v5)
        if (legacySearchPaths.hasOwnProperty(data.sonarrRadarrLidarrAutosearchSettings.sites[i].searchPath)) {
            data.sonarrRadarrLidarrAutosearchSettings.sites[i].searchPath = legacySearchPaths[data.sonarrRadarrLidarrAutosearchSettings.sites[i].searchPath];
        }

        // New fields: type, name & icon
        if (!data.sonarrRadarrLidarrAutosearchSettings.sites[i].hasOwnProperty('type')) {
            // default legacy mapping: previous id is effectively the type
            data.sonarrRadarrLidarrAutosearchSettings.sites[i].type = data.sonarrRadarrLidarrAutosearchSettings.sites[i].id;
        }

        if (!data.sonarrRadarrLidarrAutosearchSettings.sites[i].hasOwnProperty('name')) {
            // Title-case the type as a reasonable default display name
            const t = data.sonarrRadarrLidarrAutosearchSettings.sites[i].type;
            const titled = String(t).replace(/(^|_|\s)\S/g, (m) => m.toUpperCase()).replace('_', ' ');
            data.sonarrRadarrLidarrAutosearchSettings.sites[i].name = titled;
        }

        if (!data.sonarrRadarrLidarrAutosearchSettings.sites[i].hasOwnProperty('icon')) {
            let siteTypeForIcon = data.sonarrRadarrLidarrAutosearchSettings.sites[i].type;
            siteTypeForIcon = siteTypeForIcon.indexOf('readarr') >= 0 ? 'readarr' : siteTypeForIcon;
            const defaultIcon = defaultIconsByType[siteTypeForIcon];
            if (defaultIcon) {
                data.sonarrRadarrLidarrAutosearchSettings.sites[i].icon = defaultIcon;
            }
        }
    }

    // check config customIconPosition property
    if (!data.sonarrRadarrLidarrAutosearchSettings.config.hasOwnProperty('customIconPosition')) {
        data.sonarrRadarrLidarrAutosearchSettings.config.customIconPosition = defaultSettings.config.customIconPosition;
    }

    // check config contextMenu property
    if (!data.sonarrRadarrLidarrAutosearchSettings.config.hasOwnProperty('contextMenu')) {
        data.sonarrRadarrLidarrAutosearchSettings.config.contextMenu = defaultSettings.config.contextMenu;
    }

    // check config contextMenuAccessKey property
    if (!data.sonarrRadarrLidarrAutosearchSettings.config.hasOwnProperty('contextMenuAccessKey')) {
        data.sonarrRadarrLidarrAutosearchSettings.config.contextMenuAccessKey = defaultSettings.config.contextMenuAccessKey;
    }

    return data.sonarrRadarrLidarrAutosearchSettings;
}

/**
 * Saves settings to local storage
 * Checks for potentially missing properties in the settings object (caused by new properties being added on new versions of the code) 
 * and create those properties as defaults or from the defaultSettings object.
 * @param {Setting} data - settings to save
 */
async function setSettings(data) {
    if (!data.hasOwnProperty('enabled')) {
        data.enabled = true;
    }

    if (!data.hasOwnProperty('contextMenu')) {
        data.contextMenu = true;
    }

    if (!data.hasOwnProperty('debug')) {
        // Correctly default debug flag without mutating enabled state
        data.debug = false;
    }

    if (!data.hasOwnProperty('integrations')) {
        data.integrations = defaultSettings.integrations;
    }

    if (!data.hasOwnProperty('config')) {
        data.config = defaultSettings.config;
    }

    if (!data.config.hasOwnProperty('customIconPosition')) {
        data.config.customIconPosition = defaultSettings.config.customIconPosition;
    }

    if (!data.hasOwnProperty('injectedIconConfig')) {
        data.injectedIconConfig = defaultSettings.injectedIconConfig;
    }

    let obj = {
        'sonarrRadarrLidarrAutosearchSettings': data
    };

    await browser.storage.sync.set(obj);
    return data;
}

/** Resets settings to defaults */
async function resetSettings() {
    await browser.storage.sync.set({ 'sonarrRadarrLidarrAutosearchSettings': defaultSettings });
    return defaultSettings;
}

/**
 * Get search path / selector configuration for a given site and version
 * @param {string} siteId 
 * @param {string} version 
 * @returns {VersionConfigItem}
 */
let getVersionConfig = (siteType, version) =>
    (versionConfig.find(v => v.id === siteType) || { configs: [] })
        .configs
            .find(c => c.versionMatch.test(version));

/**
 * Whether a search path is query-style (e.g. '/add/new?term='), meaning the Servarr UI reads the search term from the
 * query string itself, rather than path-style (e.g. '/addseries/'), where the term is a path segment the extension has
 * to type into the search input.
 * @param {string} searchPath
 * @returns {boolean}
 */
let isQueryStyleSearchPath = (searchPath) => (searchPath || '').indexOf('?') >= 0;

/**
 * Strips dots from a search term that is going to be used as a URL path segment. Servarr serves any path containing a dot
 * as a static file, so '/add/new/S.W.A.T.' is a 404. Not needed (and not applied) for query-style search paths.
 * @param {string} term
 * @returns {string}
 */
let sanitizeSearchTerm = (term) => (term || '').replace(/\./g, '');

/**
 * Build the URL that opens a Servarr instance's add/search page for a search term.
 * @param {SiteSetting} site
 * @param {string} term - the raw (unencoded) search term
 * @returns {string}
 */
let buildServarrSearchUrl = (site, term) => {
    const base = ((site && site.domain) || '').replace(/\/$/, '');
    const path = (site && site.searchPath) || '';
    const cleaned = String(term == null ? '' : term).trim();
    const safeTerm = isQueryStyleSearchPath(path) ? cleaned : sanitizeSearchTerm(cleaned);

    return base + path + encodeURIComponent(safeTerm).replace(/%3A/g, ':');
};

/**
 * URL match patterns for links that getSearchTermFromUrl can turn into a search, by Servarr type. Used to only offer the
 * link context menu where it can do something. Percent-encoded forms cover links wrapped in a redirect.
 */
let linkTargetPatterns = (() => {
    const imdb = [
        '*://*.imdb.com/*title/tt*',
        '*://*/*imdb*/tt*',
        '*://*/*/tt*imdb*',
        '*://*/*imdb*%2Ftt*',
        '*://*/*%2Ftt*imdb*',
        '*://*/*imdb=*',
        '*://*/*imdbid=*'
    ];
    const tmdb = (kind) => [
        `*://*.themoviedb.org/${kind}/*`,
        `*://*/*themoviedb.org/${kind}/*`,
        `*://*/*themoviedb.org%2F${kind}%2F*`
    ];

    const tvdb = [
        '*://*.thetvdb.com/*tab=series*',
        '*://*/*thetvdb.com/*tab=series*',
        '*://*/*thetvdb.com%2F*tab%3Dseries*'
    ];
    // TV release names, e.g. '/Some.Show.S03E10.1080p-GROUP' (patterns are case-sensitive and have no digit wildcard)
    const releases = ['.S0', '.S1', '.S2', '.s0', '.s1', '.s2'].map(season => `*://*/*${season}*`);

    return {
        sonarr: [...imdb, ...tmdb('tv'), ...tvdb, ...releases],
        radarr: [...imdb, ...tmdb('movie')],
        lidarr: ['*://*.musicbrainz.org/artist/*', '*://*.musicbrainz.org/release-group/*', '*://*.musicbrainz.org/release/*']
    };
})();

/**
 * Get a search term from a link's URL: an exact one (e.g. 'imdb:tt0133093') if it contains an id, or for Sonarr the show's
 * title if it contains a TV release name.
 * @param {string} url
 * @param {string} siteType - TMDb numbers movies and TV shows separately, so an id is only used for the matching type
 * @returns {string} the search term, or '' if the URL has nothing this type can search for
 */
let getSearchTermFromUrl = (url, siteType) => {
    let link = String(url || '');

    try {
        link = decodeURIComponent(link);
    } catch (e) { /* not valid percent-encoding, so use it as it is */ }

    if (siteType === 'lidarr') {
        const mbid = link.match(/musicbrainz\.org\/(?:artist|release-group|release)\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/i);
        return mbid ? `lidarr:${mbid[1].toLowerCase()}` : '';
    }

    if (siteType !== 'sonarr' && siteType !== 'radarr') return '';

    // 'imdb=32558705', 'imdbid=tt32558705', or a '/tt32558705' path segment in a URL that mentions IMDb
    const imdb = link.match(/[?&]imdb(?:id)?=(?:tt)?0*([1-9]\d{0,9})(?!\w)/i) ||
        (/imdb/i.test(link) && link.match(/\/tt0*([1-9]\d{0,9})(?!\w)/i));

    // IMDb ids are padded to at least 7 digits
    if (imdb) return `imdb:tt${imdb[1].padStart(7, '0')}`;

    const tmdb = link.match(siteType === 'radarr' ? /themoviedb\.org\/movie\/(\d+)/i : /themoviedb\.org\/tv\/(\d+)/i);
    if (tmdb) return `tmdb:${tmdb[1]}`;

    if (siteType !== 'sonarr') return '';

    const tvdb = /thetvdb\.com\/\S*[?&]tab=series(?!\w)/i.test(link) && link.match(/thetvdb\.com\/\S*[?&]id=([1-9]\d*)/i);
    if (tvdb) return `tvdb:${tvdb[1]}`;

    // Everything before the season marker in a release name is the title. The name can be any path segment or query value,
    // but not the host (e.g. 'cdn.s1.example.com').
    const release = link.replace(/^[a-z]+:\/\/[^/?#]*/i, '').match(/[/=]([^/?#=]+?)\.S\d{1,2}(?:E\d{1,4}|(?![a-z0-9]))/i);
    return release ? release[1].replace(/[._+]+/g, ' ').replace(/\s*-+(?=\s|$)/g, '').trim() : '';
};

/**
 * For a query-style search path, work out whether a URL is the old path-style form of it (e.g. '/add/new/fringe' when the
 * search path is '/add/new?term=') and if so return the query-style URL to use instead. Keeps old bookmarks, custom search
 * engines and links working on UIs that no longer route the path-style form.
 * @param {string} href - the current page URL
 * @param {string} searchPath - the site's (query-style) search path
 * @returns {string|null} the URL to redirect to, or null if the URL isn't a path-style search
 */
let getQueryStyleRedirectUrl = (href, searchPath) => {
    if (!href || !isQueryStyleSearchPath(searchPath)) return null;

    const pathPrefix = searchPath.replace(/\?.*$/, '').replace(/\/+$/, '') + '/';
    const idx = href.indexOf(pathPrefix);

    if (pathPrefix === '/' || idx === -1) return null;

    // whatever follows the prefix, up to any query string or fragment, is the path-style term
    const rawTerm = href.substring(idx + pathPrefix.length).split(/[?#]/)[0].replace(/\/+$/, '');

    if (rawTerm === '' || rawTerm.indexOf('/') >= 0) return null;

    let term = rawTerm;

    try {
        term = decodeURIComponent(rawTerm);
    } catch (e) { /* malformed escape sequence, use as is */ }

    if (term.trim() === '') return null;

    return href.substring(0, idx) + searchPath + encodeURIComponent(term.trim()).replace(/%3A/g, ':');
};

/**
 * Add a keyboard access key to a context menu title. Browsers treat the character after an ampersand as the item's access
 * key, so the ampersand is placed before the first occurrence of the key in the title, or the key is appended in brackets
 * when the title doesn't contain it. Literal ampersands are escaped.
 * @param {string} title
 * @param {string} accessKey - a single character, or empty to leave the browser default
 * @returns {string}
 */
let applyMenuAccessKey = (title, accessKey) => {
    const key = String(accessKey == null ? '' : accessKey).trim().charAt(0);

    if (!key || key === '&') return title;

    const escaped = String(title).replace(/&/g, '&&');
    const idx = escaped.toLowerCase().indexOf(key.toLowerCase());

    return idx >= 0 ? `${escaped.slice(0, idx)}&${escaped.slice(idx)}` : `${escaped} (&${key.toUpperCase()})`;
};

/**
 * Describe a failed API response in a way that points at the likely cause
 * @param {number} status - HTTP status code
 * @returns {string}
 */
let describeApiHttpError = (status) => {
    switch (status) {
        case 401:
        case 403:
            return `the API key was rejected (HTTP ${status})`;

        case 404:
            return 'no Servarr API was found at this address (HTTP 404)';

        default:
            return `the instance responded with HTTP ${status}`;
    }
};

/**
 * Build a URL to call an API
 * @param {string} siteId 
 * @param {string} endpoint 
 * @returns {URL} - the url
 */
let getApiUrl = (site, endpoint, useV3 = true) => {
    let _endpoint = apiConfig
        .find(a => a.id == site.type)
        .endpoints
            .find(e => e.key == endpoint);

    let url = new URL(`${site.domain.replace(/(.+)\/$/, '$1')}/api/${(useV3 ? 'v3/' : '')}${_endpoint.value}`);

    // lidarr & readarr uses a different URL structure, so overwrite
    if (site.type === 'lidarr' || site.type === 'readarr_ebook' || site.type === 'readarr_audiobook') {
        url = new URL(`${site.domain.replace(/(.+)\/$/, '$1')}/api/${_endpoint.value}`);
    }

    url.searchParams.append('apikey', site.apiKey);

    return url;
};

/**
 * Call an instance API
 * @param {ApiRequest} request
 * @returns {Promise<ApiResponse>}
 */
async function callApi(request) {
    const settings = await getSettings();
    let site = settings.sites
        .filter(s => s.enabled)
        .find(s => s.id == request.siteId);

    if (site == null) {
        return {
            data: null,
            request: request,
            success: false,
            error: 'site config not found (likely it\'s not enabled)'
        };
    }

    if (site.apiKey == null || site.apiKey === '') {
        return {
            data: null,
            request: request,
            success: false,
            error: 'no api key set for site'
        };
    }

    /**
     * Wrap the actual API call in a function so it can be called for multiple url options
     * @param {string} url 
     * @returns {ApiResponse}
     */
    async function performCall(url) {
        try {
            const response = await fetch(url);

            if (!response.ok) {
                return {
                    data: null,
                    request: request,
                    success: false,
                    status: response.status,
                    error: new Error(describeApiHttpError(response.status))
                };
            }

            let data;

            try {
                data = await response.json();
            } catch (e) {
                return {
                    data: null,
                    request: request,
                    success: false,
                    status: response.status,
                    error: new Error('the response was not JSON, so this does not look like a Servarr API')
                };
            }

            const apiResponse = {
                data: data,
                request: request,
                success: true,
                error: null
            };

            switch (request.endpoint) {
                case 'Version':
                    if (!site.autoPopAdvancedFromApi && request.source != 'ApiAutoPopEnabled') {
                        return apiResponse;
                    }

                    let config = getVersionConfig(site.type, data.version);

                    if (!config) {
                        // An unrecognised version shouldn't fail the call; just leave the advanced settings alone
                        log(`No search path configuration for ${site.type} version ${data.version}, leaving advanced settings unchanged`, 'warn');

                        return apiResponse;
                    }

                    for (let i = 0; i < settings.sites.length; i++) {
                        if (settings.sites[i].id === site.id) {
                            settings.sites[i].searchPath = config.searchPath;
                            settings.sites[i].searchInputSelector = config.searchInputSelector;
                        }
                    }

                    await setSettings(settings);

                    return apiResponse;

                default:
                    return apiResponse;
            }
        } catch (error) {
            return {
                data: null,
                request: request,
                success: false,
                error: error
            };
        }
    }


    // try the explicit v3 api first
    let url = getApiUrl(site, request.endpoint);

    let response = await performCall(url);

    if (response.success) {
        return response;
    }

    // lidarr & readarr only have the one API URL, and a rejected API key won't be accepted by an older API either
    const hasLegacyApi = site.type === 'sonarr' || site.type === 'radarr';

    if (!hasLegacyApi || response.status === 401 || response.status === 403) {
        return response;
    }

    // try the api without v3 (legacy instances)
    url = getApiUrl(site, request.endpoint, false);

    const legacyResponse = await performCall(url);

    // if both fail, the v3 failure is the one worth reporting
    return legacyResponse.success ? legacyResponse : response;
}
