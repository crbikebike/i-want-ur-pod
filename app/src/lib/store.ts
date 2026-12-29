// Saved shows and wizard answers, kept on the visitor's own device.
export type State = { picks: string[]; topics: string[]; saved: string[]; done: boolean };
type Disk = { getItem(k: string): string | null; setItem(k: string, v: string): void };

export const KEY = 'iwup:1';
export const EMPTY: State = { picks: [], topics: [], saved: [], done: false };

function read(disk: Disk): State {
  try {
    const raw = JSON.parse(disk.getItem(KEY) ?? '{}') ?? {};
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
    return { picks: list(raw.picks), topics: list(raw.topics), saved: list(raw.saved), done: raw.done === true };
  } catch {
    return EMPTY;
  }
}

export function createStore(disk: Disk) {
  let state = read(disk);
  const listeners = new Set<() => void>();
  const set = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    try { disk.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep it for this visit */ }
    listeners.forEach(f => f());
  };
  return {
    get: () => state,
    subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
    toggle(key: 'picks' | 'topics' | 'saved', v: string) { set({ [key]: state[key].includes(v) ? state[key].filter(x => x !== v) : [...state[key], v] }); },
    addPicks(slugs: string[]) { set({ picks: [...new Set([...state.picks, ...slugs])] }); },
    finish() { if (!state.done) set({ done: true }); },
    restart() { set({ picks: [], topics: [], done: false }); },
  };
}
