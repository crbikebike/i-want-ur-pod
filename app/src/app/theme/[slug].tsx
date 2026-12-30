// One theme's shows as a deck: right saves, left skips. A skip is forgotten on the next visit.
import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Theme } from '../../lib/catalog';
import { page } from '../../lib/meta';
import { catalog, store, theme, useAnswers } from '../../state';
import NotFound from '../+not-found';
import { Btn, Cover, H, Icon, Round, T, Tap, TextBtn, useKeys } from '../../ui/kit';
import { ShowSheet } from '../../ui/Sheet';
import { RestingCard, SwipeCard, type SwipeHandle } from '../../ui/SwipeCard';
import { C, GO, useWide, web } from '../../ui/theme';

export const generateStaticParams = () => catalog.themes.map(t => ({ slug: t.slug }));
export const generateMetadata = (_: unknown, params: Record<string, string | string[]>): Metadata => {
  const t = theme(String(params.slug));
  return t ? page(`theme/${t.slug}`, `${t.name}: ${t.deck.length} podcasts | i want ur pod`, t.hook) : {};
};

export default function ThemePage() {
  const t = theme(useLocalSearchParams<{ slug: string }>().slug);
  return t ? <Deck key={t.slug} t={t} /> : <NotFound />;
}

function Deck({ t }: { t: Theme }) {
  const wide = useWide(), a = useAnswers(), card = useRef<SwipeHandle>(null);
  const [skipped, setSkipped] = useState<string[]>([]), [mine, setMine] = useState<string[]>([]), [open, setOpen] = useState(false);
  // No index: the deck is whatever hasn't been saved, picked or skipped.
  const left = t.deck.filter(s => !a.saved.includes(s) && !a.picks.includes(s) && !skipped.includes(s));
  const judged = skipped.length + mine.length, top = left[0];
  const swiped = (save: boolean) => {
    if (save) { store.toggle('saved', top); setMine(m => [...m, top]); } else setSkipped(k => [...k, top]);
  };
  useKeys((key, e) => {
    if (key === 'ArrowRight') card.current?.fly(true);
    else if (key === 'ArrowLeft') card.current?.fly(false);
    else if (key === 'ArrowUp' && top) { e.preventDefault(); setOpen(true); }
    else if (key === 'Escape') router.push('/explore');
  }, !open);
  const next = catalog.themes[(catalog.themes.indexOf(t) + 1) % catalog.themes.length];

  return (
    <View role="main" style={s.full}>
      <View style={[s.bar, wide && { paddingHorizontal: 32, paddingTop: 20 }]}>
        <Round icon="back" label="Back to themes" href="/explore" />
        {wide ? <View /> : <H size={17} style={{ flex: 1, textAlign: 'center' }}>{t.name}</H>}
        <T size={15} w="800" color={C.dim} style={{ minWidth: 44, textAlign: 'right' }}>{top ? `${judged + 1} of ${judged + left.length}` : ''}</T>
      </View>
      <View style={s.table}>
        {wide && <View style={[s.side, { alignItems: 'flex-end' }]}><View style={{ maxWidth: 330 }}>
          <H size={35}>{t.name}</H><T size={17.500} color={C.dim} style={{ marginTop: 14 }}>{t.hook}</T>
          <View style={{ marginTop: 26, gap: 10 }}>{[['←', 'Skip'], ['→', 'Save'], ['↑', 'Read more']].map(([key, does]) => <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={s.key}><T w="800">{key}</T></View><T>{does}</T></View>)}</View>
        </View></View>}
        <View style={[s.stage, wide && { flexGrow: 0, flexBasis: 440 }]}>
          {top ? <>
            <View style={s.well}><View style={[s.deck, wide && web({ width: 'min(380px, 50dvh)' })]}>
              {left.slice(1, 3).map((slug, i) => <RestingCard key={slug} slug={slug} depth={i + 1} />).reverse()}
              <SwipeCard key={top} ref={card} slug={top} onSwipe={swiped} onTap={() => setOpen(true)} />
            </View></View>
            <View style={s.acts}>
              <Tap aria-label="Skip" onPress={() => card.current?.fly(false)} style={s.no}><Icon name="x" size={28} color={C.danger} weight={2.600} /></Tap>
              <Tap aria-label="Save" onPress={() => card.current?.fly(true)} style={[s.yes, GO]}><Icon name="plus" size={34} color={C.onAccent} weight={2.600} /></Tap>
            </View>
          </> : <View style={s.end}>
            <H level={2} size={26} style={{ textAlign: 'center' }}>That’s all of them</H>
            <T color={C.dim} style={{ textAlign: 'center' }}>{mine.length ? `You saved ${mine.length} ${mine.length === 1 ? 'show' : 'shows'} from this theme.` : 'Nothing new to save here. Try another theme.'}</T>
            <Btn label={`Next: ${next.name}`} href={`/theme/${next.slug}`} />
            <TextBtn label="Back to themes" href="/explore" style={{ alignSelf: 'center' }} />
          </View>}
        </View>
        {wide && <View style={s.side}><View style={{ maxWidth: 320 }}>
          {mine.length ? <><T size={17.500} w="700" role="heading" aria-level={2} style={{ marginBottom: 12 }}>Saved from this theme</T>
            {mine.slice(-6).reverse().map(m => <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 }}><Cover slug={m} radius={11} letter={20} px={120} style={{ width: 52, height: 52 }} /><T w="700" style={{ flex: 1 }}>{catalog.shows[m].title}</T></View>)}</>
            : <T color={C.dim}>Shows you save will stack up here.</T>}
        </View></View>}
      </View>
      <ShowSheet slug={open && top ? top : null} onClose={() => setOpen(false)} onSave={() => card.current?.fly(true)} />
    </View>
  );
}

const s = StyleSheet.create({
  full: web({ position: 'fixed', inset: 0, overflow: 'hidden', backgroundColor: C.bg, backgroundImage: 'radial-gradient(60% 380px at 92% 0, var(--glow-1), transparent)' }),
  bar: web({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingTop: 'max(14px, env(safe-area-inset-top))', paddingBottom: 8 }),
  table: { flex: 1, minHeight: 0, flexDirection: 'row', gap: 30 },
  side: { flex: 1, justifyContent: 'center' },
  key: web({ minWidth: 38, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, boxShadow: `inset 0 0 0 1px ${C.line}, 0 2px 0 ${C.line}` }),
  stage: { flex: 1, minHeight: 0 },
  well: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' },
  deck: web({ width: 'min(330px, 82vw, 58dvh)', aspectRatio: '310 / 466' }),
  acts: web({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 26, paddingTop: 10, paddingBottom: 'max(22px, env(safe-area-inset-bottom))' }),
  no: web({ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, boxShadow: `inset 0 0 0 2px ${C.danger}` }),
  yes: web({ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', boxShadow: '0 12px 26px -8px #FF6A4D' }),
  end: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 30 },
});
