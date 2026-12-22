/**
 * Exercises settings handling, the context menu access key, custom icon URLs and the API call wrapper using the real
 * code from content/js/core.js and content/js/icons.js
 */
const { loadExtensionScripts } = require('./helpers/load-extension-scripts');

const STORAGE_KEY = 'sonarrRadarrLidarrAutosearchSettings';

/**
 * Load the extension with a settings object already in storage (JSON, so it is created inside the script context)
 */
function loadWithStoredSettings(stored, globals = {}) {
    const extension = loadExtensionScripts(undefined, globals);

    if (stored) {
        extension.evaluate(`browser.storage._data.${STORAGE_KEY} = ${JSON.stringify(stored)}`);
    }

    return extension;
}

/** Read settings back as plain JSON so they can be compared with objects from this realm */
const readSettings = async (extension) => JSON.parse(await extension.evaluate('getSettings().then(JSON.stringify)'));

const defaults = () => JSON.parse(loadExtensionScripts().evaluate('JSON.stringify(defaultSettings)'));

describe('getSettings search path migration', () => {
    test('defaults use query-style search paths', async () => {
        const settings = await readSettings(loadWithStoredSettings(null));

        expect(settings.sites.map(s => [s.type, s.searchPath])).toEqual([
            ['sonarr', '/add/new?term='],
            ['radarr', '/add/new?term='],
            ['lidarr', '/add/search?term='],
            ['readarr_ebook', '/add/search?term='],
            ['readarr_audiobook', '/add/search?term=']
        ]);
    });

    test('stored path-style defaults are upgraded to query-style when read', async () => {
        const stored = defaults();

        stored.sites.find(s => s.id === 'sonarr').searchPath = '/add/new/';
        stored.sites.find(s => s.id === 'radarr').searchPath = '/add/new/';
        stored.sites.find(s => s.id === 'lidarr').searchPath = '/add/search/';

        const settings = await readSettings(loadWithStoredSettings(stored));

        expect(settings.sites.find(s => s.id === 'sonarr').searchPath).toBe('/add/new?term=');
        expect(settings.sites.find(s => s.id === 'radarr').searchPath).toBe('/add/new?term=');
        expect(settings.sites.find(s => s.id === 'lidarr').searchPath).toBe('/add/search?term=');
    });

    test.each(['/addseries/', '/addmovies/', '/add/new/?term=', '/custom/path/', ''])(
        `a stored search path of '%s' is left as it is`, async (searchPath) => {
            const stored = defaults();

            stored.sites.find(s => s.id === 'sonarr').searchPath = searchPath;

            const settings = await readSettings(loadWithStoredSettings(stored));

            expect(settings.sites.find(s => s.id === 'sonarr').searchPath).toBe(searchPath);
        });
});

describe('getSettings integrations', () => {
    test('warnings are restored by integration id, whatever order the stored integrations are in', async () => {
        const stored = defaults();
        const expectedWarnings = stored.integrations.filter(i => i.warning).map(i => [i.id, i.warning]);

        expect(expectedWarnings.length).toBeGreaterThan(0);

        // strip the warnings and reverse the order, as if stored by an older version with a different list
        stored.integrations.forEach(i => { delete i.warning; });
        stored.integrations.reverse();

        const settings = await readSettings(loadWithStoredSettings(stored));

        expect(settings.integrations.filter(i => i.warning).map(i => [i.id, i.warning]).sort()).toEqual(expectedWarnings.sort());
    });

    test('integrations added since the settings were stored are appended, keeping the stored enabled state of the rest', async () => {
        const stored = defaults();
        const removed = stored.integrations.pop();

        stored.integrations[0].enabled = false;

        const settings = await readSettings(loadWithStoredSettings(stored));

        expect(settings.integrations.map(i => i.id)).toContain(removed.id);
        expect(settings.integrations.length).toBe(defaults().integrations.length);
        expect(settings.integrations[0].enabled).toBe(false);
    });
});

