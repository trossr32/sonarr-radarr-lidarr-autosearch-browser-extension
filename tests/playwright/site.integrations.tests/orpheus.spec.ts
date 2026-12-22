import type { BrowserContext } from '@playwright/test';
import { iconDataLocator } from '../constants';
import { test as base, expect } from '../fixtures';
import { getExpectedLidarrUrl, waitForServarrIcon } from '../helpers';

declare const chrome: any;
declare const runEngines: () => Promise<void>;

const origin = 'https://orpheus.network';
const artistUrl = `${origin}/artist.php?id=3`;
const albumUrl = `${origin}/torrents.php?id=5`;

const artistLink = (name: string, id = 3): string => `<a href="artist.php?id=${id}" dir="ltr">${name}</a>`;
const albumLink = (title: string): string => `<a href="torrents.php?id=5" title="View torrent group" dir="ltr">${title}</a>`;
const album = `${artistLink('Boards of Canada')} – ${albumLink('Geogaddi')} [2002 Album]`;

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

// Runs the engines once more inside the open page and waits for them to finish. A missing icon then means the
// engines ran and declined the page, not that the extension never reached it. Poll it: it fails until the
// content script has loaded.
async function rerunEngines(context: BrowserContext, urls: string[]) {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  return worker.evaluate(async urls => {
    const [tab] = await chrome.tabs.query({ url: '*://*.orpheus.network/*' });
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [urls],
      func: async (urls: string[]) => {
        await runEngines();
        const engines = (window as any).__servarrEngines.list.filter((e: any) => e.id === 'orpheus');
        return {
          engines: engines.length,
          icons: document.querySelectorAll('a[data-servarr-icon]').length,
          matched: urls.filter(url => engines.some((e: any) => e.match(document, url))),
        };
      },
    });
    return injection.result;
  }, urls);
}

const searches = [
  { name: 'artist', url: artistUrl, heading: 'Boards of Canada', term: 'Boards of Canada' },
  { name: 'artist revision', url: `${artistUrl}&revisionid=12`, heading: 'Boards of Canada (Revision #12)', term: 'Boards of Canada' },
  { name: 'artist showcase', url: artistUrl, heading: 'Boards of Canada [Showcase]', term: 'Boards of Canada' },
  { name: 'artist revision and showcase', url: artistUrl, heading: 'Boards of Canada (Revision #12) [Showcase]', term: 'Boards of Canada' },
  { name: 'artist with brackets in the name', url: artistUrl, heading: 'Bush (UK) [Live]', term: 'Bush (UK) [Live]' },
  { name: 'album', url: albumUrl, heading: album, term: 'Boards of Canada Geogaddi' },
  { name: 'album with several artists', url: albumUrl, heading: `${artistLink('Brian Eno')} &amp; ${artistLink('David Byrne', 4)} – ${albumLink('My Life')} [1981 Album]`, term: 'Brian Eno My Life' },
  { name: 'album by unlinked various artists', url: albumUrl, heading: `<span class="tooltip" title="A, B, C">Various Artists</span> – ${albumLink('Café del Mar')} [1994 Compilation]`, term: 'Café del Mar' },
  { name: 'album with no artist', url: albumUrl, heading: albumLink('Some Application 2.0'), term: 'Some Application 2.0' },
  { name: 'album revision', url: `${albumUrl}&revisionid=7`, heading: `${album} <strong class="important_text">(rev:7)</strong>`, term: 'Boards of Canada Geogaddi' },
  { name: 'album with a torrent selected', url: `${albumUrl}&torrentid=9#torrent9`, heading: album, term: 'Boards of Canada Geogaddi' },
];

for (const { name, url, heading, term } of searches) {
  test(`orpheus ${name} has lidarr icon`, async ({ page, serve }) => {
    serve(heading);
    await page.goto(url, { waitUntil: 'commit' });

    await waitForServarrIcon(page);

    await expect(page.locator(iconDataLocator)).toHaveCount(1);
    await expect(page.locator(iconDataLocator)).toHaveAttribute('href', getExpectedLidarrUrl(encodeURIComponent(term)));
  });
}

test('other orpheus pages have no icon', async ({ context, page, serve }) => {
  const excluded = [
    '/torrents.php', '/torrents.php?searchstr=geogaddi', '/torrents.php?id=', '/torrents.php?id=abc', '/torrents.php?id=5abc',
    '/torrents.php?action=editgroup&groupid=5', '/torrents.php?action=edit&id=5', '/torrents.php?id=5&action=history',
    '/artist.php', '/artist.php?id=abc', '/artist.php?action=edit&artistid=3', '/artist.php?id=3&action=history',
    '/log.php?search=Torrent+5', '/requests.php?id=5', '/forums/torrents.php?id=5',
  ];

  // The same heading earns an icon on both page types, so the URL is the only reason it can be missing below.
  serve(album);
  for (const url of [albumUrl, artistUrl]) {
    await page.goto(url);
    await waitForServarrIcon(page);
  }

  for (const path of excluded) {
    await page.goto(origin + path);
    await expect.poll(() => rerunEngines(context, [origin + path]).catch(String), path).toEqual({ engines: 2, icons: 0, matched: [] });
  }
});

test('orpheus engines match only orpheus hosts', async ({ context, page, serve }) => {
  const own = [artistUrl, albumUrl, 'https://www.orpheus.network/torrents.php?id=5'];
  const others = [
    'https://notorpheus.network/artist.php?id=3', 'https://orpheus.network.example.com/torrents.php?id=5',
    'https://example.com/?u=https://orpheus.network/artist.php?id=3',
  ];

  serve(album);
  await page.goto(albumUrl);
  await waitForServarrIcon(page);

  await expect.poll(() => rerunEngines(context, [...own, ...others]).catch(String)).toEqual({ engines: 2, icons: 1, matched: own });
});
