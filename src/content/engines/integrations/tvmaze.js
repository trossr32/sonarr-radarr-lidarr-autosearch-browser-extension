// content/engines/integrations/tvmaze.js
// Each selector lists the current markup and the one from before TVmaze's December 2026 redesign.
(function () {
    if (!window.__servarrEngines) window.__servarrEngines = { list: [], helpers: {} };
    var Def = window.__servarrEngines.helpers.DefaultEngine;

    var ShowPage = Def({
        id: 'tvmaze',
        key: 'tvmaze-show',
        urlIncludes: ['tvmaze.com/shows/'],
        siteType: 'sonarr',
        containerSelector: '.tvm-show-header h1, h1.show-for-medium',
        insertWhere: 'prepend',
        iconStyle: 'width: 32px; margin: -8px 10px 0 0;',
        getSearch: function (el, doc) {
            return (el && (el.textContent || '').trim()) || '';
        }
    });

    var Countdown = Def({
        id: 'tvmaze',
        key: 'tvmaze-countdown',
        urlIncludes: ['tvmaze.com/countdown'],
        siteType: 'sonarr',
        containerSelector: '.tvm-countdown-card-title, div.show-name',
        insertWhere: 'prepend',
        iconStyle: 'width: 24px; margin: -8px 10px 0 0;',
        getSearch: function (el, doc) {
            return (el && (el.textContent || '').trim()) || '';
        }
    });

    var ShowsList = Def({
        id: 'tvmaze',
        key: 'tvmaze-shows',
        match: function (_doc, url) {
            // Directory root only (with optional trailing slash / query / hash);
            // excludes show detail pages like tvmaze.com/shows/158/fringe.
            return /tvmaze\.com\/shows\/?($|[?#])/i.test(url);
        },
        siteType: 'sonarr',
        containerSelector: 'h2.tvm-show-card-title, span.title h2',
        insertWhere: 'prepend',
        iconStyle: 'width: 16px; height: 16px; margin: -2px 6px 0 0; display: inline-block; vertical-align: middle;',
        getSearch: function (el, doc) {
            return (el && (el.textContent || '').trim()) || '';
        }
    });

    window.__servarrEngines.list.push(ShowPage, Countdown, ShowsList);
})();
