import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { catalog, store, useAnswers } from '../state';
import { Btn, Cover, H, OutBtn, Round, T } from './kit';
import { C, useWide, web } from './theme';

export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const wide = useWide();
  // position: fixed, because overflow: hidden doesn't stop touch scrolling (CLAUDE.md).
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY, b = document.body.style;
    Object.assign(b, { position: 'fixed', top: `-${y}px`, left: '0', right: '0' });
    return () => { Object.assign(b, { position: '', top: '', left: '', right: '' }); window.scrollTo(0, y); };
  }, [open]);
  return (
    <Modal visible={open} transparent animationType={wide ? 'fade' : 'slide'} onRequestClose={onClose}>
      <View aria-label={label} style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center' }}>
        <Pressable aria-label="Close" tabIndex={-1} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(6,4,10,.62)' }]} />
        <View style={[s.panel, wide && { borderRadius: 26 }]}><ScrollView contentContainerStyle={{ padding: wide ? 28 : 20, paddingBottom: 28 }}>{children}</ScrollView></View>
      </View>
    </Modal>
  );
}

/** `onSave` lets the deck play its own save animation instead of saving here. */
export function ShowSheet({ slug, onClose, onSave }: { slug: string | null; onClose: () => void; onSave?: () => void }) {
  const saved = useAnswers().saved, show = slug ? catalog.shows[slug] : null;
  if (!slug || !show) return null;
  const on = saved.includes(slug);
  return (
    <Sheet open onClose={onClose} label={show.title}>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Cover slug={slug} style={{ width: 96, height: 96 }} />
        <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
          <H level={2} size={21}>{show.title}</H>
          <T color={C.dim}>{show.author}</T>
          <T color={C.dim}>{show.episodes === 1 ? '1 episode' : `${show.episodes} episodes`}</T>
        </View>
        <Round icon="x" label="Close" onPress={onClose} />
      </View>
      <T style={{ marginTop: 14, lineHeight: 25 }}>{show.blurb}</T>
      {show.arcs.length > 0 && <View style={{ marginTop: 22 }}>
        <T size={17} w="700" role="heading" aria-level={3} style={{ marginBottom: 6 }}>Stories inside</T>
        {show.arcs.map(a => <View key={a.name} style={s.arc}><T style={{ flex: 1 }}>{a.name}</T><T color={C.dim}>{a.episodes === 1 ? '1 part' : `${a.episodes} parts`}</T></View>)}
      </View>}
      <Btn label={on ? 'Remove from saved' : 'Save this show'} quiet={on} style={{ marginTop: 22 }} onPress={() => { onClose(); if (onSave && !on) onSave(); else store.toggle('saved', slug); }} />
      {/* Until this site plays episodes itself, every show leads somewhere it can be heard. */}
      <OutBtn label="Listen on Apple Podcasts" quiet={!on} url={show.listen} style={{ marginTop: 10 }} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  panel: web({ width: '100%', maxWidth: 560, maxHeight: '84dvh', backgroundColor: C.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden' }),
  arc: { flexDirection: 'row', gap: 16, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
});
