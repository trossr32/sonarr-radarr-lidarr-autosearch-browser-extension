(function () {
    if (!window.__servarrEngines) window.__servarrEngines = { list: [], helpers: {} };

    var Def = window.__servarrEngines.helpers.DefaultEngine;

    // The site lifts links in the title by 5px (for its RSS icon) and indents them, so the icon is moved back in line.
    var iconStyle = 'width: 26px; height: 26px; margin: 0 8px 0 -5px; position: relative; top: 3px; vertical-align: middle;';

    function parseUrl(url) {
        try {
            var u = new URL(url);
            return /^(www\.)?nzbplanet\.net$/.test(u.hostname) ? u : null;
        } catch (e) {
            return null;
        }
    }

    // Movie pages are /movies?imdb=<IMDb id without the "tt">, optionally with filter and sort parameters.
    function getImdbId(url) {
        var u = parseUrl(url);
        if (!u || !/^\/movies\/?$/.test(u.pathname)) return '';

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
        iconStyle: iconStyle,
        getSearch: function (_el, doc) {
            var id = getImdbId(doc.location.href);
            return id ? 'imdb:' + id : '';
        }
    });

    // Series pages are /series/<site's own id>, so the id Sonarr needs comes from the page's TVDB button.
    var Series = Def({
        id: 'nzbplanet',
        key: 'nzbplanet-series',
        siteType: 'sonarr',
        match: function (_document, url) {
            var u = parseUrl(url);
            return !!u && /^\/series\/\d+\/?$/.test(u.pathname);
        },
        containerSelector: '.vmf-hero-title > h1',
        insertWhere: 'prepend',
        iconStyle: iconStyle,
        getSearch: function (el, doc) {
            var link = doc.querySelector('.tv-links a[href*="thetvdb.com"]');
            var m = link && link.href.match(/[?&]id=([1-9]\d*)/);
            if (m) return 'tvdb:' + m[1];

            // The title also holds an RSS link and possibly an icon already added for another instance
            return Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; })
                .map(function (n) { return n.textContent; }).join(' ').replace(/\s+/g, ' ').trim();
        }
    });

    window.__servarrEngines.list.push(Movie, Series);
})();
