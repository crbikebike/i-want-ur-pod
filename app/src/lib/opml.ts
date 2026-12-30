// Reads a podcast app's export (OPML) on the device. Feed addresses can be private, so
// callers keep only the matched slugs and never store or send what readOpml returns.
export type Subscription = { title: string; feed: string };

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s: string) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
  const code = hex ? parseInt(hex, 16) : dec ? Number(dec) : 0;
  if (code) return code <= 0x10ffff ? String.fromCodePoint(code) : all;
  return ENTITY[name] ?? all;
});

export function readOpml(xml: string): Subscription[] {
  const out: Subscription[] = [];
  for (const [, body] of xml.matchAll(/<outline\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const attr: Record<string, string> = {};
    for (const [, name, a, b] of body.matchAll(/([\w:]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attr[name.toLowerCase()] = decode(a ?? b);
    if (attr.xmlurl) out.push({ title: attr.text || attr.title || '', feed: attr.xmlurl });
  }
  return out;
}

const feedKey = (u: string) => u.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
const titleKey = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function matchFeeds(rows: Subscription[], shows: Record<string, { title: string; feed: string | null }>): string[] {
  const byFeed = new Map<string, string>(), byTitle = new Map<string, string>();
  for (const [slug, s] of Object.entries(shows)) {
    if (s.feed) byFeed.set(feedKey(s.feed), slug);
    if (titleKey(s.title)) byTitle.set(titleKey(s.title), slug);
  }
  const hits = rows.map(r => byFeed.get(feedKey(r.feed)) ?? byTitle.get(titleKey(r.title)));
  return [...new Set(hits.filter((s): s is string => !!s))];
}
