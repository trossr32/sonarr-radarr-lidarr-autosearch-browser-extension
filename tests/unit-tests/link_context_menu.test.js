/**
 * Exercises the real link context menu code: getSearchTermFromUrl in content/js/core.js, and the menus built by both
 * background scripts
 */
const { loadExtensionScripts } = require('./helpers/load-extension-scripts');

const getSearchTermFromUrl = loadExtensionScripts().evaluate('getSearchTermFromUrl');
const mbid = '69158f97-4c07-4c4e-baf8-4e4ab1ed666e';

const links = [
    // url, sonarr, radarr, lidarr
    ['https://nzbplanet.net/movies?imdb=32558705', 'imdb:tt32558705', 'imdb:tt32558705', ''],
    ['https://example.com/api?t=movie&imdbid=tt0133093', 'imdb:tt0133093', 'imdb:tt0133093', ''],
    ['https://example.com/movies?imdb=133093&sort=size', 'imdb:tt0133093', 'imdb:tt0133093', ''],
    ['https://www.imdb.com/title/tt0133093/?ref_=nv', 'imdb:tt0133093', 'imdb:tt0133093', ''],
    ['https://m.imdb.com/fr/title/tt0133093', 'imdb:tt0133093', 'imdb:tt0133093', ''],
    ['https://derefer.nzbplanet.net/?url=http://www.imdb.com/title/tt32558705', 'imdb:tt32558705', 'imdb:tt32558705', ''],
    ['https://example.com/?url=http%3A%2F%2Fwww.imdb.com%2Ftitle%2Ftt32558705', 'imdb:tt32558705', 'imdb:tt32558705', ''],
    ['https://derefer.nzbplanet.net/?url=https://www.themoviedb.org/find/tt32558705?external_source=imdb_id', 'imdb:tt32558705', 'imdb:tt32558705', ''],
    ['https://trakt.tv/search/imdb/tt32558705', 'imdb:tt32558705', 'imdb:tt32558705', ''],
    ['https://www.themoviedb.org/movie/603-the-matrix', '', 'tmdb:603', ''],
    ['https://www.themoviedb.org/tv/1396-breaking-bad', 'tmdb:1396', '', ''],
    ['https://example.com/?url=https%3A%2F%2Fwww.themoviedb.org%2Fmovie%2F603', '', 'tmdb:603', ''],
    [`https://musicbrainz.org/artist/${mbid}`, '', '', `lidarr:${mbid}`],
    [`https://musicbrainz.org/release-group/${mbid}`, '', '', `lidarr:${mbid}`],
    ['https://derefer.nzbplanet.net/?url=http://thetvdb.com/?tab=series&id=364093', 'tvdb:364093', '', ''],
    ['https://example.com/?url=http%3A%2F%2Fthetvdb.com%2F%3Ftab%3Dseries%26id%3D364093', 'tvdb:364093', '', ''],
    ['https://thetvdb.com/?tab=episode&id=364093', '', '', ''],
    ['https://nzbplanet.net/details/0123abcd/Star.Trek.Picard.S03E10.1080p.AMZN.WEB-DL.DDP5.1.H.264-PiA', 'Star Trek Picard', '', ''],
    ['https://nzbplanet.net/details/0123abcd/star.trek.picard.s03e10.1080p-grp', 'star trek picard', '', ''],
    ['https://nzbplanet.net/details/0123abcd/Star.Trek-.Picard.S01.1080p-GRP', 'Star Trek Picard', '', ''],
    ['https://nzbplanet.net/details/0123abcd/Ghosts.2021.S01E01E02.720p-GRP', 'Ghosts 2021', '', ''],
    ['https://nzbplanet.net/details/0123abcd/Spider-Man.S01E01.720p-GRP', 'Spider-Man', '', ''],
    ['https://example.com/Some.Show.S01E01.1080p-GRP/', 'Some Show', '', ''],
    ['https://example.com/Some.Show.S01E01.1080p-GRP?ref=1', 'Some Show', '', ''],
    ['https://example.com/dl/Some.Show.S01E01-GRP/download', 'Some Show', '', ''],
    ['https://example.com/get.php?id=5&name=Some.Show.S01E01-GRP&x=1', 'Some Show', '', ''],
    ['https://example.com/Some.Show.S01-GRP', 'Some Show', '', ''],
    ['https://example.com/Law.%26.Order.S01E01-GRP', 'Law & Order', '', ''],
    ['https://cdn.s1.example.com/some/page', '', '', ''],
    ['https://cdn.s1.example.com/Some.Show.S02E03-GRP', 'Some Show', '', ''],
    ['https://thetvdb.com/?id=364093&tab=series', 'tvdb:364093', '', ''],
    ['https://nzbplanet.net/details/0123abcd/Some.Movie.2026.1080p-GRP', '', '', ''],
    ['https://nzbplanet.net/series/42481', '', '', ''],
    ['https://example.com/movies?imdb=', '', '', ''],
    ['https://example.com/movies?imdb=0', '', '', ''],
    ['https://example.com/movies?imdb=100%', 'imdb:tt0000100', 'imdb:tt0000100', ''],
    ['https://example.com/tt0133093', '', '', ''],
    ['https://www.imdb.com/name/nm0000206/', '', '', ''],
    ['', '', '', '']
];

/** Chrome match pattern test, for the '*://host/path' patterns used here */
const matchesPattern = (pattern, url) => {
    const [, host, path] = pattern.match(/^\*:\/\/([^/]+)(\/.*)$/);
    const u = new URL(url);
    const glob = path.split('*').map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    const hostOk = host === '*' || u.hostname === host.slice(2) || u.hostname.endsWith(host.slice(1));
    return hostOk && new RegExp(`^${glob}$`).test(u.pathname + u.search);
};

