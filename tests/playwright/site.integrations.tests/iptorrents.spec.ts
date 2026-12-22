import { iconDataLocator } from '../constants';
import { test as base, expect } from '../fixtures';
import { getExpectedRadarrUrl, getExpectedSonarrUrl, waitForServarrIcon } from '../helpers';

const origin = 'https://iptorrents.com';
const torrentUrl = `${origin}/torrent.php?id=123`;

const listHtml = `<b class="MovieTitle"><a href="/t?72;q=tt0468569#torrents">The Dark Knight</a> (2008)</b>`;

const torrentHtml = (category: string, title: string, imdb: string): string => `<table id="body"><tr><td><div class="dBox">
<h2>Some.Release.1080p.WEB-DL-GROUP</h2>
<div class="info"><div><div class="tags"><span class="tz-g"><a class="tz-cat">${category}</a></span></div></div></div>
<div id="media"><div><div class="main"><div class="tt">${title}<style>.rbox{color:red}</style><div class="imdb-voters rbox">
${imdb ? `<a class="rsrc rsrc-imdb" href="https://www.imdb.com/title/${imdb}/">IMDb</a>` : ''} 7.2 / 10</div></div></div></div></div>
</div></td></tr></table>`;

// IPTorrents needs a login, so every request to it is answered here and none reaches the site.
const test = base.extend<{ serve: (body: string) => void }>({
  serve: async ({ context }, use) => {
    let body = '';
    await context.route(/^https?:\/\/([^/]+\.)?iptorrents\.com\//, route =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html><body>${body}</body></html>` }));
    await use(value => { body = value; });
  },
});

const searches = [
  { name: 'movie list', url: `${origin}/movies`, body: listHtml, href: getExpectedRadarrUrl('imdb:tt0468569') },
  { name: 'tv list', url: `${origin}/tv`, body: listHtml, href: getExpectedSonarrUrl('The%20Dark%20Knight') },
  { name: 'movie torrent', url: torrentUrl, body: torrentHtml('Movie/HD/Bluray', 'Ebenezer (2026)', 'tt38773219'), href: getExpectedRadarrUrl('imdb:tt38773219') },
  { name: 'movie torrent opened from a list', url: `${origin}/t/123`, body: torrentHtml('Movie/HD/Bluray', 'Ebenezer (2026)', 'tt38773219'), href: getExpectedRadarrUrl('imdb:tt38773219') },
  { name: 'movie torrent without an IMDb link', url: torrentUrl, body: torrentHtml('Movie/4K', 'Ebenezer (2026)', ''), href: getExpectedRadarrUrl('Ebenezer') },
  { name: 'tv torrent', url: torrentUrl, body: torrentHtml('TV/BD', 'Alkhallat+: The Series (2026)', 'tt39383599'), href: getExpectedSonarrUrl('Alkhallat%2B:%20The%20Series') },
  { name: 'anime torrent', url: torrentUrl, body: torrentHtml('Anime', 'Some Show (2020)', ''), href: getExpectedSonarrUrl('Some%20Show') },
];

for (const { name, url, body, href } of searches) {
  test(`iptorrents ${name} has the right icon`, async ({ page, serve }) => {
    serve(body);
    await page.goto(url, { waitUntil: 'commit' });

    await waitForServarrIcon(page);

    await expect(page.locator(iconDataLocator)).toHaveCount(1);
    await expect(page.locator(iconDataLocator)).toHaveAttribute('href', href);
  });
}

test('iptorrents music torrent has no icon', async ({ page, serve }) => {
  // Prove the extension runs on this page first, so a missing icon means the category was declined.
  serve(torrentHtml('Movie/4K', 'Ebenezer (2026)', ''));
  await page.goto(torrentUrl);
  await waitForServarrIcon(page);

  serve(torrentHtml('Music/Flac', 'Some Album (2020)', ''));
  await page.goto(torrentUrl);
  await page.waitForTimeout(3000);
  await expect(page.locator(iconDataLocator)).toHaveCount(0);
});
