// Tokens and washes from design/kit/screens/web-discover.html. Colors are CSS variables so
// light and dark switch without a render; the values are in src/global.css. A native build
// will need a theme.native.ts with real values.
import { useSyncExternalStore } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

const v = (n: string) => `var(--${n})`;
export const C = {
  bg: v('bg'), surface: v('surface'), line: v('hairline'), text: v('text'), dim: v('text-dim'), faint: v('text-faint'),
  accent: '#FF6A4D', accentText: v('accent-text'), mint: '#34E0C4', onMint: '#04352B', onAccent: '#2A0E04', chip: v('chip'), danger: v('danger'), bar: v('bar'),
};
export const F = { body: 'Roboto, system-ui, sans-serif', display: '"IBM Plex Mono", ui-monospace, monospace' };

/** Styles react-native-web passes through but React Native's types don't list. */
export const web = (s: Record<string, unknown>) => s as ViewStyle & TextStyle;
const wash = (deg: number, a: string, b: string, stop = 100) => web({ backgroundImage: `linear-gradient(${deg}deg, ${a}, ${b} ${stop}%)` });

export const GO = wash(135, '#FF6A4D', '#C2A07C');
export const THEME_WASH = [
  wash(155, '#FF6A4D', '#CA340F', 78), wash(155, '#7C6BFF', '#3B2C8F', 80), wash(155, '#2E8BFF', '#12324F', 82), wash(155, '#FF5E9A', '#7C1D4B', 80),
  wash(155, '#22C1A6', '#046B58', 82), wash(155, '#FFB03A', '#B23A0F', 82), wash(155, '#34E0C4', '#1E5F8F', 82), wash(155, '#A97BFF', '#6A2C8F', 82),
];
const TILE = [['#FF7A4D', '#FF4D8D'], ['#34E0C4', '#2E8BFF'], ['#FFC24D', '#FF6A4D'], ['#7C6BFF', '#34E0C4'], ['#FF5E9A', '#7C6BFF'], ['#22C1A6', '#7ED957']].map(([a, b]) => wash(140, a, b));
export const tile = (slug: string) => TILE[[...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 0) % TILE.length];

const query = () => window.matchMedia('(min-width: 960px)');
const watch = (f: () => void) => { const q = query(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); };
/** Desktop layout, from 960px. The pre-built HTML is always the phone layout. */
export const useWide = () => useSyncExternalStore(watch, () => query().matches, () => false);
