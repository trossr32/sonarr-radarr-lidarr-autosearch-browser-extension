(function () {
    if (!window.__servarrEngines) window.__servarrEngines = { list: [], helpers: {} };

    var Def = window.__servarrEngines.helpers.DefaultEngine;

    // Movie pages are /movies?imdb=<IMDb id without the "tt">, optionally with filter and sort parameters.
    function getImdbId(url) {
        var u;
        try {
            u = new URL(url);
        } catch (e) {
            return '';
        }

        if (!/^(www\.)?nzbplanet\.net$/.test(u.hostname) || !/^\/movies\/?$/.test(u.pathname)) return '';

        var m = (u.searchParams.get('imdb') || '').match(/^(?:tt)?0*([1-9]\d{0,9})$/i);

        // IMDb ids are padded to at least 7 digits
        return m ? 'tt' + m[1].padStart(7, '0') : '';
    }

    var Movie = Def({
        id: 'nzbplanet',
        key: 'nzbplanet-movie',
        siteType: 'radarr',
        match: function (_document, url) {
            return getImdbId(url) !== '';
        },
        containerSelector: '.vmf-hero-title > h1',
        insertWhere: 'prepend',
        iconStyle: 'width: 26px; height: 26px; margin: 0 8px -4px 0;',
        getSearch: function (_el, doc) {
            var id = getImdbId(doc.location.href);
            return id ? 'imdb:' + id : '';
        }
    });

    window.__servarrEngines.list.push(Movie);
})();
