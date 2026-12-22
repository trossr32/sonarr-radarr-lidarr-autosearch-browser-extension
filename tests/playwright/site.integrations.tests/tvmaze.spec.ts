import { iconDataLocator } from '../constants';
import { test, expect } from '../fixtures';
import { getExpectedSonarrUrl, waitForServarrIcon } from '../helpers';

test('tvmaze show has sonarr icon', async ({ page }) => {
  await page.goto('https://www.tvmaze.com/shows/158/fringe', { waitUntil: 'commit' });
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedSonarrUrl('Fringe'), { ignoreCase: true });
});

test('tvmaze countdown has sonarr icons', async ({ page }) => {
  await page.goto('https://www.tvmaze.com/countdown', { waitUntil: 'commit' });
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).not.toHaveCount(0);
});

test('tvmaze shows directory has sonarr icons', async ({ page }) => {
  await page.goto('https://www.tvmaze.com/shows', { waitUntil: 'commit' });

  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).not.toHaveCount(0);
});

test('tvmaze show with dots in title keeps them in the sonarr search term', async ({ page }) => {
  // S.W.A.T. Exiles: https://www.tvmaze.com/shows/92838/swat-exiles
  // Servarr answers any URL path containing a dot with a 404, so a path-style search URL has to have the dots
  // stripped ("SWAT Exiles"; covered by the unit tests). The default query-style search path carries the term in
  // the query string, where dots are fine, so the exact title is searched for.
  await page.goto('https://www.tvmaze.com/shows/92838/swat-exiles', { waitUntil: 'commit' });

  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute(
    'href',
    getExpectedSonarrUrl('S.W.A.T.%20Exiles'),
    { ignoreCase: true }
  );
});
