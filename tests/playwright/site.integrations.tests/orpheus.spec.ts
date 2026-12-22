import { iconDataLocator } from '../constants';
import { test as base, expect } from '../fixtures';
import { getExpectedLidarrUrl, waitForServarrIcon } from '../helpers';

const origin = 'https://orpheus.network';
const artistUrl = `${origin}/artist.php?id=3`;

// The second heading and its links must never get an icon or reach a search term.
const pageHtml = (heading: string): string => `<!doctype html><html><body><div class="thin">
<div class="header"><h2>${heading}</h2></div>
<div class="box"><h2>Torrents</h2><a href="artist.php?id=999" dir="ltr">Other Artist</a> <a href="torrents.php?id=999" dir="ltr">Other Album</a></div>
</div></body></html>`;

// Orpheus needs a login, so every request to it is answered here and none reaches the site.
const test = base.extend<{ serve: (heading: string) => void }>({
  serve: async ({ context }, use) => {
    let heading = '';
    await context.route(/^https?:\/\/([^/]+\.)?orpheus\.network\//, route =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: pageHtml(heading) }));
    await use(value => { heading = value; });
  },
});

test('orpheus artist has lidarr icon', async ({ page, serve }) => {
  serve('Boards of Canada');
  await page.goto(artistUrl, { waitUntil: 'commit' });

  await waitForServarrIcon(page);

  await expect(page.locator(iconDataLocator)).toHaveCount(1);
  await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedLidarrUrl(encodeURIComponent('Boards of Canada')));
});
