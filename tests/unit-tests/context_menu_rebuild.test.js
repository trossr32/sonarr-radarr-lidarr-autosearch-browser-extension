/**
 * Exercises the real buildMenus from both background scripts when rebuilds overlap
 */
const { loadExtensionScripts } = require('./helpers/load-extension-scripts');

describe.each(['eventPage.chrome.js', 'eventPage.js'])('context menu rebuilds in %s', (file) => {
    const settings = name => ({ config: { enabled: true, contextMenu: true }, sites: [{ id: 'radarr', type: 'radarr', enabled: true, name }] });
    let menus, duplicates, failNext, scripts;

    beforeEach(() => {
        menus = new Map();
        duplicates = [];
        failNext = false;

        // any other extension API the script touches while loading is a harmless no-op
        const noop = () => new Proxy(function () {}, { get: (_t, k) => (k === 'then' ? undefined : noop()), apply: () => undefined });
        const contextMenus = {
            removeAll: async () => {
                if (failNext) {
                    failNext = false;
                    throw new Error('removeAll failed');
                }
                menus.clear();
            },
            create: item => (menus.has(item.id) ? duplicates.push(item.id) : menus.set(item.id, item.title)),
            onClicked: { addListener() {} }
        };
        const browser = new Proxy({ contextMenus }, { get: (t, k) => t[k] || noop() });

        scripts = loadExtensionScripts(['content/js/icons.js', 'content/js/core.js', file], { browser, chrome: browser, importScripts() {} });
        scripts.context.older = settings('Older');
        scripts.context.newer = settings('Newer');
    });

    test('overlapping rebuilds create no duplicates and end on the latest settings', async () => {
        await scripts.evaluate('Promise.all([buildMenus(older), buildMenus(older), buildMenus(newer)])');

        expect(duplicates).toEqual([]);
        expect(menus.get('radarrMenu')).toBe('Search Newer');
    });

    test('a failed rebuild is reported but does not block the next one', async () => {
        failNext = true;
        const results = await scripts.evaluate('Promise.allSettled([buildMenus(older), buildMenus(newer)])');

        expect(results.map(r => r.status)).toEqual(['rejected', 'fulfilled']);
        expect(menus.get('radarrMenu')).toBe('Search Newer');
    });
});
