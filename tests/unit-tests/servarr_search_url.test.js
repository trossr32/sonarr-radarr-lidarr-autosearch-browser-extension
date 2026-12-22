const { loadExtensionScripts } = require('./helpers/load-extension-scripts');

const extension = loadExtensionScripts();

/**
 * Mirrors the path-style term extraction in runServarrSearchInjection (content_script.js), which is still used for
 * legacy (pre v3) instances whose search path is e.g. '/addseries/'.
 * @param {string} searchUrl 
 * @param {string} siteSearchPath 
 * @returns search term
 */
let processServarrUrl = function(searchUrl, siteSearchPath) {
    if (searchUrl.indexOf(siteSearchPath) === -1) {
        return '';
    }

    let search = searchUrl.replace(/(.+\/)/g, '');
    let sdef = siteSearchPath.replace(/(\/)/g, '');

    return search.replace(sdef, '');
}

describe('servarr_search_url', () => {
    test.each`
      searchUrl                                         | siteSearchPath    | expectedResult
      ${'http://192.168.0.1:8989/add/new'}              | ${'/add/new/'}    | ${''}
      ${'https://192.168.0.1:7878/add/new'}             | ${'/add/new/'}    | ${''}
      ${'http://192.168.0.1:8989/add/new/'}             | ${'/add/new/'}    | ${''}
      ${'https://192.168.0.1:7878/add/new/'}            | ${'/add/new/'}    | ${''}
      ${'http://192.168.0.1:8989/add/new/test'}         | ${'/add/new/'}    | ${'test'}
      ${'https://192.168.0.1:7878/add/new/test'}        | ${'/add/new/'}    | ${'test'}
      ${'http://192.168.0.1:8989/addseries'}            | ${'/addseries/'}  | ${''}
      ${'https://192.168.0.1:7878/addmovies'}           | ${'/addmovies/'}  | ${''}
      ${'http://192.168.0.1:8989/addseries/'}           | ${'/addseries/'}  | ${''}
      ${'https://192.168.0.1:7878/addmovies/'}          | ${'/addmovies/'}  | ${''}
      ${'http://192.168.0.1:8989/addseries/test'}       | ${'/addseries/'}  | ${'test'}
      ${'https://192.168.0.1:7878/addmovies/test'}      | ${'/addmovies/'}  | ${'test'}
      ${'http://192.168.0.1:8989/add/new?term=test'}    | ${'/add/new/'}    | ${''}
      ${'https://192.168.0.1:7878/add/new?term=test'}   | ${'/add/new/'}    | ${''}
      ${'http://192.168.0.1:8989/addseries?term=test'}  | ${'/addseries/'}  | ${''}
      ${'https://192.168.0.1:7878/addmovies?term=test'} | ${'/addmovies/'}  | ${''}
    `(`gets search term ('$expectedResult') using search url ('$searchUrl') and site search path ('$siteSearchPath')`, ({ searchUrl, siteSearchPath, expectedResult }) => {
        expect(processServarrUrl(searchUrl, siteSearchPath)).toBe(expectedResult);
    })
  })

// The real implementation from core.js
const sanitizeSearchTerm = extension.evaluate('sanitizeSearchTerm');

describe('sanitizeSearchTerm', () => {
    test.each`
      input                    | expected
      ${'S.W.A.T. Exiles'}    | ${'SWAT Exiles'}
      ${'S.W.A.T.'}           | ${'SWAT'}
      ${'Dr. House'}           | ${'Dr House'}
      ${'Mr. Robot'}           | ${'Mr Robot'}
      ${'Fringe'}              | ${'Fringe'}
      ${'Y: The Last Man'}     | ${'Y: The Last Man'}
      ${'S.H.I.E.L.D.'}       | ${'SHIELD'}
      ${'imdb:tt1234567'}      | ${'imdb:tt1234567'}
      ${'tmdb:12345'}          | ${'tmdb:12345'}
      ${''}                    | ${''}
    `(`sanitizes '$input' → '$expected'`, ({ input, expected }) => {
        expect(sanitizeSearchTerm(input)).toBe(expected);
    });
});

const buildServarrSearchUrl = extension.evaluate('buildServarrSearchUrl');

