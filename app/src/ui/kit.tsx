// Shared parts, from design/kit/screens/web-discover.html.
import { router, type Href } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { known, store, useAnswers } from '../state';
import { Img } from './Img';
import { C, F, GO, tile, web } from './theme';

const PATH = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', ok: 'M5 12.5l5 5L19 7', x: 'M6 6l12 12M18 6L6 18', up: 'M12 19V5M6 11l6-6 6 6', down: 'M6 9l6 6 6-6',
  find: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20', file: 'M12 15V4M8 8l4-4 4 4M4 15v4h16v-4', spark: 'M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z',
  apple: 'M8 16.7a7 7 0 1 1 8 0M12 12v8M12 10.5v.1', spotify: 'M6 9c4-1.2 8.5-.8 12 1.2M7 12.5c3.300-.9 6.700-.5 9.500 1M8 15.800c2.500-.6 5-.3 7 .8',
  pocket: 'M12 7v5l3.500 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', overcast: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 13l3-6',
};
export type IconName = keyof typeof PATH;
export const Icon = ({ name, size = 22, color = C.text, weight = 2.3 }: { name: IconName; size?: number; color?: string; weight?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden><Path d={PATH[name]} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);

export const T = ({ size = 16, w = '400', color = C.text, style, ...p }: TextProps & { size?: number; w?: TextStyle['fontWeight']; color?: string }) => (
  <Text {...p} style={[{ fontFamily: F.body, fontSize: size, lineHeight: size * 1.42, fontWeight: w, color }, style]} />
);
export const H = ({ level = 1, size, color = C.text, style, ...p }: TextProps & { level?: 1 | 2 | 3; size: number; color?: string }) => (
  <Text {...p} role="heading" aria-level={level} style={[{ fontFamily: F.display, fontWeight: '700', fontSize: size, lineHeight: size * 1.12, letterSpacing: -0.03 * size, color }, style]} />
);

type Press = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode };
export const Tap = ({ style, ...p }: Press) => (
  <Pressable role="button" {...p} style={({ pressed }) => [web({ transitionProperty: 'transform', transitionDuration: '180ms' }), style, pressed && { transform: [{ scale: 0.96 }] }]} />
);
/** A real link, so it can be opened in a new tab and followed by search engines. */
export const Go = ({ href, ...p }: Press & { href: Href }) => (
  <Tap {...p} role="link" {...{ href: `${process.env.EXPO_BASE_URL ?? ''}${href}` }} onPress={e => {
    const click = e as unknown as MouseEvent;
    if (click.metaKey || click.ctrlKey || click.shiftKey) return; // let the browser open its new tab
    e.preventDefault();
    router.push(href);
  }} />
);

export const Btn = ({ label, quiet, href, style, ...p }: Press & { label: string; quiet?: boolean; href?: Href }) => {
  const s = [k.btn, quiet ? { backgroundColor: C.chip } : GO, style], text = <T w="800" color={quiet ? C.text : C.onAccent} style={{ textAlign: 'center' }}>{label}</T>;
  return href ? <Go href={href} style={s}>{text}</Go> : <Tap {...p} style={s}>{text}</Tap>;
};
/** Opens another site in a new tab. */
export const OutBtn = ({ label, quiet, url, style }: { label: string; quiet?: boolean; url: string; style?: StyleProp<ViewStyle> }) => (
  <Tap role="link" {...{ href: url, hrefAttrs: { target: '_blank', rel: 'noopener' } }} style={[k.btn, quiet ? { backgroundColor: C.chip } : GO, style]}><T w="800" color={quiet ? C.text : C.onAccent} style={{ textAlign: 'center' }}>{label}</T></Tap>
);
export const TextBtn = ({ label, href, style, ...p }: Press & { label: string; href?: Href }) => {
  const s = [k.textBtn, style], text = <T w="800" color={C.accentText}>{label}</T>;
  return href ? <Go href={href} style={s}>{text}</Go> : <Tap {...p} style={s}>{text}</Tap>;
};
export const Round = ({ icon, label, href, style, ...p }: Press & { icon: IconName; label: string; href?: Href }) => (
  href ? <Go href={href} aria-label={label} style={[k.round, style]}><Icon name={icon} /></Go> : <Tap {...p} aria-label={label} style={[k.round, style]}><Icon name={icon} /></Tap>
);

