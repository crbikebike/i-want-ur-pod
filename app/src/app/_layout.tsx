import { Slot } from 'expo-router';
import { useEffect } from 'react';
import '../global.css';

export default function Layout() {
  // Runs after the first render with the visitor's real layout and answers. See +html.tsx.
  useEffect(() => { requestAnimationFrame(() => { document.documentElement.className = ''; }); }, []);
  return <Slot />;
}
