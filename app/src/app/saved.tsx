import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { View } from 'react-native';
import { catalog, store, useAnswers } from '../state';
import { Btn, H, Page, Pod, T, TextBtn } from '../ui/kit';
import { ShowSheet } from '../ui/Sheet';
import { C, useWide, web } from '../ui/theme';

export const generateMetadata = (): Metadata => ({ title: 'Saved shows | i want ur pod' });

export default function Saved() {
  const wide = useWide(), [open, setOpen] = useState<string | null>(null);
  const saved = useAnswers().saved.filter(s => catalog.shows[s]);
  return (
    <Page on="Saved">
      <H size={wide ? 42 : 30}>Saved shows</H>
      {saved.length ? (
        <View style={web({ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${wide ? 180 : 150}px, 1fr))`, gap: 16, rowGap: 24, marginTop: 24 })}>{saved.map(s => <Pod key={s} slug={s} onOpen={setOpen} />)}</View>
      ) : (
        <View style={{ alignItems: 'flex-start', gap: 22, marginTop: 12 }}>
          <T size={17} color={C.dim}>Nothing saved yet. Explore a theme and swipe right on anything that grabs you.</T>
          <Btn label="Explore by theme" href="/explore" />
        </View>
      )}
      <TextBtn label="Answer the questions again" style={{ marginTop: 40 }} onPress={() => { store.restart(); router.push('/'); }} />
      <ShowSheet slug={open} onClose={() => setOpen(null)} />
    </Page>
  );
}
