import type { Page } from '@playwright/test';
import { iconDataLocator } from '../constants';
import { test, expect } from '../fixtures';
import { getExpectedRadarrUrl, getExpectedSonarrUrl, waitForServarrIcon } from '../helpers';

/**
 * SensCritique sometimes answers an automated browser with its "checking your browser" page rather than the title
 * page. That page has a single heading holding the host name, so the extension dutifully adds an icon to it and the
 * assertions fail for a reason that has nothing to do with the engine. Skip the live test when that happens; the
 * stubbed test at the bottom still covers the engine's own logic.
 */
async function skipIfBotCheck(page: Page): Promise<void> {
  await page.waitForLoadState('domcontentloaded');
  await page.locator('h1').first().waitFor({ state: 'attached', timeout: 15000 }).catch(() => {});

  const blocked = await page.evaluate(() => {
    const heading = (document.querySelector('h1')?.textContent || '').trim();
    return heading === location.hostname || /just a moment|attention required/i.test(document.title);
  });

  test.skip(blocked, 'SensCritique served its bot check instead of the page');
}

test('senscritique tv has sonarr icon', async ({ page }) => {
  await page.goto('https://www.senscritique.com/serie/fringe/164968', { waitUntil: 'commit' });
  await skipIfBotCheck(page);
  await waitForServarrIcon(page);
  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedSonarrUrl('Fringe'), { ignoreCase: true });
});

test('senscritique movie has radarr icon', async ({ page }) => {
  await page.goto('https://www.senscritique.com/film/the_dark_knight_le_chevalier_noir/419456', { waitUntil: 'commit' });
  await skipIfBotCheck(page);
  await waitForServarrIcon(page);
  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedRadarrUrl('The%20Dark%20Knight%20-%20Le%20Chevalier%20noir'), { ignoreCase: true });
});

test('senscritique footer app promo heading gets no icon', async ({ page, context }) => {
  // The two headings a title page carries, served locally: the product title and the footer's app promotion.
  await context.route(/^https?:\/\/([^/]+\.)?senscritique\.com\//, route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<!doctype html><html><head><title>Fringe - Série (2008) - SensCritique</title></head><body>
<main><h1 class="Text__SCTitle-sc-1aoldkr-1">Fringe</h1></main>
<footer><h1 class="HeroSection__Title-sc-1yvfxfy-3">Découvrez l'application SensCritique</h1></footer>
</body></html>`,
  }));

  await page.goto('https://www.senscritique.com/serie/fringe/164968', { waitUntil: 'commit' });
  await waitForServarrIcon(page);
  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(`main h1 ${iconDataLocator}`)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedSonarrUrl('Fringe'));
});
