import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Catalog } from './catalog.ts';
import { shelves, stack } from './recommend.ts';

const show = (title: string, similar: [string, string][] = []) => ({ title, author: 'A', art: 'x', blurb: '', feed: 'f', listen: 'l', episodes: 1, arcs: [], similar: similar.map(([slug, reason]) => ({ slug, reason })) });
const catalog: Catalog = {
  shows: { a: show('A', [['b', 'Also about B things'], ['c', 'Also about C things']]), b: show('B'), c: show('C'), d: show('D'), e: show('E') },
  themes: [{ slug: 'fraud', name: 'Fraud', emoji: 'x', g: 0, hook: 'Lies.', deck: ['b', 'd', 'a'] }],
  known: { big: { title: 'Big', author: 'B', art: null, feed: null, matches: ['b', 'c', 'd'], why: 'Because.' } },
  starters: ['e', 'a'], favorites: [],
};
const pick = (picks: string[], topics: string[] = []) => shelves(catalog, { picks, topics });

test('a catalog favorite leads to its similar shows, with the reason', () => {
  assert.deepEqual(pick(['a']), [{ title: 'Because you picked A', why: 'Also about B things', shows: ['b', 'c'] }]);
});
test('a popular show leads to its approved matches', () => {
  assert.deepEqual(pick(['big']), [{ title: 'Because you picked Big', why: 'Because.', shows: ['b', 'c', 'd'] }]);
});
test('never recommends a show already picked, or the same show twice', () => {
  assert.deepEqual(pick(['a', 'b'], ['fraud']).map(s => s.shows), [['c'], ['d']]);
});
test('the reason belongs to the first show still on the shelf', () => {
  assert.equal(pick(['a', 'b'])[0].why, 'Also about C things');
});
test('skipping everything still gives the starters', () => {
  assert.deepEqual(pick([]), [{ title: 'Good places to start', why: 'Stories that are hard to stop once you begin.', shows: ['e', 'a'] }]);
});
test('picks that lead nowhere fall back to starters', () => {
  assert.equal(pick(['e'])[0].title, 'Good places to start');
  assert.deepEqual(pick(['e'])[0].shows, ['a']);
});
test('answers saved before a show left the catalog are ignored', () => {
  assert.equal(pick(['ghost'], ['ghost'])[0].title, 'Good places to start');
});
test('the stack deals from every shelf in turn, then fills with starters', () => {
  assert.deepEqual(stack(catalog, { picks: ['a'], topics: ['fraud'] }, 4), ['b', 'd', 'c', 'e']);
});
