// Browse, never judge: 30 themes are a menu, so this scrolls vertically and asks nothing.
// See docs/patterns-from-swift.md section 1.
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import type { Theme } from '../lib/catalog';
import { catalog, useAnswers } from '../state';
import { Brand, Cover, Go, H, Icon, Round, T, Tap, useKeys } from '../ui/kit';
import { Sheet } from '../ui/Sheet';
import { C, THEME_WASH, useWide, web } from '../ui/theme';
import { page } from '../lib/meta';

export const generateMetadata = () => page('explore', 'Explore by topic | i want ur pod', 'Con artists, cold cases, cults and cover-ups: story podcasts sorted into 30 kinds of story.');

const themes = catalog.themes;
let last = 0; // coming back from a deck lands on the theme it was opened from

export default function Explore() {
  const home = useAnswers().done ? '/for-you' : '/'; // the first screen, until the quiz is done
  const wide = useWide(), feed = useRef<ScrollViewInstance>(null), row = useRef<ComponentRef<typeof View>>(null), height = useRef(0);
  const [at, setAt] = useState(last), [jump, setJump] = useState(false), [moved, setMoved] = useState(false);
  const to = (i: number, animated = true) => feed.current?.scrollTo({ y: Math.max(0, Math.min(themes.length - 1, i)) * height.current, animated });

  useEffect(() => { last = at; (row.current as unknown as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' }); }, [at]);
  useKeys((key, e) => {
    if (key === 'ArrowDown' || key === 'ArrowUp') { e.preventDefault(); to(at + (key === 'ArrowDown' ? 1 : -1)); }
    else if (key === 'Escape') router.push(home);
  }, !jump);

  const rows = (pick: (i: number) => void) => themes.map((t, i) => (
    <View key={t.slug} ref={i === at ? row : undefined}><Tap onPress={() => pick(i)} aria-current={i === at ? 'true' : undefined} style={[s.row, i === at && { backgroundColor: 'rgba(255,106,77,.18)' }]}>
      <View style={[s.em, THEME_WASH[t.g]]}><T aria-hidden>{t.emoji}</T></View><T w="700" style={{ flex: 1, lineHeight: 20 }}>{t.name}</T><T color={C.dim}>{t.deck.length}</T>
    </Tap></View>
  ));
  return (
    <View role="main" style={s.full}>
      {wide && <View role="navigation" aria-label="Topics" style={s.side}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 12 }}><Round icon="back" label="Back" href={home} /><Brand>Explore by topic</Brand></View>
        <ScrollView>{rows(i => to(i, false))}</ScrollView>
      </View>}
      <View style={{ flex: 1, minWidth: 0 }}>
        <ScrollView ref={feed} pagingEnabled showsVerticalScrollIndicator={false} scrollEventThrottle={16}
          onLayout={e => { height.current = e.nativeEvent.layout.height; if (at) to(at, false); }}
          onScroll={e => { if (!height.current) return; const i = Math.round(e.nativeEvent.contentOffset.y / height.current); if (i !== at) { setAt(i); setMoved(true); } }}>
          {themes.map(t => <Slide key={t.slug} t={t} wide={wide} />)}
        </ScrollView>
        {!wide && <View style={s.over}>
          <Go href={home} aria-label="Back" style={s.pill}><Icon name="back" color="#fff" /></Go>
          <Tap onPress={() => setJump(true)} aria-label={`Topic ${at + 1} of ${themes.length}. Jump to a topic`} style={s.pill}><T w="800" color="#fff">{at + 1} of {themes.length}</T><Icon name="down" size={16} color="#fff" weight={2.600} /></Tap>
        </View>}
        {!moved && at === 0 && <View aria-hidden style={[s.cue, wide ? { right: 40, bottom: 64 } : web({ top: '30%', left: 0, right: 0 })]}><Icon name="up" color="#fff" /><T size={15} w="800" color="#fff">{wide ? 'Scroll or press the arrow keys' : 'Swipe up'}</T></View>}
      </View>
      <Sheet open={jump} onClose={() => setJump(false)} label="Jump to a topic">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}><H level={2} size={21}>Jump to a topic</H><Round icon="x" label="Close" onPress={() => setJump(false)} /></View>
        {rows(i => { setJump(false); to(i, false); })}
      </Sheet>
    </View>
  );
}

function Slide({ t, wide }: { t: Theme; wide: boolean }) {
  return (
    <View style={[s.slide, THEME_WASH[t.g], wide && s.slideWide]}>
      <T aria-hidden style={[s.mark, wide && { fontSize: 420, lineHeight: 460, top: 30 }]}>{t.emoji}</T>
      <View style={[StyleSheet.absoluteFill, web({ pointerEvents: 'none', backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,.18), transparent 22%, transparent 45%, rgba(6,4,10,.6))' })]} />
      <H level={2} size={wide ? 60 : 36} color="#fff" style={{ maxWidth: wide ? 620 : 340 }}>{t.name}</H>
      <T size={wide ? 21 : 17.500} color="#fff" style={{ marginTop: 14, maxWidth: wide ? 520 : 330 }}>{t.hook}</T>
      <View aria-hidden style={{ flexDirection: 'row', gap: wide ? 14 : 8, marginTop: wide ? 34 : 22, marginBottom: wide ? 36 : 24 }}>
        {t.deck.slice(0, wide ? 5 : 4).map(slug => <Cover key={slug} slug={slug} radius={wide ? 20 : 13} letter={wide ? 34 : 20} px={300} style={wide ? web({ width: 'clamp(92px, 9.500vw, 150px)', aspectRatio: 1 }) : { width: 62, height: 62 }} />)}
      </View>
      <Go href={`/theme/${t.slug}`} style={[s.white, wide && { alignSelf: 'flex-start' }]}><T size={16.300} w="800" color="#201018" style={{ textAlign: 'center' }}>See {t.deck.length} shows</T></Go>
    </View>
  );
}

const s = StyleSheet.create({
  full: web({ position: 'fixed', inset: 0, flexDirection: 'row', backgroundColor: C.bg }),
  side: web({ width: 330, paddingTop: 20, paddingLeft: 20, paddingRight: 14, boxShadow: `1px 0 0 ${C.line}` }),
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 12 },
  em: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  slide: web({ height: '100dvh', overflow: 'hidden', justifyContent: 'flex-end', paddingTop: 90, paddingHorizontal: 22, paddingBottom: 'max(30px, env(safe-area-inset-bottom))' }),
  slideWide: web({ paddingHorizontal: 'clamp(40px, 5vw, 90px)', paddingBottom: 64 }),
  mark: web({ position: 'absolute', right: -22, top: 70, fontSize: 224, lineHeight: 240, opacity: 0.16, transform: 'rotate(-8deg)', userSelect: 'none' }),
  over: web({ position: 'absolute', top: 'max(14px, env(safe-area-inset-top))', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }),
  pill: { minHeight: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.42)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  cue: web({ position: 'absolute', alignItems: 'center', gap: 4, pointerEvents: 'none' }),
  white: web({ minHeight: 54, paddingHorizontal: 28, borderRadius: 999, backgroundColor: '#fff', justifyContent: 'center', boxShadow: '0 14px 30px -12px rgba(0,0,0,.6)' }),
});
