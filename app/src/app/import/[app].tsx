import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { page } from '../../lib/meta';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { matchFeeds, readOpml } from '../../lib/opml';
import { catalog, store } from '../../state';
import { Icon, T, Tap, TextBtn } from '../../ui/kit';
import { C } from '../../ui/theme';
import { Ask, Wizard } from '../../ui/Wizard';

// Steps checked against each app's own help pages, December 2026.
const HOW: Record<string, { name: string; steps: string[] }> = {
  'pocket-casts': { name: 'Pocket Casts', steps: ['In Pocket Casts, open Profile, then Settings.', 'Choose Import & Export OPML, then Save file.', 'Come back here and choose that file.'] },
  overcast: { name: 'Overcast', steps: ['Sign in at overcast.fm/account in your browser.', 'Choose Export OPML and save the file.', 'Come back here and choose that file.'] },
};
export const generateStaticParams = () => Object.keys(HOW).map(app => ({ app }));
export const generateMetadata = (_: unknown, params: Record<string, string | string[]>) => page(`import/${params.app}`, 'Bring your shows | i want ur pod');

export default function Import() {
  const how = HOW[useLocalSearchParams<{ app: string }>().app] ?? HOW['pocket-casts'];
  const [note, setNote] = useState('Your browser reads the file. It never leaves your device.');
  const [unknown, setUnknown] = useState(false);

  const choose = async () => {
    const got = await DocumentPicker.getDocumentAsync({ type: '*/*' });
    if (got.canceled) return;
    const rows = readOpml((await got.assets[0].file?.text()) ?? '');
    const hits = matchFeeds(rows, { ...catalog.known, ...catalog.shows });
    if (hits.length) { store.addPicks(hits); store.finish(); router.push('/for-you'); return; }
    setUnknown(rows.length > 0);
    setNote(rows.length ? 'We read your file but don’t know any of those shows yet. Pick your topics and we’ll work from those.'
      : 'We couldn’t find any podcasts in that file. Export it again as OPML, or pick favorites instead.');
  };
  return (
    <Wizard step={1} back skipTo="/favorites">
      <Ask>Bring your shows from {how.name}</Ask>
      <View role="list" style={{ gap: 16, marginVertical: 24 }}>
        {how.steps.map((t, i) => <View role="listitem" key={t} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={s.num}><T size={15} w="800" color={C.onAccent}>{i + 1}</T></View><T size={17} style={{ flex: 1 }}>{t}</T></View>)}
      </View>
      <Tap onPress={choose} style={s.drop}><Icon name="file" size={28} /><T size={17} w="800">Choose your file</T></Tap>
      <T size={15} color={C.dim} aria-live="polite" style={{ marginTop: 12 }}>{note}</T>
      <TextBtn label={unknown ? 'Pick topics' : 'Pick favorites instead'} href={unknown ? '/topics' : '/favorites'} style={{ marginTop: 14 }} />
    </Wizard>
  );
}
const s = StyleSheet.create({
  num: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  drop: { padding: 26, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: C.faint, alignItems: 'center', gap: 8 },
});
