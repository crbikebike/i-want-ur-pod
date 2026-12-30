// The first screen: two ways in, the same size. start() in design/kit/screens/web-discover.html.
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { page } from '../lib/meta';
import { stack } from '../lib/recommend';
import { EMPTY } from '../lib/store';
import { catalog, store } from '../state';
import { Cover, Go, H, T } from '../ui/kit';
import { C, THEME_WASH, useWide, web } from '../ui/theme';
import { Ask, Wizard } from '../ui/Wizard';

export const generateMetadata = () => page('', 'i want ur pod: podcasts that tell a story');

const covers = stack(catalog, EMPTY, 23), TILT = ['-6deg', '4deg', '-3deg', '6deg', '-4deg'];

export default function Start() {
  const wide = useWide();
  useEffect(() => { if (store.get().done) router.replace('/for-you'); }, []);
  return (
    <Wizard>
      <Ask>{'Podcasts that\ntell a story'}</Ask>
      <T size={17} color={C.dim} style={{ marginTop: 12 }}>How do you want to find yours?</T>
      <View style={[s.ways, wide && web({ height: 'calc(100dvh - 296px)' })]}>
        <Way href="/favorites" title="Take the quiz" line="Answer 2 questions to find shows you’ll love" wash="linear-gradient(155deg, #E2502F, #A82A0B 80%)">
          {/* Desktop already has the first 18 on its wall. */}
          <View style={s.fan}>{covers.slice(...(wide ? [18, 23] : [0, 5])).map((slug, i) => <Cover key={slug} slug={slug} radius={18} letter={34} px={300} style={[s.card, { transform: [{ rotate: TILT[i] }] }]} />)}</View>
        </Way>
        <Way href="/explore" title="Explore by topic" line={`Browse ${catalog.themes.length} kinds of story`} wash="linear-gradient(155deg, #5B49DB, #33267F 80%)">
          <View style={s.emojis}>{[...catalog.themes, ...catalog.themes].map((t, i) => <View key={i} style={[s.em, THEME_WASH[t.g]]}><T size={28}>{t.emoji}</T></View>)}</View>
        </Way>
      </View>
    </Wizard>
  );
}

function Way({ href, title, line, wash, children }: { href: '/favorites' | '/explore'; title: string; line: string; wash: string; children: ReactNode }) {
  return (
    <Go href={href} aria-label={`${title}. ${line}`} style={[s.way, web({ backgroundImage: wash })]}>
      <View aria-hidden style={s.art}>{children}</View>
      <H level={2} size={26} color="#fff">{title}</H>
      <T size={17} w="600" color="#fff" style={[{ marginTop: 5 }, web({ textWrap: 'balance' })]}>{line}</T>
    </Go>
  );
}

const s = StyleSheet.create({
  ways: web({ gap: 14, marginTop: 24, height: 'calc(100dvh - 236px)', minHeight: 404, maxHeight: 580 }),
  way: web({ flex: 1, overflow: 'hidden', borderRadius: 26, paddingHorizontal: 22, paddingBottom: 20, boxShadow: '0 18px 36px -22px rgba(0,0,0,.7)' }),
  art: web({ flex: 1, minHeight: 0, overflow: 'hidden', marginHorizontal: -22, marginBottom: 14 }),
  fan: web({ position: 'absolute', top: 20, bottom: 8, left: 22, flexDirection: 'row', alignItems: 'center' }),
  card: web({ height: '100%', maxHeight: 142, aspectRatio: 1, marginRight: -16, boxShadow: '0 10px 20px -8px rgba(60,10,0,.7)' }),
  emojis: web({ position: 'absolute', top: 0, left: -14, right: -30, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 58px)', gap: 10, paddingTop: 16, transform: 'rotate(-4deg)' }),
  em: web({ height: 58, borderRadius: 17, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.28)' }),
});
