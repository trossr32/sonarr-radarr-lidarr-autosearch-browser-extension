import { iconDataLocator } from '../constants';
import { test as base, expect } from '../fixtures';
import { getExpectedRadarrUrl, getExpectedSonarrUrl, waitForServarrIcon } from '../helpers';

const imdbUrl = (imdbId: string): string => `https://www.imdb.com/title/${imdbId}/`;
const servarrQueryId = (imdbId: string): string => `imdb:${imdbId}`;

// The parts of an IMDb title page the engine reads: the canonical link (the IMDb id), og:type (which Servarr app the
// title belongs to) and the title heading (where the icon goes). Copied from the live markup.
const titleHtml = (imdbId: string, ogType: string, title: string): string => `<!doctype html><html><head>
<title>${title} - IMDb</title>
<link rel="canonical" href="${imdbUrl(imdbId)}">
<meta property="og:url" content="${imdbUrl(imdbId)}">
<meta property="og:type" content="${ogType}">
</head><body><main><section>
<h1 data-testid="hero__pageTitle" class="hero__pageTitle"><span class="hero__primary-text" data-testid="hero__primary-text">${title}</span></h1>
</section></main></body></html>`;

// IMDb answers automated browsers with "403 Forbidden" or a "confirm you are human" check, so the live site can't be
// loaded here: every request to it is answered with the markup above and none reaches the site. That keeps the
// engine's own logic covered, but it can't notice IMDb changing its pages, so check the live site by hand as well.
const test = base.extend<{ serve: (body: string) => void }>({
  serve: async ({ context }, use) => {
    let body = '';
    await context.route(/^https?:\/\/([^/]+\.)?imdb\.com\//, route =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body }));
    await use(value => { body = value; });
  },
});

test('imdb tv has sonarr icon', async ({ page, serve }) => {
  const imdbId = 'tt1119644';
  serve(titleHtml(imdbId, 'video.tv_show', 'Fringe'));
  await page.goto(imdbUrl(imdbId), { waitUntil: 'commit' });
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);
  
  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(`h1 ${iconDataLocator}`)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedSonarrUrl(servarrQueryId(imdbId)));
});

test('imdb movie has radarr icon', async ({ page, serve }) => {
  const imdbId = 'tt0468569';
  serve(titleHtml(imdbId, 'video.movie', 'The Dark Knight'));
  await page.goto(imdbUrl(imdbId), { waitUntil: 'commit' });
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);
  
  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(`h1 ${iconDataLocator}`)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedRadarrUrl(servarrQueryId(imdbId)));
});

test('imdb other video has radarr and sonarr icons', async ({ page, serve }) => {
  const imdbId = 'tt1080585';
  serve(titleHtml(imdbId, 'video.other', 'Dr. Horrible\'s Sing-Along Blog'));
  await page.goto(imdbUrl(imdbId), { waitUntil: 'commit' });
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(2);
  
  // for each icon put the href value in an array and check if it contains the expected values
  const icons = await page.locator(iconDataLocator).all();

  let hrefs = Array<string | null>();
  for (const icon of icons) {
    let href = await icon.getAttribute('href');
    hrefs.push(href);
  }

  expect(hrefs).toEqual(expect.arrayContaining([getExpectedSonarrUrl(servarrQueryId(imdbId)), getExpectedRadarrUrl(servarrQueryId(imdbId))]));
});

test('imdb page that is not a film or series has no icon', async ({ page, serve }) => {
  // Prove the extension runs on the stubbed page first, so a missing icon means the page type was declined.
  serve(titleHtml('tt1119644', 'video.tv_show', 'Fringe'));
  await page.goto(imdbUrl('tt1119644'));
  await waitForServarrIcon(page);

  serve(titleHtml('tt1119644', 'profile', 'Anna Torv'));
  await page.goto('https://www.imdb.com/name/nm1659348/');
  await page.waitForTimeout(3000);
  await expect(page.locator(iconDataLocator)).toHaveCount(0);
});
