import { useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const base = process.env.EXPO_BASE_URL ?? '';
const EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const face = (family: string, weight: string, file: string, range = '') =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(${base}/fonts/${file}.woff2) format("woff2");${range && `unicode-range:${range}`}}`;
const fonts = face('Roboto', '100 900', 'roboto-latin-ext', EXT) + face('Roboto', '100 900', 'roboto-latin') + face('IBM Plex Mono', '700', 'plex-mono-latin-ext', EXT) + face('IBM Plex Mono', '700', 'plex-mono-latin');

// The pre-built HTML is the phone layout for a first visit. Desktop screens and returning
// visitors would see it jump, so their first paint waits for the app, for 4 seconds at most.
const boot = `try{if(matchMedia('(min-width:960px)').matches||localStorage.getItem('iwup:1')){var d=document.documentElement;d.className='boot';setTimeout(function(){d.className=''},4000)}}catch(e){}`;

export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0E0B12" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#F2F1F6" />
        <link rel="icon" href={`${base}/favicon.ico`} sizes="32x32" />
        <link rel="icon" href={`${base}/favicon.svg`} type="image/svg+xml" />
        <link rel="apple-touch-icon" href={`${base}/apple-touch-icon.png`} />
        <link rel="preload" href={`${base}/fonts/plex-mono-latin.woff2`} as="font" type="font/woff2" crossOrigin="" />
        <style dangerouslySetInnerHTML={{ __html: `${fonts}.boot #root{visibility:hidden}` }} />
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>{children}{bodyNodes}</body>
    </html>
  );
}
