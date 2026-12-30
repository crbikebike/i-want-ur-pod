import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { catalog, known, store, useAnswers } from '../state';
import { Cover, Icon, T, Tap, TextBtn } from '../ui/kit';
import { C, F, useWide, web } from '../ui/theme';
import { Ask, Wizard } from '../ui/Wizard';
import { page } from '../lib/meta';

export const generateMetadata = () => page('favorites', 'Your favorite shows | i want ur pod');

const ALL = [...Object.keys(catalog.known), ...Object.keys(catalog.shows)];
const LIMIT = 20;

export default function Favorites() {
  const wide = useWide(), { picks } = useAnswers(), [q, setQ] = useState('');
  // Picks lead the grid when it is drawn, but don't jump around while someone is tapping.
  const [first, setFirst] = useState<string[]>([]);
  useEffect(() => setFirst(store.get().picks.filter(p => known(p))), []);
  const term = q.trim().toLowerCase();
  const slugs = useMemo(() => {
    if (term) return ALL.filter(s => known(s).title.toLowerCase().includes(term)).slice(0, LIMIT);
    return [...new Set([...first, ...catalog.favorites])];
  }, [term, first]);
  return (
    <Wizard step={1} back skipTo="/topics" next={{ label: 'Next', href: '/topics' }}>
      <Ask>Any favorite shows?</Ask>
      <T size={17} color={C.dim} style={{ marginTop: 12 }}>Big shows count too. We’ll find stories that fit.</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 }}>
        <T color={C.dim}>Or import from</T>
        <TextBtn label="Pocket Casts" href="/import/pocket-casts" style={{ alignSelf: 'center' }} />
        <TextBtn label="Overcast" href="/import/overcast" style={{ alignSelf: 'center' }} />
      </View>
      <View style={s.search}>
        <Icon name="find" size={20} />
        <TextInput value={q} onChangeText={t => { if (!t.trim()) setFirst(picks.filter(p => known(p))); setQ(t); }} placeholder="Search a show" placeholderTextColor={C.faint} aria-label="Search a show" autoComplete="off" autoCorrect={false} inputMode="search" style={s.input} />
      </View>
      {slugs.length === 0 && <T color={C.dim} aria-live="polite" style={{ marginTop: 20 }}>We don’t know that one yet. Pick your topics next and we’ll work from those.</T>}
      <View style={[s.grid, web({ gridTemplateColumns: `repeat(${wide ? 5 : 3}, minmax(0, 1fr))` })]}>
        {slugs.map(slug => {
          const on = picks.includes(slug);
          return (
            <Tap key={slug} onPress={() => store.toggle('picks', slug)} aria-pressed={on} aria-label={known(slug).title}>
              <View style={on && s.on}><Cover slug={slug} px={300} style={{ width: '100%', aspectRatio: 1 }}>
                {on && <View style={s.tick}><Icon name="ok" size={18} color={C.onMint} weight={3} /></View>}
              </Cover></View>
              <T size={14} w="700" numberOfLines={2} style={{ marginTop: 7, lineHeight: 17.5 }}>{known(slug).title}</T>
            </Tap>
          );
        })}
      </View>
    </Wizard>
  );
}
const s = StyleSheet.create({
  search: web({ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, marginTop: 8, paddingHorizontal: 16, borderRadius: 16, backgroundColor: C.surface, boxShadow: `inset 0 0 0 1px ${C.line}` }),
  input: { flex: 1, minWidth: 0, height: 52, fontFamily: F.body, fontSize: 17, color: C.text },
  grid: web({ display: 'grid', gap: 12, rowGap: 16, marginTop: 20, alignItems: 'start' }),
  on: web({ borderRadius: 16, boxShadow: `0 0 0 4px ${C.mint}`, transform: 'scale(.95)' }),
  tick: { position: 'absolute', right: 7, bottom: 7, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: C.mint },
});
