(function () {
    if (!window.__servarrEngines) window.__servarrEngines = { list: [], helpers: {} };

    var Def = window.__servarrEngines.helpers.DefaultEngine;

    function isOrpheusPage(url, path) {
        var u;
        try {
            u = new URL(url);
        } catch (e) {
            return false;
        }

        var host = u.hostname;
        if (host !== 'orpheus.network' && !/\.orpheus\.network$/.test(host)) return false;

        return u.pathname === path &&
            /^\d+$/.test(u.searchParams.get('id') || '') &&
            !u.searchParams.has('action');
    }

    var Artist = Def({
        id: 'orpheus',
        key: 'orpheus-artist',
        siteType: 'lidarr',
        match: function (_document, url) {
            return isOrpheusPage(url, '/artist.php');
        },
        containerSelector: '.thin > .header > h2',
        insertWhere: 'prepend',
        iconStyle: 'width: 26px; margin: 0 4px -4px 0;',
        getSearch: function (el) {
            return el.textContent.trim().replace(/(?: \(Revision #\d+\))?(?: \[Showcase\])?$/, '');
        }
    });

    var Album = Def({
        id: 'orpheus',
        key: 'orpheus-album',
        siteType: 'lidarr',
        match: function (_document, url) {
            return isOrpheusPage(url, '/torrents.php');
        },
        containerSelector: '.thin > .header > h2',
        insertWhere: 'prepend',
        iconStyle: 'width: 26px; margin: 0 4px -4px 0;',
        getSearch: function (el) {
            var titleLink = el.querySelector('a[href^="torrents.php?id="]');
            var title = titleLink ? titleLink.textContent.trim() : '';
            if (!title) return '';

            var artistLink = el.querySelector('a[href^="artist.php?id="]');
            var artist = artistLink ? artistLink.textContent.trim() : '';

            return artist ? artist + ' ' + title : title;
        }
    });

    window.__servarrEngines.list.push(Artist, Album);
})();
