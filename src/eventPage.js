// Firefox MV2 background script

/**
 * Get the currently active tab in the focused window
 * @returns {Promise<browser.tabs.Tab|null>} Tab object or null
 */
async function getCurrentTab() {
    try {
        const [tab] = await browser.tabs.query({ active: true, lastFocusedWindow: true });
        return tab || null;
    } catch (e) {
        await log(['Error getting current tab', e], 'warn');
        return null;
    }
}

/**
 * Check if a URL is injectable (http(s) and not a browser/system page)
 * @param {string} url 
 * @returns {boolean} True if injectable
 */
function isInjectableUrl(url) {
    if (!url || typeof url !== 'string') return false;

    const forbiddenSchemes = ['chrome:', 'edge:', 'about:', 'moz-extension:', 'chrome-extension:', 'devtools:', 'view-source:'];
    if (forbiddenSchemes.some(p => url.startsWith(p))) return false;
    
    // Block addon/webstore hosts for parity (use parsed host)
    let host = '';
    try {
        host = (new URL(url)).host;
    } catch {
        // Invalid/unknown URL
        return false;
    }
    const forbiddenHosts = [
        'addons.mozilla.org',
        'chrome.google.com',
        'microsoftedge.microsoft.com'
    ];
    // Block root store hosts, and for parity block webstore/addons subdomains
    if (
        forbiddenHosts.includes(host) ||
        host === 'chrome.google.com' && url.startsWith('https://chrome.google.com/webstore') ||
        host === 'microsoftedge.microsoft.com' && url.startsWith('https://microsoftedge.microsoft.com/addons')
    ) {
        return false;
    }
    
    return url.startsWith('http://') || url.startsWith('https://');
}

/**
 * True if the URL is already handled by a declarative content_scripts entry in
 * the manifest, so the background must NOT also inject (it would register the
 * engines twice and double the injected icons).
 * @param {string} url
 * @returns {boolean}
 */
