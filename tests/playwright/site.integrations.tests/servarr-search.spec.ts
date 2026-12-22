import path from 'path';
import type { Page } from '@playwright/test';
import { test as base, expect } from '../fixtures';

// Covers the Servarr side of the extension: what happens when a search URL is opened on a configured instance.
// The extension only runs on an instance once the user has granted it that host, which can't be done from a test,
// so the content scripts are loaded into a stand-in page directly (core.js carries a browser API shim for this).
const dist = path.resolve(__dirname, '../../../dist/chromium/content/js');
const origin = 'http://my.sonarr-url.domain:8989';

// A page with both generations of search input: Sonarr v3+ and the legacy (v2) UI.
const pageHtml = `<!doctype html><html><body>
<input type="text" name="seriesLookup">
<div class="add-series-search"><input type="text" class="x-series-search"></div>
</body></html>`;

const test = base.extend<{ servarr: void }>({
  servarr: [async ({ context }, use) => {
    await context.route(/^http:\/\/my\.sonarr-url\.domain:8989\//, route =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: pageHtml }));
    await use();
  }, { auto: true }],
});

/**
 * Load the content scripts into the page the way the extension does, optionally overriding the Sonarr site settings
 * before the content script reads them.
 */
async function runContentScripts(page: Page, sonarr: Record<string, string> = {}): Promise<void> {
  for (const file of ['jquery.min.js', 'icons.js', 'core.js']) {
    await page.addScriptTag({ path: path.join(dist, file) });
  }

  await page.evaluate(async (overrides) => {
    const w = window as any;
    const settings = await w.getSettings();

    Object.assign(settings.sites.find((s: any) => s.id === 'sonarr'), overrides);

    await w.setSettings(settings);
  }, sonarr);

  // registers the (empty) engine list the content script expects, then the content script itself
  await page.addScriptTag({ content: 'window.__servarrEngines = { list: [], helpers: {} };' });
  await page.addScriptTag({ path: path.join(dist, 'content_script.js') }).catch(() => { /* the page may already be navigating away */ });
}

test('path-style search url is forwarded to the query-style url', async ({ page }) => {
  await page.goto(`${origin}/add/new/The%20Dark%20Knight`);
  await runContentScripts(page);

  await page.waitForURL(`${origin}/add/new?term=The%20Dark%20Knight`);

  // the forwarded page is left for the Servarr UI to handle
  await runContentScripts(page);
  await page.waitForTimeout(1500);

  expect(page.url()).toBe(`${origin}/add/new?term=The%20Dark%20Knight`);
  await expect(page.locator('input[name="seriesLookup"]')).toHaveValue('');
});

test('path-style search url under a url base is forwarded', async ({ page }) => {
  await page.goto(`${origin}/sonarr/add/new/fringe`);
  await runContentScripts(page, { domain: `${origin}/sonarr` });

  await page.waitForURL(`${origin}/sonarr/add/new?term=fringe`);
});

test('other pages on the instance are left alone', async ({ page }) => {
  for (const url of [`${origin}/add/new`, `${origin}/add/import`, `${origin}/series/fringe`, `${origin}/`]) {
    await page.goto(url);
    await runContentScripts(page);
    await page.waitForTimeout(1000);

    expect(page.url()).toBe(url);
    await expect(page.locator('input[name="seriesLookup"]')).toHaveValue('');
  }
});

test('legacy path-style search path types the term into the search input', async ({ page }) => {
  await page.goto(`${origin}/addseries/The%20Dark%20Knight`);
  await runContentScripts(page, { searchPath: '/addseries/', searchInputSelector: '.add-series-search .x-series-search' });

  await expect(page.locator('.add-series-search .x-series-search')).toHaveValue('The Dark Knight');
  expect(page.url()).toBe(`${origin}/addseries/The%20Dark%20Knight`);
});
