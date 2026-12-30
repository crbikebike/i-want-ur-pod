import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, T, Tap, type IconName } from '../ui/kit';
import { C, web } from '../ui/theme';
import { Ask, Wizard } from '../ui/Wizard';
import { page } from '../lib/meta';

export const generateMetadata = () => page('quiz', 'Take the quiz | i want ur pod');

const APPS: { name: string; does: string; icon: IconName; from: string; to: string; go: () => void }[] = [
  { name: 'Apple Podcasts', does: 'Pick a few favorites', icon: 'apple', from: '#B14CF0', to: '#7C3AED', go: () => router.push('/favorites') },
  { name: 'Spotify', does: 'Pick a few favorites', icon: 'spotify', from: '#1FA352', to: '#0B6B34', go: () => router.push('/favorites') },
  { name: 'Pocket Casts', does: 'Import your shows', icon: 'pocket', from: '#FF5A5A', to: '#C8102E', go: () => router.push('/import/pocket-casts') },
  { name: 'Overcast', does: 'Import your shows', icon: 'overcast', from: '#F58A1F', to: '#C2500A', go: () => router.push('/import/overcast') },
];

// No longer part of the quiz, which opens on favorites. Old links to it forward there.
export default function Quiz() {
  useEffect(() => { router.replace('/favorites'); }, []);
  return (
    <Wizard step={1} back skipTo="/favorites">
      <Ask>Do you already listen to podcasts?</Ask>
      <View style={{ gap: 10, marginTop: 24 }}>
        {APPS.map(a => (
          <Tap key={a.name} onPress={a.go} style={s.opt}>
            <View style={[s.ico, web({ backgroundImage: `linear-gradient(140deg, ${a.from}, ${a.to})` })]}><Icon name={a.icon} size={24} color="#fff" weight={2} /></View>
            <View style={{ flex: 1 }}><T size={17} w="700">{a.name}</T><T size={14.5} color={C.dim}>{a.does}</T></View>
            <Icon name="next" size={18} color={C.faint} />
          </Tap>
        ))}
        <Tap onPress={() => router.push('/topics')} style={[s.opt, web({ backgroundColor: 'transparent', boxShadow: `inset 0 0 0 2px ${C.line}` })]}>
          <View style={[s.ico, { backgroundColor: 'rgba(255,106,77,.2)' }]}><Icon name="spark" size={24} color={C.accentText} weight={2} /></View>
          <View style={{ flex: 1 }}><T size={17} w="700">I’m new to podcasts</T><T size={14.5} color={C.dim}>Start with what you like</T></View>
          <Icon name="next" size={18} color={C.faint} />
        </Tap>
      </View>
    </Wizard>
  );
}
const s = StyleSheet.create({
  opt: web({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: C.surface, boxShadow: `inset 0 0 0 1px ${C.line}` }),
  ico: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
