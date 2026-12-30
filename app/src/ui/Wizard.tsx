// The first-run wizard's frame: progress, back, skip, and the covers that re-sort as someone answers.
import { router, type Href } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { shelves, stack } from '../lib/recommend';
import { catalog, useAnswers } from '../state';
import { Brand, Btn, Cover, H, Round, T, TextBtn } from './kit';
import { C, useWide, web } from './theme';

/** The question on each step, larger on desktop. */
export const Ask = ({ children }: { children: ReactNode }) => { const wide = useWide(); return <H size={wide ? 43 : 32} style={{ maxWidth: wide ? 560 : 420 }}>{children}</H>; };

/** No step means the first screen: no progress, no skip. */
type Props = { step?: 1 | 2 | 3; skipTo?: Href; onSkip?: () => void; next?: { label: string; href: Href; onPress?: () => void }; back?: boolean; children: ReactNode };

export function Wizard({ step, skipTo, onSkip, next, back, children }: Props) {
  const wide = useWide(), a = useAnswers();
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const n = shelves(catalog, a).flatMap(s => s.shows).length;
  return (
    <View style={wide ? s.split : { paddingHorizontal: 20 }}>
      <View role="main" style={[{ flex: 1, minWidth: 0 }, wide && { maxWidth: 640 }]}>
        <View style={[s.top, wide && { height: 96 }]}>
          {back && <Round icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
          <Brand />
          {step && <View role="img" aria-label={`Step ${step} of 4`} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
            {[1, 2, 3, 4].map(i => <View key={i} style={s.seg}><View style={{ height: 5, borderRadius: 3, backgroundColor: C.accent, width: i < step ? '100%' : i === step ? '55%' : 0 }} /></View>)}
          </View>}
          {skipTo && <TextBtn label="Skip" style={{ alignSelf: 'center' }} onPress={() => { onSkip?.(); router.push(skipTo); }} />}
        </View>
        <View style={{ paddingTop: wide ? 20 : 8, paddingBottom: next ? 150 : step ? 50 : 24 }}>{children}</View>
      </View>
      {wide && <Wall slugs={stack(catalog, a, 18)} />}
      {next && (
        <View style={[s.foot, wide ? s.footWide : { left: 12, right: 12 }]}>
          {wide ? <T w="700" style={{ marginRight: 14 }}>{a.picks.length || a.topics.length ? `${n} shows for you so far` : 'Pick as many as you like'}</T>
            : <View aria-hidden style={{ flexDirection: 'row', flex: 1, minWidth: 0 }}>{stack(catalog, a, 5).map((slug, i) => <Cover key={slug} slug={slug} radius={10} letter={16} px={120} style={[s.mini, { transform: [{ rotate: ['0deg', '5deg', '-6deg'][i % 3] }] }]} />)}</View>}
          <Btn label={next.label} onPress={() => { next.onPress?.(); router.push(next.href); }} />
        </View>
      )}
    </View>
  );
}

const DROP = [-10, 6, -17]; // percent of the wall's width each column is shifted, so rows don't line up
/** Keyed by show in a stable order, so a cover that stays slides to its new place. */
function Wall({ slugs }: { slugs: string[] }) {
  return (
    <View aria-hidden style={s.wall}>
      <View style={web({ width: '100%', aspectRatio: 1 })}>
        {[...slugs].sort().map(slug => {
          const i = slugs.indexOf(slug), col = i % 3, row = Math.floor(i / 3);
          return <Cover key={slug} slug={slug} radius={22} letter={48} style={[s.brick, { left: `${col * 33.5}%`, top: `${row * 33.5 + DROP[col]}%` }]} />;
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  split: web({ flexDirection: 'row', gap: 'clamp(40px, 5vw, 90px)', paddingLeft: 'clamp(40px, 6vw, 110px)' }),
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 72 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: C.chip, overflow: 'hidden' },
  foot: web({ position: 'fixed', zIndex: 20, bottom: 'max(12px, env(safe-area-inset-bottom))', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingLeft: 14, borderRadius: 26, backgroundColor: C.bar, boxShadow: `inset 0 0 0 1px ${C.line}, 0 14px 34px -12px rgba(0,0,0,.55)` }),
  footWide: web({ left: 'clamp(40px, 6vw, 110px)', bottom: 26, paddingLeft: 22 }),
  mini: web({ width: 42, height: 42, marginRight: -14, boxShadow: `0 0 0 2px ${C.bg}` }),
  wall: web({ flex: 1, position: 'sticky', top: 0, height: '100dvh', overflow: 'hidden' }),
  brick: web({ position: 'absolute', width: '30%', aspectRatio: 1, transitionProperty: 'left, top', transitionDuration: '700ms', transitionTimingFunction: 'cubic-bezier(.22,.61,.36,1)', boxShadow: '0 22px 44px -22px rgba(0,0,0,.75)' }),
});