function isCoveredByDeclarative(url) {
    let host;
    try { host = new URL(url).hostname; } catch (e) { return false; }

    const groups = (browser.runtime.getManifest().content_scripts || []);
    for (const g of groups) {
        for (const pat of (g.matches || [])) {
            // Patterns look like "*://*.imdb.com/*" -> domain "imdb.com"
            const m = pat.match(/:\/\/(?:\*\.)?([^/*]+)\//);
            const domain = m && m[1];
            if (domain && (host === domain || host.endsWith('.' + domain))) return true;
        }
    }
    return false;
}

// Returns one of: 'start' | 'injecting' | 'injected'
async function probeInjectionFF(tabId) {
    try {
        const [status] = await browser.tabs.executeScript(tabId, {
            code: `(function () {
                if (window.__servarrInjected === true) return 'injected';
                if (window.__servarrInjecting === true) return 'injecting';
                window.__servarrInjecting = true;
                return 'start';
            })();`
        });
        return status || 'start';
    } catch (e) {
        await log(['probeInjectionFF failed', e], 'warn');
        return 'start';
    }
}

/**
 * Get settings, set the extension icon and execute the content script
 * @param {number|object} tabOrId Tab object or tab id
 * @param {string} evt Event name for logging context
 */
async function initRun(tabOrId, evt) {
   await log(`running init from ${evt} event`);

   try {
        const settings = await getSettings();

        await setIcon(settings);
        await buildMenus(settings);

        if (!settings?.config?.enabled) {
            await log('Extension disabled: skipping injection.');
            return;
        }

        // Use provided Tab object when available; fall back to tabs.get
        let tab = (tabOrId && typeof tabOrId === 'object') ? tabOrId : null;
        if (!tab) {
            try {
                tab = await browser.tabs.get(tabOrId);
            } catch (e) {
                await log(['Failed to resolve tab for injection', e], 'warn');
                return;
            }
        }

        if (!isInjectableUrl(tab?.url)) {
            await log(['Skipping injection for non-injectable URL', tab?.url]);
            return;
        }

        // Integration sites are injected via declarative content_scripts; skip the
        // programmatic path there so engines aren't registered twice.
        if (isCoveredByDeclarative(tab.url)) {
            await log(['Skipping programmatic injection; handled by content_scripts', tab.url]);
            return;
        }

        // probe/lock so we only inject once per page
        const probe = await probeInjectionFF(tab.id);
        if (probe !== 'start') {
            await log(`Skipping injection for tab ${tab.id}; status=${probe}`);
            return;
        }

        // Explicitly target the tab
        try {
        await browser.tabs.executeScript(tab.id, { file: 'content/js/jquery.min.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/js/browser-polyfill.min.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/js/icons.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/js/core.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/index.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/default.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/imdb.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/tmdb.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/tvdb.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/trakt.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/tvmaze.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/musicbrainz.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/letterboxd.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/tvcalendar.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/rottentomatoes.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/metacritic.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/simkl.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/iptorrents.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/lastfm.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/allocine.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/senscritique.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/betaseries.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/primevideo.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/myanimelist.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/rateyourmusic.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/wikipedia.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/orpheus.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/engines/integrations/nzbplanet.js' });
        await browser.tabs.executeScript(tab.id, { file: 'content/js/content_script.js' });

        // release lock
        await browser.tabs.executeScript(tab.id, {
            code: `window.__servarrInjected = true; delete window.__servarrInjecting;`
        });
        } catch (injectErr) {
            // Injection failed/interrupted: clear the lock so a later event can
            // retry instead of leaving the page stuck with __servarrInjecting set
            // and no content script.
            try {
                await browser.tabs.executeScript(tab.id, { code: `delete window.__servarrInjecting;` });
            } catch (_) { /* tab may have closed/navigated */ }
            throw injectErr;
        }
   } catch (e) {
        await log(e.message, 'error');
   }
}

browser.tabs.onActivated.addListener(function (activeInfo) {
    if (activeInfo && typeof activeInfo.tabId === 'number') {
        initRun(activeInfo.tabId, 'onActivated');
    }
});

browser.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
    log(['change info status', changeInfo]);

    if (changeInfo.status === 'complete') {
        initRun(tab, 'onUpdated');
    }
});

browser.runtime.onConnect.addListener(function (port) {
    switch (port.name) {
        case 'init':
            port.onMessage.addListener(async function () {
                const tab = await getCurrentTab();
                if (tab && typeof tab.id === 'number') {
                    await initRun(tab.id, 'onConnect');
                } else {
                    await log('Could not determine current tab id for init run', 'warn');
                }
            });
            break;
        case 'icon':
            port.onMessage.addListener(async function () {
                const settings = await getSettings();
                await setIcon(settings);
            });
            break;
    }
});

// Support one-shot message listener for init and icon messages 
browser.runtime.onMessage.addListener(async (msg, sender) => {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'init') {
        if (sender?.tab) {
            await initRun(sender.tab, 'onMessage'); // pass full tab
        } else {
            const tab = await getCurrentTab();
            if (tab?.id) await initRun(tab, 'onMessage');
        }
    } else if (msg.type === 'icon') {
        const settings = await getSettings();
        await setIcon(settings);
    }
});

let menuRebuild = Promise.resolve();

/**
 * Rebuild the context menus once any rebuild already running has finished. Overlapping rebuilds (install, or several
 * settings saves in a row) would create duplicate ids and could leave the menu showing the older settings.
 * @param {Setting} settings
 * @returns {Promise<void>}
 */
function buildMenus(settings) {
    const rebuild = menuRebuild.then(() => rebuildMenus(settings));
    menuRebuild = rebuild.catch(() => {});

    return rebuild;
}

/**
 * Build the browser context menus (grouped by type, parity with Firefox)
 * @param {Setting} settings 
 */
async function rebuildMenus(settings) {
    await browser.contextMenus?.removeAll();

    if (!browser.contextMenus || !settings?.config?.enabled || !settings?.config?.contextMenu) return;

    const enabledSites = (settings.sites || []).filter(site => site.enabled);
    if (enabledSites.length === 0) return;

    function titleType(type) {
        if (!type) return '';
        
        if (type.includes('_')) {
            const [a, b] = type.split('_');
            return `${a.charAt(0).toUpperCase()}${a.slice(1)} (${b.charAt(0).toUpperCase()}${b.slice(1)})`;
        }
        
        return `${type.charAt(0).toUpperCase()}${type.slice(1)}`;
    }

    // Selected text and links get separate trees: Firefox applies targetUrlPatterns to the whole entry, so sharing one
    // tree would hide the selection entries there.
    function buildTree({ sites, title, rootId, typeIdPrefix, siteIdSuffix, optionsFor }) {
        if (sites.length === 0) return;

        const groupsByType = sites.reduce((acc, s) => {
            const t = s.type || s.id;
            (acc[t] ||= []).push(s);
            return acc;
        }, {});
        const types = Object.keys(groupsByType);

        // An optional access key lets the entry be given a letter that doesn't clash with the browser's own entries
        const rootTitle = applyMenuAccessKey(title, settings.config.contextMenuAccessKey);

        browser.contextMenus.create({ title: rootTitle, id: rootId, ...optionsFor(types) });

        for (const type of types) {
            const group = groupsByType[type];
            const typeTitle = titleType(type);
            const options = optionsFor([type]);
            let parentId = rootId;

            if (group.length > 1) {
                parentId = `${typeIdPrefix}${type}`;
                browser.contextMenus.create({ title: typeTitle, id: parentId, parentId: rootId, ...options });
            }

            for (const site of group) {
                browser.contextMenus.create({ title: `Search ${site.name || typeTitle}`, parentId, id: `${site.id}${siteIdSuffix}`, ...options });
            }
        }
    }

    buildTree({
        sites: enabledSites,
        title: 'Search Servarr',
        rootId: 'sonarrRadarrLidarr',
        typeIdPrefix: 'type-',
        siteIdSuffix: 'Menu',
        optionsFor: () => ({ contexts: ['selection'] })
    });

    buildTree({
        sites: enabledSites.filter(site => linkTargetPatterns[site.type || site.id]),
        title: 'Search Servarr for this link',
        rootId: 'sonarrRadarrLidarrLink',
        typeIdPrefix: 'link-type-',
        siteIdSuffix: 'LinkMenu',
        optionsFor: types => ({
            contexts: ['link'],
            targetUrlPatterns: [...new Set(types.flatMap(type => linkTargetPatterns[type]))]
        })
    });
}

/**
 * Context menu click handler
 * @param {object} info 
 * @param {object} tab
 */
async function onClickHandler(info, tab) {
    const settings = await getSettings();

    for (const site of settings.sites || []) {
        if (info.menuItemId === `${site.id}Menu`) {
            await browser.tabs.create({
                url: buildServarrSearchUrl(site, info.selectionText)
            });
        }

        if (info.menuItemId === `${site.id}LinkMenu`) {
            const term = getSearchTermFromUrl(info.linkUrl, site.type || site.id);

            if (term) await browser.tabs.create({ url: buildServarrSearchUrl(site, term) });
        }
    }
}
browser.contextMenus?.onClicked.addListener(onClickHandler);

/** set up context menu tree at install time. */
browser.runtime.onInstalled.addListener(async function () {
    const settings = await getSettings();
    buildMenus(settings);
});

/** Rebuild menus on storage changes affecting settings. */
browser.storage.onChanged.addListener(async (changes, area) => {
    if (!Object.prototype.hasOwnProperty.call(changes, 'sonarrRadarrLidarrAutosearchSettings')) return;

    try {
        const newSettings = changes.sonarrRadarrLidarrAutosearchSettings.newValue;
        await buildMenus(newSettings);
    } catch (e) {
        await log(['Failed rebuilding context menus from storage change', e], 'error');
    }
});

/** 
 * Set the extension icon 
 * @param {Setting} settings
 */
async function setIcon(settings) {
    const img = `content/assets/images/SonarrRadarrLidarr${(settings?.config?.enabled ? '' : '-faded')}16.png`;
    await browser.browserAction.setIcon({ path: img });
};

// background/event page

// Change these to whatever you want to open
const WELCOME_URL = 'options.html#/welcome';
//const UPDATED_URL = 'options.html#/updated';

// Only open on new versions we haven't shown yet
browser.runtime.onInstalled.addListener(async (details) => {
    const thisVersion = browser.runtime.getManifest().version;
    //const { lastSeenVersion } = await browser.storage.local.get('lastSeenVersion');

    if (details.reason === 'install') {
        await browser.tabs.create({ url: browser.runtime.getURL(WELCOME_URL) });
        await browser.storage.local.set({ lastSeenVersion: thisVersion });
        return;
    }

    // if (details.reason === 'update') {
    //     // don't re-open if we've already shown for this version
    //     if (lastSeenVersion === thisVersion || thisVersion.startsWith('3.0.0')) return;

    //     await browser.tabs.create({ url: browser.runtime.getURL(UPDATED_URL) });
    //     await browser.storage.local.set({ lastSeenVersion: thisVersion });
    // }
});
