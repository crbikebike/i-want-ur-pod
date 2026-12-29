// Joins the lists the export prepared for what someone picked. No ranking happens here.
import type { Catalog } from './catalog.ts';

export type Answers = { picks: string[]; topics: string[] };
export type Shelf = { title: string; why: string; shows: string[] };

const PICKS = 8, FROM_PICK = 6, FROM_TOPIC = 8;

export function shelves(c: Catalog, { picks, topics }: Answers): Shelf[] {
  const used = new Set(picks), out: Shelf[] = [];
  const take = (slugs: string[], n: number) => {
    const fresh = slugs.filter(s => c.shows[s] && !used.has(s)).slice(0, n);
    fresh.forEach(s => used.add(s));
    return fresh;
  };
  for (const slug of picks.slice(0, PICKS)) {
    const known = c.known[slug], show = c.shows[slug];
    if (!known && !show) continue;
    const got = take(known ? known.matches : show.similar.map(s => s.slug), FROM_PICK);
    if (!got.length) continue;
    out.push({
      title: `Because you picked ${(known ?? show).title}`,
      why: known ? known.why : show.similar.find(s => s.slug === got[0])!.reason,
      shows: got,
    });
  }
  for (const slug of topics) {
    const theme = c.themes.find(t => t.slug === slug), got = theme ? take(theme.deck, FROM_TOPIC) : [];
    if (theme && got.length) out.push({ title: theme.name, why: theme.hook, shows: got });
  }
  if (!out.length) out.push({ title: 'Good places to start', why: 'Stories that are hard to stop once you begin.', shows: take(c.starters, c.starters.length) });
  return out;
}

/** Covers for the wizard's live stack: one from each shelf in turn, then starters. */
export function stack(c: Catalog, a: Answers, n: number): string[] {
  const rows = shelves(c, a), out: string[] = [];
  for (let i = 0; i < Math.max(...rows.map(r => r.shows.length)); i++) for (const r of rows) if (r.shows[i]) out.push(r.shows[i]);
  for (const s of [...c.starters, ...c.themes.map(t => t.deck[0])]) if (!out.includes(s) && !a.picks.includes(s)) out.push(s);
  return out.slice(0, n);
}
