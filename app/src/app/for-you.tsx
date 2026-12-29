import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { shelves } from '../lib/recommend';
import { catalog, useAnswers } from '../state';
import { Go, H, Page, Pod, T, TextBtn } from '../ui/kit';
import { ShowSheet } from '../ui/Sheet';
import { C, THEME_WASH, useWide, web } from '../ui/theme';

export const generateMetadata = (): Metadata => ({ title: 'Shows for you | i want ur pod', description: 'Story-driven and investigative podcasts, each with the reason it was picked.' });

export default function ForYou() {
  const wide = useWide(), a = useAnswers(), [open, setOpen] = useState<string | null>(null);
  const answered = a.picks.length > 0 || a.topics.length > 0;
  return (
    <Page on="For you">
      <H size={wide ? 42 : 30}>Your shows are here</H>
      <T size={17} color={C.dim} style={{ marginTop: 12 }}>{answered ? 'Save the ones that grab you. Open one to see what it’s about.' : 'You haven’t answered the questions, so here are some we love.'}</T>
      {!answered && <TextBtn label="Answer three quick questions" href="/favorites" />}
      {shelves(catalog, a).map(shelf => (
        <View role="region" aria-label={shelf.title} key={shelf.title} style={{ marginTop: 34 }}>
          <H level={2} size={19.500}>{shelf.title}</H>
          <T color={C.dim} style={{ marginTop: 5 }}>{shelf.why}</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={!wide && { marginHorizontal: -20 }} contentContainerStyle={{ gap: wide ? 20 : 16, paddingTop: 14, paddingBottom: 8, paddingHorizontal: wide ? 0 : 20 }}>
            {shelf.shows.map(slug => <View key={slug} style={{ width: wide ? 184 : 158 }}><Pod slug={slug} onOpen={setOpen} /></View>)}
          </ScrollView>
        </View>
      ))}
      <View style={[s.more, THEME_WASH[0], wide && s.moreWide]}>
        <View style={{ gap: 10, flexShrink: 1 }}>
          <H level={2} size={wide ? 34 : 26} color="#fff">Keep digging</H>
          <T color="#fff">All {Object.keys(catalog.shows).length} shows, sorted into {catalog.themes.length} kinds of story.</T>
        </View>
        <Go href="/explore" style={s.white}><T size={16.300} w="800" color="#201018" style={{ textAlign: 'center' }}>Explore by theme</T></Go>
      </View>
      <ShowSheet slug={open} onClose={() => setOpen(null)} />
    </Page>
  );
}
const s = StyleSheet.create({
  more: { marginTop: 44, borderRadius: 26, paddingVertical: 26, paddingHorizontal: 22, gap: 18 },
  moreWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 40 },
  white: web({ minHeight: 54, paddingHorizontal: 28, borderRadius: 999, backgroundColor: '#fff', justifyContent: 'center', boxShadow: '0 14px 30px -12px rgba(0,0,0,.6)' }),
});
