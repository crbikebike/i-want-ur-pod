import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import { catalog, store, useAnswers } from '../state';
import { T, Tap } from '../ui/kit';
import { C, THEME_WASH, useWide, web } from '../ui/theme';
import { Ask, Wizard } from '../ui/Wizard';

export const generateMetadata = (): Metadata => ({ title: 'What pulls you in? | i want ur pod' });

export default function Topics() {
  const wide = useWide(), { topics } = useAnswers();
  return (
    <Wizard step={3} back skipTo="/for-you" onSkip={store.finish} next={{ label: 'Show my shows', href: '/for-you', onPress: store.finish }}>
      <Ask>What pulls you in?</Ask>
      <T size={17} color={C.dim} style={{ marginTop: 12 }}>Pick a few. Watch your stack change.</T>
      <View style={[s.grid, web({ gridTemplateColumns: `repeat(${wide ? 3 : 2}, minmax(0, 1fr))` })]}>
        {catalog.themes.map(t => {
          const on = topics.includes(t.slug);
          return (
            <Tap key={t.slug} onPress={() => store.toggle('topics', t.slug)} aria-pressed={on} style={[s.topic, on ? THEME_WASH[t.g] : s.off]}>
              <T size={21} aria-hidden>{t.emoji}</T>
              <T size={14.700} w="700" color={on ? '#fff' : C.text} style={[{ flex: 1, lineHeight: 18 }, on && web({ textShadow: '0 1px 8px rgba(0,0,0,.45)' })]}>{t.name}</T>
              {on && <T w="800" color="#fff" aria-hidden>✓</T>}
            </Tap>
          );
        })}
      </View>
    </Wizard>
  );
}
const s = StyleSheet.create({
  grid: web({ display: 'grid', gap: 9, marginTop: 22 }),
  topic: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 11, borderRadius: 12 },
  off: web({ backgroundColor: C.surface, boxShadow: `inset 0 0 0 1px ${C.line}` }),
});
