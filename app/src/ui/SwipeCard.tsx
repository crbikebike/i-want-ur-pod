// The top card of the deck. It animates and reports; it never decides what comes next.
// Gesture numbers are tuned values from docs/patterns-from-swift.md section 2.
import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, View } from 'react-native';
import { catalog } from '../state';
import { Cover, H, T } from './kit';
import { web } from './theme';

const RELEASE = 110, TAP = 8, FLY_X = 520, FLY_Y = 60, FLY_TURN = 22, OFFSET = 14, SCALE = 0.95;
export type SwipeHandle = { fly: (save: boolean) => void };
type Props = { slug: string; onSwipe: (save: boolean) => void; onTap: () => void; ref?: Ref<SwipeHandle> };

export function SwipeCard({ slug, onSwipe, onTap, ref }: Props) {
  const x = useRef(new Animated.Value(0)).current, flying = useRef(false), far = useRef(0);
  const cb = useRef({ onSwipe, onTap });
  cb.current = { onSwipe, onTap };

  const fly = (save: boolean) => {
    if (flying.current) return;
    flying.current = true;
    Animated.timing(x, { toValue: save ? FLY_X : -FLY_X, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: false }).start(() => cb.current.onSwipe(save));
  };
  useImperativeHandle(ref, () => ({ fly }));
  const settle = () => Animated.spring(x, { toValue: 0, friction: 6, tension: 90, useNativeDriver: false }).start();

  const [pan] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !flying.current,
    onPanResponderGrant: () => { far.current = 0; x.stopAnimation(); },
    onPanResponderMove: (_, g) => { far.current = Math.max(far.current, Math.hypot(g.dx, g.dy)); x.setValue(g.dx); },
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > RELEASE) return fly(g.dx > 0);
      settle();
      if (far.current < TAP) cb.current.onTap();
    },
    onPanResponderTerminate: settle,
    onPanResponderTerminationRequest: () => false,
  }));
  const along = (at: number[], out: number[] | string[]) => x.interpolate({ inputRange: at, outputRange: out as number[], extrapolate: 'clamp' });
  return (
    <Animated.View {...pan.panHandlers} role="button" tabIndex={0} aria-label={`About ${catalog.shows[slug].title}`}
      onKeyDown={e => { if ((e as unknown as { key: string }).key === 'Enter') onTap(); }}
      style={[s.card, s.top, { zIndex: 3, opacity: along([-FLY_X, -RELEASE * 2, RELEASE * 2, FLY_X], [0, 1, 1, 0]), transform: [
        { translateX: x }, { translateY: along([-FLY_X, 0, FLY_X], [FLY_Y, 0, FLY_Y]) }, { rotate: along([-FLY_X, FLY_X], [`-${FLY_TURN}deg`, `${FLY_TURN}deg`]) }] }]}>
      <Face slug={slug} />
      <Animated.View aria-hidden style={[s.stamp, { right: 18, transform: [{ rotate: '12deg' }], backgroundColor: '#04352B', borderColor: '#7BFFE6', opacity: along([0, RELEASE], [0, 1]) }]}><H size={19} level={3} color="#7BFFE6">Save</H></Animated.View>
      <Animated.View aria-hidden style={[s.stamp, { left: 18, transform: [{ rotate: '-12deg' }], backgroundColor: '#4A0F0A', borderColor: '#FFB4AD', opacity: along([-RELEASE, 0], [1, 0]) }]}><H size={19} level={3} color="#FFB4AD">Skip</H></Animated.View>
    </Animated.View>
  );
}

export const RestingCard = ({ slug, depth }: { slug: string; depth: number }) => (
  <View aria-hidden style={[s.card, { zIndex: 3 - depth, transform: [{ translateY: OFFSET * depth }, { scale: SCALE ** depth }] }]}><Face slug={slug} /></View>
);

function Face({ slug }: { slug: string }) {
  const show = catalog.shows[slug];
  return (
    <>
      <Cover slug={slug} radius={0} letter={80} px={600} style={{ position: 'absolute', top: 0, left: 0, right: 0, aspectRatio: 1 }} />
      <View style={[StyleSheet.absoluteFill, web({ backgroundImage: 'linear-gradient(180deg, transparent 52%, rgba(29,22,38,.55) 60%, #1d1626 67%)' })]} />
      <View style={{ paddingHorizontal: 22, paddingBottom: 22 }}>
        <H level={2} size={24} color="#fff" numberOfLines={3}>{show.title}</H>
        <T size={14.700} w="700" color="rgba(255,255,255,.8)" numberOfLines={1} style={{ marginTop: 6 }}>{show.author}</T>
        <T size={15.700} color="#fff" numberOfLines={4} style={{ marginTop: 10 }}>{show.blurb}</T>
      </View>
    </>
  );
}
const s = StyleSheet.create({
  card: web({ position: 'absolute', inset: 0, borderRadius: 28, overflow: 'hidden', backgroundColor: '#1d1626', justifyContent: 'flex-end', transformOrigin: 'center bottom', boxShadow: '0 30px 60px -30px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.12)' }),
  top: web({ cursor: 'grab', touchAction: 'none', userSelect: 'none' }),
  stamp: { position: 'absolute', top: 24, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 12, borderWidth: 3 },
});
