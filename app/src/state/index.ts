import { useSyncExternalStore } from 'react';
import data from '../../data/catalog.json';
import type { Catalog } from '../lib/catalog';
import { createStore, EMPTY } from '../lib/store';

export const catalog = data as unknown as Catalog;
export const known = (slug: string) => catalog.shows[slug] ?? catalog.known[slug];
export const theme = (slug: string) => catalog.themes.find(t => t.slug === slug);

export const store = createStore({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) });
/** The pre-built HTML renders as a first visit; the visitor's own answers arrive right after. */
export const useAnswers = () => useSyncExternalStore(store.subscribe, store.get, () => EMPTY);
