// Title, description and share tags for one page. LinkedIn and others need full addresses.
import type { Metadata } from 'expo-router/server';

export const SITE = 'https://crbikebike.github.io/i-want-ur-pod';
const ABOUT = 'Name a few shows you like and get story-driven, investigative podcasts picked for you, with a reason for each. Free, and no account needed.';
const image = { url: `${SITE}/share.jpg`, width: 1200, height: 630, type: 'image/jpeg', alt: 'i want ur pod: podcasts that tell a story. Three illustrated covers, for political scandals, history and science. Science is saved.' };

export function page(path: string, title: string, description = ABOUT): Metadata {
  const url = `${SITE}/${path}`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'i want ur pod', title, description, url, images: image },
    twitter: { card: 'summary_large_image', title, description, images: { url: image.url, alt: image.alt } },
  };
}