describe('context menu access key', () => {
    const applyMenuAccessKey = loadExtensionScripts().evaluate('applyMenuAccessKey');

    test.each`
      title                | accessKey     | expected
      ${'Search Servarr'}  | ${''}         | ${'Search Servarr'}
      ${'Search Servarr'}  | ${null}       | ${'Search Servarr'}
      ${'Search Servarr'}  | ${undefined}  | ${'Search Servarr'}
      ${'Search Servarr'}  | ${' '}        | ${'Search Servarr'}
      ${'Search Servarr'}  | ${'&'}        | ${'Search Servarr'}
      ${'Search Servarr'}  | ${'S'}        | ${'&Search Servarr'}
      ${'Search Servarr'}  | ${'v'}        | ${'Search Ser&varr'}
      ${'Search Servarr'}  | ${'V'}        | ${'Search Ser&varr'}
      ${'Search Servarr'}  | ${'x'}        | ${'Search Servarr (&X)'}
      ${'Search Servarr'}  | ${'1'}        | ${'Search Servarr (&1)'}
      ${'Search Servarr'}  | ${'va'}       | ${'Search Ser&varr'}
      ${'Film & TV'}       | ${'t'}        | ${'Film && &TV'}
    `(`'$title' with access key '$accessKey' → '$expected'`, ({ title, accessKey, expected }) => {
        expect(applyMenuAccessKey(title, accessKey)).toBe(expected);
    });

    test('defaults to no access key, and is added to stored settings that predate it', async () => {
        const stored = defaults();

        delete stored.config.contextMenuAccessKey;

        const settings = await readSettings(loadWithStoredSettings(stored));

        expect(settings.config.contextMenuAccessKey).toBe('');
    });
});

describe('custom icon URL', () => {
    const sanitizeCustomIconUrl = loadExtensionScripts().evaluate('sanitizeCustomIconUrl');

    test.each`
      url                                               | expected
      ${'https://example.com/icons/radarr-4k.png'}      | ${'https://example.com/icons/radarr-4k.png'}
      ${'  https://example.com/icons/radarr-4k.svg  '}  | ${'https://example.com/icons/radarr-4k.svg'}
      ${'http://192.168.0.5:7575/icons/sonarr-4k.png'}  | ${'http://192.168.0.5:7575/icons/sonarr-4k.png'}
      ${'https://example.com/a b.png'}                  | ${'https://example.com/a%20b.png'}
      ${"https://example.com/a'b(c).png"}               | ${'https://example.com/a%27b%28c%29.png'}
    `(`accepts '$url'`, ({ url, expected }) => {
        expect(sanitizeCustomIconUrl(url)).toBe(expected);
    });

    test.each([
        [''],
        ['   '],
        [null],
        [undefined],
        [42],
        ['radarr-4k.png'],
        ['example.com/radarr-4k.png'],
        ['//example.com/radarr-4k.png'],
        ['javascript:alert(1)'],
        ['data:image/png;base64,AAAA'],
        ['file:///C:/icons/radarr-4k.png'],
        ['ftp://example.com/radarr-4k.png']
    ])(`rejects %p`, (url) => {
        expect(sanitizeCustomIconUrl(url)).toBeNull();
    });

    test('accepts an address up to the length limit and rejects a longer one', () => {
        const max = sanitizeCustomIconUrl.maxLength;
        const prefix = 'https://example.com/';
        const longest = prefix + 'a'.repeat(max - prefix.length);

        expect(max).toBe(500);
        expect(sanitizeCustomIconUrl(longest)).toBe(longest);
        expect(sanitizeCustomIconUrl(longest + 'a')).toBeNull();
    });

    test('a stored custom icon URL survives a settings read', async () => {
        const stored = defaults();

        stored.sites.find(s => s.id === 'radarr').icon.customUrl = 'https://example.com/icons/radarr-4k.png';

        const settings = await readSettings(loadWithStoredSettings(stored));

        expect(settings.sites.find(s => s.id === 'radarr').icon.customUrl).toBe('https://example.com/icons/radarr-4k.png');
    });
});