describe('buildServarrSearchUrl', () => {
    const querySite = { domain: 'http://192.168.0.1:8989', searchPath: '/add/new?term=' };
    const pathSite = { domain: 'http://192.168.0.1:8989', searchPath: '/addseries/' };

    test.each`
      term                     | expected
      ${'Fringe'}              | ${'http://192.168.0.1:8989/add/new?term=Fringe'}
      ${'  Fringe  '}          | ${'http://192.168.0.1:8989/add/new?term=Fringe'}
      ${'The Dark Knight'}     | ${'http://192.168.0.1:8989/add/new?term=The%20Dark%20Knight'}
      ${'imdb:tt1119644'}      | ${'http://192.168.0.1:8989/add/new?term=imdb:tt1119644'}
      ${'S.W.A.T. Exiles'}     | ${'http://192.168.0.1:8989/add/new?term=S.W.A.T.%20Exiles'}
      ${'Robot 2.0'}           | ${'http://192.168.0.1:8989/add/new?term=Robot%202.0'}
      ${'Tom & Jerry'}         | ${'http://192.168.0.1:8989/add/new?term=Tom%20%26%20Jerry'}
      ${'C++ #1 100%?'}        | ${'http://192.168.0.1:8989/add/new?term=C%2B%2B%20%231%20100%25%3F'}
      ${''}                    | ${'http://192.168.0.1:8989/add/new?term='}
      ${null}                  | ${'http://192.168.0.1:8989/add/new?term='}
    `(`query-style search path keeps '$term' intact → '$expected'`, ({ term, expected }) => {
        expect(buildServarrSearchUrl(querySite, term)).toBe(expected);
    });

    test.each`
      term                     | expected
      ${'Fringe'}              | ${'http://192.168.0.1:8989/addseries/Fringe'}
      ${'imdb:tt1119644'}      | ${'http://192.168.0.1:8989/addseries/imdb:tt1119644'}
      ${'S.W.A.T. Exiles'}     | ${'http://192.168.0.1:8989/addseries/SWAT%20Exiles'}
      ${'Mr. Robot'}           | ${'http://192.168.0.1:8989/addseries/Mr%20Robot'}
    `(`path-style search path strips dots from '$term' → '$expected'`, ({ term, expected }) => {
        expect(buildServarrSearchUrl(pathSite, term)).toBe(expected);
    });

    test('a trailing slash on the domain is not doubled up', () => {
        expect(buildServarrSearchUrl({ domain: 'http://192.168.0.1:8989/', searchPath: '/add/new?term=' }, 'Fringe'))
            .toBe('http://192.168.0.1:8989/add/new?term=Fringe');
    });

    test('a URL base on the domain is kept', () => {
        expect(buildServarrSearchUrl({ domain: 'https://example.com/sonarr', searchPath: '/add/new?term=' }, 'Fringe'))
            .toBe('https://example.com/sonarr/add/new?term=Fringe');
    });
});

const getQueryStyleRedirectUrl = extension.evaluate('getQueryStyleRedirectUrl');

describe('getQueryStyleRedirectUrl', () => {
    test.each`
      href                                                      | searchPath              | expected
      ${'http://192.168.0.1:8989/add/new/fringe'}               | ${'/add/new?term='}     | ${'http://192.168.0.1:8989/add/new?term=fringe'}
      ${'http://192.168.0.1:8989/add/new/fringe/'}              | ${'/add/new?term='}     | ${'http://192.168.0.1:8989/add/new?term=fringe'}
      ${'http://192.168.0.1:8989/add/new/The%20Dark%20Knight'}  | ${'/add/new?term='}     | ${'http://192.168.0.1:8989/add/new?term=The%20Dark%20Knight'}
      ${'http://192.168.0.1:8989/add/new/imdb:tt1119644'}       | ${'/add/new?term='}     | ${'http://192.168.0.1:8989/add/new?term=imdb:tt1119644'}
      ${'http://192.168.0.1:8989/add/new/C%2B%2B'}              | ${'/add/new?term='}     | ${'http://192.168.0.1:8989/add/new?term=C%2B%2B'}
      ${'https://example.com/sonarr/add/new/fringe'}            | ${'/add/new?term='}     | ${'https://example.com/sonarr/add/new?term=fringe'}
      ${'http://192.168.0.1:8686/add/search/boards%20of%20canada'} | ${'/add/search?term='} | ${'http://192.168.0.1:8686/add/search?term=boards%20of%20canada'}
      ${'http://192.168.0.1:8989/add/new/fringe'}               | ${'/add/new/?term='}    | ${'http://192.168.0.1:8989/add/new/?term=fringe'}
    `(`path-style '$href' redirects to '$expected'`, ({ href, searchPath, expected }) => {
        expect(getQueryStyleRedirectUrl(href, searchPath)).toBe(expected);
    });

    test.each`
      href                                                | searchPath
      ${'http://192.168.0.1:8989/add/new'}                | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/add/new/'}               | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/add/new?term=fringe'}    | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/add/new/?term=fringe'}   | ${'/add/new/?term='}
      ${'http://192.168.0.1:8989/add/new/?term=fringe'}   | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/add/new/#fringe'}        | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/add/import'}             | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/series/fringe'}          | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/add/new/a/b'}            | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/add/new/%20'}            | ${'/add/new?term='}
      ${'http://192.168.0.1:8989/addseries/fringe'}       | ${'/addseries/'}
      ${''}                                               | ${'/add/new?term='}
    `(`'$href' with search path '$searchPath' is left alone`, ({ href, searchPath }) => {
        expect(getQueryStyleRedirectUrl(href, searchPath)).toBeNull();
    });

    test('a redirect target is never itself redirected', () => {
        const target = getQueryStyleRedirectUrl('http://192.168.0.1:8989/add/new/fringe', '/add/new?term=');

        expect(getQueryStyleRedirectUrl(target, '/add/new?term=')).toBeNull();
    });
});