/** Cover art, over the gradient tile that shows when there is none or it fails to load. */
export function Cover({ slug, radius = 16, letter = 28, px = 400, style, children }: { slug: string; radius?: number; letter?: number; px?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const s = known(slug);
  return (
    <View style={[k.cover, tile(slug), { borderRadius: radius }, style]}>
      <Text aria-hidden style={{ fontFamily: F.display, fontWeight: '700', fontSize: letter, color: '#fff' }}>{s.title.replace(/^The /, '')[0]}</Text>
      {s.art && <Img src={s.art.replace(/\/\d+x\d+bb/, `/${px}x${px}bb`)} />}
      {children}
    </View>
  );
}

export function Pod({ slug, onOpen }: { slug: string; onOpen: (slug: string) => void }) {
  const s = known(slug), on = useAnswers().saved.includes(slug);
  return (
    <View role="article" style={{ minWidth: 0 }}>
      <View>
        <Tap onPress={() => onOpen(slug)} aria-label={`About ${s.title}`}><Cover slug={slug} radius={18} letter={40} style={{ width: '100%', aspectRatio: 1 }} /></Tap>
        <Tap onPress={() => store.toggle('saved', slug)} aria-label={`Save ${s.title}`} aria-pressed={on} style={[k.save, on ? { backgroundColor: C.mint } : GO]}><Icon name={on ? 'ok' : 'plus'} color={on ? C.onMint : C.onAccent} /></Tap>
      </View>
      <T w="700" numberOfLines={2} style={{ marginTop: 9, lineHeight: 20 }}>{s.title}</T>
      <T size={14} color={C.dim} numberOfLines={1}>{s.author}</T>
    </View>
  );
}

export function Header({ on }: { on: 'For you' | 'Explore' | 'Saved' }) {
  const n = useAnswers().saved.length;
  return (
    <View role="banner" style={k.head}>
      <Go href="/for-you" style={{ marginRight: 'auto', minHeight: 44, justifyContent: 'center' }}><Brand /></Go>
      <View role="navigation" style={{ flexDirection: 'row' }}>
        {([['For you', '/for-you'], ['Explore', '/explore'], ['Saved', '/saved']] as const).map(([label, href]) => (
          <Go key={href} href={href} aria-current={on === label ? 'page' : undefined} style={[k.nav, on === label && { backgroundColor: C.chip }]}>
            <T size={15} w="800" color={on === label ? C.text : C.dim}>{label}{label === 'Saved' && n > 0 && <Text style={{ color: C.accentText }}> {n}</Text>}</T>
          </Go>
        ))}
      </View>
    </View>
  );
}
export const Brand = ({ children = 'i want ur pod' }: { children?: string }) => <Text numberOfLines={1} style={{ fontFamily: F.display, fontWeight: '700', fontSize: 16, letterSpacing: -0.3, color: C.text }}>{children}</Text>;

/** A normal scrolling page. Routes swap in place, so each one starts at the top. */
export function Page({ on, children }: { on: 'For you' | 'Saved'; children: ReactNode }) {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return <><Header on={on} /><View role="main" style={k.page}>{children}</View></>;
}

/** Keyboard control for a whole screen. Ignored while a dialog is open or someone is typing. */
export function useKeys(handler: (key: string, e: KeyboardEvent) => void, active = true) {
  const latest = useRef(handler);
  useEffect(() => { latest.current = handler; });
  useEffect(() => {
    if (!active) return;
    const f = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) latest.current(e.key, e); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [active]);
}

const k = StyleSheet.create({
  btn: { minHeight: 52, paddingHorizontal: 26, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  textBtn: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: C.chip, flexShrink: 0 },
  cover: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  save: web({ position: 'absolute', right: 8, bottom: 8, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px -3px rgba(0,0,0,.6)' }),
  head: web({ position: 'sticky', top: 0, zIndex: 25, height: 68, paddingHorizontal: 'clamp(12px, 2.500vw, 32px)', flexDirection: 'row', alignItems: 'center', backgroundColor: C.bar, boxShadow: `0 1px 0 ${C.line}` }),
  nav: { minHeight: 44, paddingHorizontal: 11, borderRadius: 999, justifyContent: 'center' },
  page: web({ width: '100%', maxWidth: 1240, marginHorizontal: 'auto', paddingHorizontal: 'clamp(20px, 2.500vw, 32px)', paddingTop: 'clamp(28px, 3vw, 44px)', paddingBottom: 90 }),
});
