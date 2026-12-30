import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchFeeds, readOpml } from './opml.ts';

const wrap = (rows: string) => `<?xml version="1.0"?><opml version="1.0"><head><title>Subs</title></head><body>${rows}</body></opml>`;

test('reads title and feed address from nested outlines', () => {
  const xml = wrap(`<outline text="feeds"><outline type="rss" text="Serial" xmlUrl="https://a.example/serial"/></outline>`);
  assert.deepEqual(readOpml(xml), [{ title: 'Serial', feed: 'https://a.example/serial' }]);
});
test('decodes escaped characters, either quote style and any attribute order', () => {
  const xml = wrap(`<outline xmlUrl='https://a.example/f?x=1&amp;y=2' title='Murder, Mystery &amp; Makeup'/>`);
  assert.deepEqual(readOpml(xml), [{ title: 'Murder, Mystery & Makeup', feed: 'https://a.example/f?x=1&y=2' }]);
});
test('a file that is not a podcast list reads as empty', () => {
  assert.deepEqual(readOpml('hello'), []);
  assert.deepEqual(readOpml(wrap('<outline text="folder"/>')), []);
});

const shows = { serial: { title: 'Serial', feed: 'https://feeds.example/serial/' }, crime: { title: 'Crime Junkie', feed: null } };
test('matches by feed address, ignoring scheme, www, trailing slash and query', () => {
  assert.deepEqual(matchFeeds([{ title: 'x', feed: 'http://www.feeds.example/serial?token=1' }], shows), ['serial']);
});
test('falls back to the title when the address is private or different', () => {
  assert.deepEqual(matchFeeds([{ title: 'CRIME  junkie', feed: 'https://private.example/abc' }], shows), ['crime']);
});
test('lists each show once and leaves out unknown ones', () => {
  const rows = [{ title: 'Serial', feed: 'https://z.example' }, { title: 'Serial', feed: 'https://y.example' }, { title: 'Nobody', feed: 'https://n.example' }];
  assert.deepEqual(matchFeeds(rows, shows), ['serial']);
});
test('a blank title never matches', () => {
  assert.deepEqual(matchFeeds([{ title: '', feed: 'https://n.example' }], { odd: { title: '!!!', feed: null } }), []);
});