describe('getSearchTermFromUrl', () => {
    test.each(links)('%s', (url, sonarr, radarr, lidarr) => {
        expect(getSearchTermFromUrl(url, 'sonarr')).toBe(sonarr);
        expect(getSearchTermFromUrl(url, 'radarr')).toBe(radarr);
        expect(getSearchTermFromUrl(url, 'lidarr')).toBe(lidarr);
        expect(getSearchTermFromUrl(url, 'readarr_ebook')).toBe('');
    });
});

describe.each(['eventPage.chrome.js', 'eventPage.js'])('menus built by %s', (file) => {
    const site = (id, type, extra) => ({ id, type, enabled: true, domain: `http://${id}`, searchPath: '/add/new?term=', ...extra });
    const settings = {
        config: { enabled: true, contextMenu: true },
        sites: [site('sonarr', 'sonarr'), site('radarr', 'radarr'), site('radarr4k', 'radarr', { name: 'Radarr 4K' }),
            site('lidarr', 'lidarr', { enabled: false }), site('readarr', 'readarr_ebook')]
    };
    let menus, opened, scripts;

    beforeEach(async () => {
        menus = [];
        opened = [];

        // any other extension API the script touches while loading is a harmless no-op
        const noop = () => new Proxy(function () {}, { get: (_t, k) => (k === 'then' ? undefined : noop()), apply: () => undefined });
        const real = {
            contextMenus: { removeAll: async () => { menus = []; }, create: item => menus.push(item), onClicked: { addListener() {} } },
            tabs: new Proxy({ create: async ({ url }) => opened.push(url) }, { get: (t, k) => t[k] || noop() })
        };
        const browser = new Proxy(real, { get: (t, k) => t[k] || noop() });

        scripts = loadExtensionScripts(['content/js/icons.js', 'content/js/core.js', file], { browser, chrome: browser, importScripts() {} });
        scripts.context.testSettings = settings;
        scripts.evaluate('getSettings = async () => testSettings');
        await scripts.evaluate('buildMenus(testSettings)');
    });

    const click = async info => {
        scripts.context.testInfo = info;
        await scripts.evaluate('onClickHandler(testInfo)');
        return opened;
    };

    test('selection entries are unchanged', () => {
        expect(menus.filter(m => m.contexts.includes('selection'))).toEqual([
            { title: 'Search Servarr', id: 'sonarrRadarrLidarr', contexts: ['selection'] },
            { title: 'Search Sonarr', parentId: 'sonarrRadarrLidarr', id: 'sonarrMenu', contexts: ['selection'] },
            { title: 'Radarr', parentId: 'sonarrRadarrLidarr', id: 'type-radarr', contexts: ['selection'] },
            { title: 'Search Radarr', parentId: 'type-radarr', id: 'radarrMenu', contexts: ['selection'] },
            { title: 'Search Radarr 4K', parentId: 'type-radarr', id: 'radarr4kMenu', contexts: ['selection'] },
            { title: 'Search Readarr (Ebook)', parentId: 'sonarrRadarrLidarr', id: 'readarrMenu', contexts: ['selection'] }
        ]);
    });

    test('link entries cover enabled instances that can search by id', () => {
        expect(menus.filter(m => m.contexts.includes('link')).map(m => m.id)).toEqual(
            ['sonarrRadarrLidarrLink', 'sonarrLinkMenu', 'link-type-radarr', 'radarrLinkMenu', 'radarr4kLinkMenu']);
        expect(new Set(menus.map(m => m.id)).size).toBe(menus.length);
    });

    test.each(links.filter(([url]) => url))('link entries are offered wherever there is a search term: %s', (url, sonarr, radarr) => {
        const shown = id => menus.find(m => m.id === id).targetUrlPatterns.some(p => matchesPattern(p, url));

        if (sonarr) expect(shown('sonarrLinkMenu')).toBe(true);
        if (radarr) expect(shown('radarrLinkMenu')).toBe(true);
        if (sonarr || radarr) expect(shown('sonarrRadarrLidarrLink')).toBe(true);
    });

    test('ordinary links and other apps\' ids get no entry', () => {
        const shown = (id, url) => menus.find(m => m.id === id).targetUrlPatterns.some(p => matchesPattern(p, url));

        expect(shown('sonarrRadarrLidarrLink', 'https://example.com/some/page')).toBe(false);
        expect(shown('sonarrRadarrLidarrLink', 'https://www.imdb.com/name/nm0000206/')).toBe(false);
        expect(shown('sonarrRadarrLidarrLink', 'https://nzbplanet.net/series/42481')).toBe(false);
        expect(shown('radarrLinkMenu', 'https://nzbplanet.net/details/0123abcd/Some.Show.S01E01-GRP')).toBe(false);
        expect(shown('sonarrLinkMenu', 'https://www.themoviedb.org/movie/603')).toBe(false);
        expect(shown('radarrLinkMenu', 'https://www.themoviedb.org/tv/1396')).toBe(false);
    });

    test('clicking searches the chosen instance', async () => {
        await click({ menuItemId: 'radarr4kLinkMenu', linkUrl: 'https://nzbplanet.net/movies?imdb=32558705' });
        await click({ menuItemId: 'sonarrMenu', selectionText: 'Fringe' });
        await click({ menuItemId: 'radarrLinkMenu', linkUrl: 'https://example.com/movies?imdb=' });

        expect(opened).toEqual(['http://radarr4k/add/new?term=imdb:tt32558705', 'http://sonarr/add/new?term=Fringe']);
    });
});
