import { iconDataLocator } from '../constants';
import { test, expect } from '../fixtures';
import { emulateMobile, getExpectedRadarrUrl, getExpectedSonarrUrl, waitForServarrIcon } from '../helpers';

test('simkl tv has sonarr icon', async ({ page }) => {
  await page.goto('https://simkl.com/tv/12022/fringe', { waitUntil: 'networkidle' });
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedSonarrUrl('Fringe'), { ignoreCase: true });
});

test('simkl movie has radarr icon', async ({ page }) => {
  test.slow();
  await page.goto('https://simkl.com/movies/53282/the-dark-knight', { waitUntil: 'networkidle', timeout: 60000});
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedRadarrUrl('The%20Dark%20Knight'), { ignoreCase: true });
});

test('simkl calendar has sonarr icons', async ({ page }) => {
  await page.goto('https://simkl.com/tv/calendar', { waitUntil: 'networkidle' });
  
  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).not.toHaveCount(0);
});

test('simkl tv mobile layout has sonarr icon', async ({ page }) => {
  await emulateMobile(page);
  await page.goto('https://simkl.com/tv/12022/fringe', { waitUntil: 'networkidle' });

  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedSonarrUrl('Fringe'), { ignoreCase: true });

  // The mobile poster carries Simkl's `openLogin` class — icons injected inside it would
  // pop the login overlay when tapped, so they must sit outside the poster element.
  await expect(page.locator(`.simkltvdetailmobileheadinfotopleftposter ${iconDataLocator}`)).toHaveCount(0);
});

test('simkl movie mobile layout has radarr icon', async ({ page }) => {
  test.slow();
  await emulateMobile(page);
  await page.goto('https://simkl.com/movies/53282/the-dark-knight', { waitUntil: 'networkidle', timeout: 60000 });

  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedRadarrUrl('The%20Dark%20Knight'), { ignoreCase: true });
  await expect(page.locator(`.simkltvdetailmobileheadinfotopleftposter ${iconDataLocator}`)).toHaveCount(0);
});

test('simkl calendar mobile layout has sonarr icons', async ({ page }) => {
  await emulateMobile(page);
  await page.goto('https://simkl.com/tv/calendar', { waitUntil: 'networkidle' });

  // Wait for the extension to inject (reloads if the MV3 service worker missed it)
  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).not.toHaveCount(0);
});
