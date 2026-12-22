(function(){
    if (!window.__servarrEngines) window.__servarrEngines = { list: [], helpers: {} };
    
    var Def = window.__servarrEngines.helpers.DefaultEngine;

    // SensCritique pages carry a second <h1> in the footer's app promo ("HeroSection"), so target the product
    // title only; otherwise the promo heading gets an icon too.
    var TITLE_SELECTOR = 'h1:not([class*="HeroSection"])';

    function titleText(el, doc) {
        var n = (el && el.textContent) ? el : doc.querySelector(TITLE_SELECTOR);

        return (n && (n.textContent || '').trim()) || '';
    }

    var TV = Def({
        id: 'senscritique',
        key: 'senscritique-tv',
        urlIncludes: ['senscritique.com/serie'],
        siteType: 'sonarr',
        containerSelector: TITLE_SELECTOR,
        insertWhere: 'prepend',
        iconStyle: 'width: 30px; margin: 0 10px 0 0;',
        getSearch: titleText
    });

    var Movie = Def({
        id: 'senscritique',
        key: 'senscritique-movie',
        urlIncludes: ['senscritique.com/film'],
        siteType: 'radarr',
        containerSelector: TITLE_SELECTOR,
        insertWhere: 'prepend',
        iconStyle: 'width: 30px; margin: 0 10px 0 0;',
        getSearch: titleText
    });

    window.__servarrEngines.list.push(TV, Movie);
})();