describe('callApi', () => {
    const jsonResponse = (status, body) => ({
        ok: status >= 200 && status < 300,
        status,
        json: async () => {
            if (body === undefined) throw new SyntaxError('Unexpected end of JSON input');
            return body;
        }
    });

    /** Enable the radarr / sonarr / lidarr default sites with an API key, served by the given fetch stub */
    function loadWithApi(fetchStub, siteOverrides = {}) {
        const stored = defaults();

        stored.sites.forEach(s => { s.apiKey = 'key'; Object.assign(s, siteOverrides[s.id] || {}); });

        const fetchMock = jest.fn(async (url) => fetchStub(String(url)));

        return { extension: loadWithStoredSettings(stored, { fetch: fetchMock }), fetchMock };
    }

    const call = async (extension, siteId) => JSON.parse(await extension.evaluate(
        `callApi({ siteId: '${siteId}', endpoint: 'Version' }).then(r => JSON.stringify({ success: r.success, version: r.data && r.data.version, error: r.error ? r.error.message : null }))`
    ));

    const storedSite = async (extension, siteId) => (await readSettings(extension)).sites.find(s => s.id === siteId);

    test.each`
      siteId       | version            | expectedSearchPath
      ${'radarr'}  | ${'7.0.3.10918'}   | ${'/add/new?term='}
      ${'sonarr'}  | ${'5.0.0.3190'}    | ${'/add/new?term='}
      ${'sonarr'}  | ${'4.0.20.3014'}   | ${'/add/new?term='}
      ${'lidarr'}  | ${'4.0.0.1'}       | ${'/add/search?term='}
    `(`$siteId $version: the test succeeds with one request and sets the search path`, async ({ siteId, version, expectedSearchPath }) => {
        const { extension, fetchMock } = loadWithApi(() => jsonResponse(200, { version }), { [siteId]: { searchPath: '/somewhere/else/' } });

        expect(await call(extension, siteId)).toEqual({ success: true, version, error: null });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect((await storedSite(extension, siteId)).searchPath).toBe(expectedSearchPath);
    });

    test('a legacy instance falls back to the unversioned API and gets a path-style search path', async () => {
        const { extension, fetchMock } = loadWithApi((url) => url.includes('/api/v3/') ? jsonResponse(404) : jsonResponse(200, { version: '2.0.0.5344' }));

        expect(await call(extension, 'sonarr')).toEqual({ success: true, version: '2.0.0.5344', error: null });
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect((await storedSite(extension, 'sonarr')).searchPath).toBe('/addseries/');
    });

    test('an unrecognised version still succeeds and leaves the advanced settings alone', async () => {
        const { extension, fetchMock } = loadWithApi(() => jsonResponse(200, { version: '1.0.0.1' }), { radarr: { searchPath: '/keep/me/' } });

        // console.warn is expected here
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

        expect(await call(extension, 'radarr')).toEqual({ success: true, version: '1.0.0.1', error: null });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect((await storedSite(extension, 'radarr')).searchPath).toBe('/keep/me/');

        warn.mockRestore();
    });

    test('auto populate turned off leaves the advanced settings alone', async () => {
        const { extension } = loadWithApi(() => jsonResponse(200, { version: '7.0.3.10918' }), { radarr: { searchPath: '/keep/me/', autoPopAdvancedFromApi: false } });

        expect((await call(extension, 'radarr')).success).toBe(true);
        expect((await storedSite(extension, 'radarr')).searchPath).toBe('/keep/me/');
    });

    test('a rejected API key is reported as such, without trying the legacy API', async () => {
        const { extension, fetchMock } = loadWithApi(() => jsonResponse(401));
        const result = await call(extension, 'radarr');

        expect(result.success).toBe(false);
        expect(result.error).toBe('the API key was rejected (HTTP 401)');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    test('a 404 from both APIs reports the 404 rather than a JSON parsing error', async () => {
        const { extension, fetchMock } = loadWithApi(() => jsonResponse(404));
        const result = await call(extension, 'radarr');

        expect(result.success).toBe(false);
        expect(result.error).toBe('no Servarr API was found at this address (HTTP 404)');
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test('a non-JSON success response (not a Servarr instance) is explained', async () => {
        const { extension } = loadWithApi(() => jsonResponse(200));
        const result = await call(extension, 'radarr');

        expect(result.success).toBe(false);
        expect(result.error).toBe('the response was not JSON, so this does not look like a Servarr API');
    });

    test('a network failure reports the original error', async () => {
        const { extension, fetchMock } = loadWithApi(() => { throw new TypeError('Failed to fetch'); });
        const result = await call(extension, 'radarr');

        expect(result.success).toBe(false);
        expect(result.error).toBe('Failed to fetch');
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test('lidarr has a single API URL, so a failure is not retried', async () => {
        const { extension, fetchMock } = loadWithApi(() => jsonResponse(500));
        const result = await call(extension, 'lidarr');

        expect(result.success).toBe(false);
        expect(result.error).toBe('the instance responded with HTTP 500');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});
