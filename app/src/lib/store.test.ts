import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStore } from './store.ts';

const memory = (start: Record<string, string> = {}) => ({ data: { ...start }, getItem(k: string) { return this.data[k] ?? null; }, setItem(k: string, v: string) { this.data[k] = v; } });

test('saves survive a reload', () => {
  const disk = memory();
  createStore(disk).toggle('saved', 'serial');
  assert.deepEqual(createStore(disk).get().saved, ['serial']);
});
test('toggling twice removes', () => {
  const s = createStore(memory());
  s.toggle('saved', 'a'); s.toggle('saved', 'a');
  assert.deepEqual(s.get().saved, []);
});
test('starting over clears answers but keeps saved shows', () => {
  const s = createStore(memory());
  s.toggle('picks', 'a'); s.toggle('topics', 't'); s.toggle('saved', 'b'); s.finish(); s.restart();
  assert.deepEqual(s.get(), { picks: [], topics: [], saved: ['b'], done: false });
});
test('damaged or foreign storage reads as a first visit', () => {
  for (const bad of ['{', 'null', '[]', '{"saved":"x","picks":[1],"done":"yes"}'])
    assert.deepEqual(createStore(memory({ 'iwup:1': bad })).get(), { picks: [], topics: [], saved: [], done: false });
});
test('works when storage is blocked', () => {
  const s = createStore({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
  s.toggle('saved', 'a');
  assert.deepEqual(s.get().saved, ['a']);
});
test('tells listeners, and stops after they leave', () => {
  const s = createStore(memory()); let n = 0;
  const leave = s.subscribe(() => n++);
  s.toggle('saved', 'a'); leave(); s.toggle('saved', 'b');
  assert.equal(n, 1);
});
