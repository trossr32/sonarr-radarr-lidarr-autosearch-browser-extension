(function(){
    if (!window.__servarrEngines) window.__servarrEngines = { list: [], helpers: {} };

    var Def = window.__servarrEngines.helpers.DefaultEngine;

    var TV = Def({
        id: 'iptorrents',
        key: 'iptorrents-tv',
        // IPTorrents runs under several domains/TLDs (.com, .net, .me, .eu, ...)
        match: function (_doc, url) { return /iptorrents\.[a-z.]+\/tv/i.test(url); },
        siteType: 'sonarr',
        containerSelector: 'b.MovieTitle',
        insertWhere: 'append',
        iconStyle: 'width: 20px; margin: 5px 0 0 0;',
        getSearch: function(_el,doc){ 
            var a=_el && _el.querySelector('a'); 
            return (a && (a.textContent||'').trim())||''; 
        }
    });

    var Movies = Def({
        id: 'iptorrents',
        key: 'iptorrents-movies',
        match: function (_doc, url) { return /iptorrents\.[a-z.]+\/movies/i.test(url); },
        siteType: 'radarr',
        containerSelector: 'b.MovieTitle',
        insertWhere: 'append',
        iconStyle: 'width: 20px; margin: 5px 0 0 0;',
        getSearch: function(_el,doc){
            var a = _el && _el.querySelector('a');
            var href = (a && a.href) || '';
            var m = href.match(/(tt\d{5,10})/i);
            return m ? ('imdb:' + m[1]) : '';
        }
    });

    // Individual torrent pages (/torrent.php?id=123 or /t/123) cover every category, so the target comes from the category tag.
    var Torrent = Def({
        id: 'iptorrents',
        key: 'iptorrents-torrent',
        match: function (_doc, url) { return /^https?:\/\/([^/]+\.)?iptorrents\.[a-z.]+\/(torrent\.php\?(.*&)?id=\d+|t\/\d+(?=[?#]|$))/i.test(url); },
        resolveSiteType: function (doc) {
            return window.__servarrEngines.helpers.pickSiteIdFromDocument(doc, '.dBox .tz-cat', null, [
                { siteId: 'radarr', pattern: /^movie/i },
                { siteId: 'sonarr', pattern: /^(tv|anime)\b/i }
            ]);
        },
        containerSelector: '.dBox > h2',
        insertWhere: 'prepend',
        iconStyle: 'width: 26px; margin: 0 6px -5px 0;',
        getSearch: function (_el, doc) {
            var category = doc.querySelector('.dBox .tz-cat');
            if (category && /^movie/i.test(category.textContent.trim())) {
                var imdb = doc.querySelector('#media a[href*="imdb.com/title/tt"]');
                var m = imdb && imdb.href.match(/tt\d{5,10}/i);
                if (m) return 'imdb:' + m[0];
            }

            // The title is the first text node; the element also holds inline styles and ratings.
            var title = doc.querySelector('#media .main .tt');
            var text = title && title.firstChild ? title.firstChild.textContent.trim() : '';
            return text.replace(/\s*\(\d{4}\)$/, '');
        }
    });

    window.__servarrEngines.list.push(TV, Movies, Torrent);
})();
