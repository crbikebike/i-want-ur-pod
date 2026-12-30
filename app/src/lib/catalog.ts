// The shape catalog/build/export_site.py writes. Every choice in it was made there.
export type Show = {
  title: string; author: string | null; art: string | null; blurb: string; feed: string; listen: string; episodes: number;
  arcs: { name: string; episodes: number }[]; similar: { slug: string; reason: string }[];
};
export type Theme = { slug: string; name: string; emoji: string; g: number; hook: string; deck: string[] };
/** A popular show we don't carry, and the three we do that it leads to. */
export type Known = { title: string; author: string | null; art: string | null; feed: string | null; matches: string[]; why: string };
export type Catalog = { shows: Record<string, Show>; themes: Theme[]; known: Record<string, Known>; starters: string[]; favorites: string[] };
