import type { Page } from '@playwright/test';
import { iconDataLocator } from '../constants';
import { test as base, expect } from '../fixtures';
import { waitForServarrIcon } from '../helpers';

// Nothing here reaches the network: the custom icon and the page the icon is injected into are both served by the
// routes below, so these tests cover the options page and the extension's own handling of what it saves.

const customIconUrl = 'https://icons.example.test/sonarr-4k.png';
const brokenIconUrl = 'https://icons.example.test/missing.png';

// a 1x1 transparent PNG
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

const titleHtml = `<!doctype html><html><head><title>Fringe - IMDb</title>
<link rel="canonical" href="https://www.imdb.com/title/tt1119644/">
<meta property="og:type" content="video.tv_show">
</head><body><main><h1 data-testid="hero__pageTitle"><span>Fringe</span></h1></main></body></html>`;

const test = base.extend<{ options: Page }>({
  options: async ({ context, extensionId }, use) => {
    await context.route(/^https:\/\/icons\.example\.test\//, route => route.request().url() === customIconUrl
      ? route.fulfill({ contentType: 'image/png', body: png })
      : route.fulfill({ status: 404, body: '' }));
    await context.route(/^https?:\/\/([^/]+\.)?imdb\.com\//, route =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: titleHtml }));

    const options = await context.newPage();
    await options.goto(`chrome-extension://${extensionId}/options.html`);
    await expect(options.locator('#sonarrDomain')).toBeVisible();
    await use(options);
  },
});

const storedSettings = (options: Page): Promise<any> => options.evaluate('getSettings()');

test('custom icon url is saved, previewed and used for the injected icon', async ({ options, context }) => {
  await options.locator('#btnToggleAdvanced').click();
  await options.locator('#sonarrIconCustomUrl').fill(customIconUrl);

  await expect.poll(async () => (await storedSettings(options)).sites.find((s: any) => s.id === 'sonarr').icon.customUrl)
    .toBe(customIconUrl);
  await expect(options.locator('#sonarrIconCustomUrlInvalid')).toBeHidden();
  await expect(options.locator(`img[src="${customIconUrl}"]`)).toHaveCount(1);

  const page = await context.newPage();
  await page.goto('https://www.imdb.com/title/tt1119644/', { waitUntil: 'commit' });
  await waitForServarrIcon(page);
  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(`${iconDataLocator} image`)).toHaveAttribute('href', customIconUrl);
});

test('custom icon url that is not a web address is rejected', async ({ options }) => {
  await options.locator('#btnToggleAdvanced').click();
  await options.locator('#sonarrIconCustomUrl').fill('javascript:alert(1)');

  await expect(options.locator('#sonarrIconCustomUrlInvalid')).toBeVisible();
  await options.waitForTimeout(500);
  expect((await storedSettings(options)).sites.find((s: any) => s.id === 'sonarr').icon.customUrl).toBeUndefined();
});

test('custom icon that fails to load falls back to the built-in icon', async ({ options, context }) => {
  await options.locator('#btnToggleAdvanced').click();
  await options.locator('#sonarrIconCustomUrl').fill(brokenIconUrl);
  await expect.poll(async () => (await storedSettings(options)).sites.find((s: any) => s.id === 'sonarr').icon.customUrl)
    .toBe(brokenIconUrl);

  const page = await context.newPage();
  await page.goto('https://www.imdb.com/title/tt1119644/', { waitUntil: 'commit' });
  await waitForServarrIcon(page);
  await expect(page.locator(`${iconDataLocator} image`)).toHaveAttribute('href', /^data:image\//);
});

test('context menu shortcut key is saved as a single upper-case character', async ({ options }) => {
  await options.locator('#tab-context-menu').click();

  const key = options.locator('#context-menu-access-key');
  await expect(key).toBeVisible();
  await expect(key).toHaveValue('');

  await key.fill('x');
  await expect.poll(async () => (await storedSettings(options)).config.contextMenuAccessKey).toBe('X');

  await key.fill('&');
  await expect.poll(async () => (await storedSettings(options)).config.contextMenuAccessKey).toBe('');
});
