import { iconDataLocator } from '../constants';
import { test as base, expect } from '../fixtures';
import { getExpectedRadarrUrl, getExpectedSonarrUrl, waitForServarrIcon } from '../helpers';

const origin = 'https://nzbplanet.net';

// Trimmed from real pages. Only the title may get an icon, not the site heading or the release rows.
const pageHtml = (title: string, links = '') => `<!doctype html><html><body>
<h1><a href="/">NzbPlanet</a></h1>
<div class="vmf-hero"><div class="vmf-hero-title"><h1>${title}</h1></div></div>
<div class="tv-links">${links}</div>
<table id="browsetable"><tr><td class="item"><a class="title" href="/details/abc/Some.Movie.2026">Some Movie 2026</a></td>
<td><a href="/movies?imdb=7654321" title="Movie Link">link</a></td></tr></table>
</body></html>`;

const moviePage = pageHtml('Some Movie (2026)');
const seriesTitle = 'Some Show  <a href="/rss?tvinfo=42" title="RSS Feed"><i></i></a>';
const tvdbLink = '<a href="https://derefer.nzbplanet.net/?url=http://thetvdb.com/?tab=series&amp;id=364093">TVDB</a>';
const seriesPage = pageHtml(seriesTitle, tvdbLink + '<a href="https://derefer.nzbplanet.net/?url=http://www.tvmaze.com/shows/42193">TVMaze</a>');

// NZBPlanet needs a login, so every request to it is answered here and none reaches the site.
const test = base.extend<{ serve: (html: string) => void }>({
  serve: [async ({ context }, use) => {
    let html = moviePage;
    await context.route(/^https?:\/\/([^/]+\.)?nzbplanet\.net\//, route =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
    await use(value => { html = value; });
  }, { auto: true }],
});

const movies = [
  { name: 'movie', path: '/movies?imdb=32558705', term: 'imdb:tt32558705' },
  { name: 'filtered and sorted movie', path: '/movies?imdb=32558705&ob=size_desc&offset=0', term: 'imdb:tt32558705' },
  { name: 'movie with a short id', path: '/movies?imdb=133093', term: 'imdb:tt0133093' },
  { name: 'movie with a padded id', path: '/movies?imdb=0133093', term: 'imdb:tt0133093' },
];

for (const { name, path, term } of movies) {
  test(`nzbplanet ${name} has radarr icon`, async ({ page }) => {
    await page.goto(origin + path);
    await waitForServarrIcon(page);

    await expect(page.locator(iconDataLocator)).toHaveCount(1);
    await expect(page.locator(`.vmf-hero-title > h1 > ${iconDataLocator}`)).toHaveAttribute('href', getExpectedRadarrUrl(term));
  });
}

const series = [
  { name: 'series', path: '/series/42481', html: seriesPage, term: 'tvdb:364093' },
  { name: 'filtered series', path: '/series/42481?season=S03&filter=', html: seriesPage, term: 'tvdb:364093' },
  { name: 'series without a tvdb link', path: '/series/42481', html: pageHtml(seriesTitle), term: 'Some%20Show' },
];

for (const { name, path, html, term } of series) {
  test(`nzbplanet ${name} has sonarr icon`, async ({ page, serve }) => {
    serve(html);
    await page.goto(origin + path);
    await waitForServarrIcon(page);

    await expect(page.locator(iconDataLocator)).toHaveCount(1);
    await expect(page.locator(`.vmf-hero-title > h1 > ${iconDataLocator}`)).toHaveAttribute('href', getExpectedSonarrUrl(term));
  });
}

test('nzbplanet engines match only movie and series pages', async ({ page, context }) => {
  await page.goto(origin + movies[0].path);
  await waitForServarrIcon(page);

  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  const urls = [
    origin + movies[0].path, 'https://www.nzbplanet.net/movies?imdb=32558705', `${origin}/series/42481`,
    `${origin}/movies`, `${origin}/movies?imdb=`, `${origin}/movies?imdb=0`, `${origin}/movies?imdb=abc`, `${origin}/movies?genre=Action`,
    `${origin}/moviescinema?imdb=32558705`, `${origin}/series`, `${origin}/series/abc`, `${origin}/myshows/add/42481?from=%2Fseries%2F42481`, `${origin}/details/abc/Some.Movie.2026`,
    'https://notnzbplanet.net/movies?imdb=32558705', 'https://example.com/?u=https://nzbplanet.net/movies?imdb=32558705',
  ];
  const matched = await worker.evaluate(async urls => {
    const api = (globalThis as any).chrome;
    const [tab] = await api.tabs.query({ url: '*://*.nzbplanet.net/*' });
    const [injection] = await api.scripting.executeScript({
      target: { tabId: tab.id },
      args: [urls],
      func: (urls: string[]) => {
        const engines = (window as any).__servarrEngines.list.filter((e: any) => e.id === 'nzbplanet');
        return urls.filter(url => engines.some((e: any) => e.match(document, url)));
      },
    });
    return injection.result;
  }, urls);

  expect(matched).toEqual(urls.slice(0, 3));
});
