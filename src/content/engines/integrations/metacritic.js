(function(){
    if (!window.__servarrEngines) window.__servarrEngines = { list: [], helpers: {} };

    var Def  = window.__servarrEngines.helpers.DefaultEngine;

    // The title lives in the hero heading. Metacritic has restyled this twice: the 2024 redesign wrapped it in a
    // BEM "product-hero__title" div, and the late-2026 Tailwind rebuild dropped the class names entirely, leaving
    // <div data-testid="hero-title"><h1>The Dark Knight</h1></div>. Both are matched so either markup works.
    // (The og:title can't be used: it carries " Reviews - Metacritic" noise.)
    var HERO_TITLE_SELECTOR = '[data-testid="hero-title"] h1, div[class*="product-hero__title"] h1';

    function heroTitle(el, doc){
        var h = (el && el.textContent) ? el : (doc.querySelector(HERO_TITLE_SELECTOR) || doc.querySelector('h1'));
        return (h && h.textContent || '').trim();
    }

    var Engine = Def({
        id: 'metacritic',
        key: 'metacritic',
        // Only run on the tv/movie detail pages (skip game/music etc.)
        urlIncludes: ['metacritic.com/tv/', 'metacritic.com/movie/'],
        deferMs: 500,
        containerSelector: HERO_TITLE_SELECTOR,
        insertWhere: 'prepend',
        iconStyle: 'width: 32px; margin: 0px 10px 0 0;',
        // meta[name="adtags"] and og:type no longer exist, so route off the URL path.
        resolveSiteType: function(_doc, url){
            if (/metacritic\.com\/tv\//i.test(url)) return 'sonarr';
            if (/metacritic\.com\/movie\//i.test(url)) return 'radarr';
            return null;
        },
        spa: {
            domains: ['metacritic.com'],
            urlCheckIntervalMs: 500
        },
        getSearch: function(el, doc){ return heroTitle(el, doc); }
    });

    window.__servarrEngines.list.push(Engine);

    // Metacritic is a heavily-hydrated React/ad-laden page: the hero title container
    // can mount (or remount) after the content script's initial pass, so a single
    // engine run may snapshot an empty container set and inject nothing — with no
    // retry. This is timing-dependent and shows up on slower CI runners. Re-run the
    // engines a few times until the icon is injected. Gated to Metacritic detail
    // pages because every engine file is injected on every page.
    if (/metacritic\.com\/(tv|movie)\//i.test(location.href)) {
        var __mcAttempts = 0;
        var __mcTimer = setInterval(function () {
            __mcAttempts++;
            if (document.querySelector('a[data-servarr-icon="true"]') || __mcAttempts >= 12) {
                clearInterval(__mcTimer);
                return;
            }
            if (document.querySelector(HERO_TITLE_SELECTOR) &&
                typeof window.runEngines === 'function') {
                window.runEngines();
            }
        }, 600);
    }
})();
