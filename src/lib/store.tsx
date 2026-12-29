import 'expo-sqlite/localStorage/install';
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { DAY, dayOf, fresh, NO_FILTERS } from '../../engine/engine.ts';
import type { Filters, State } from '../../engine/types.ts';

// Everything lives on this device. On the web, every tab and phone frame of one browser shares it.
const KEY = 'society-library-1';
const ME = 'society-library-me';
const STALE = 7 * DAY * 60000;
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / (DAY * 60000));
let raw: string | null = null;
let state: State;
const listeners = new Set<() => void>();

function load() {
  let text: string | null = null;
  try { text = localStorage.getItem(KEY); } catch { /* storage is blocked: this tab still works */ }
  if (text && text === raw) return;
  try {
    const saved = JSON.parse(text ?? 'null') as { at: number; state: State } | null;
    if (saved && Date.now() - saved.at < STALE && Array.isArray(saved.state.loans)) { state = saved.state; raw = text; return; }
  } catch { /* damaged data: start again */ }
  if (!state || text) state = fresh(today());
}
function put(next: State) {
  state = next; raw = JSON.stringify({ at: Date.now(), state });
  try { localStorage.setItem(KEY, raw); } catch { /* storage is full or blocked: this tab still works */ }
  listeners.forEach((f) => f());
}
load();
if (Platform.OS === 'web') window.addEventListener('storage', (e) => { if (e.key === KEY) { load(); listeners.forEach((f) => f()); } });

/** Runs one engine action on the newest state. Throws the engine's message when it is refused. */
export function change<T>(run: (s: State) => T): T { load(); const next = structuredCloneSafe(state); const out = run(next); put(next); return out; }
const structuredCloneSafe = (s: State): State => JSON.parse(JSON.stringify(s));
export const restart = () => put(fresh(today()));
export const current = () => state;
export const useApp = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => state, () => state);

/** A phone frame on the "all together" page belongs to one person, named by the frame. */
export const frame = Platform.OS === 'web' && window.name.startsWith('phone-') ? window.name.slice(6) : null;

type Session = { me: string; setMe: (id: string) => void; filters: Filters; setFilters: (f: Filters) => void };
const Context = createContext<Session | null>(null);
const savedMe = () => { try { return localStorage.getItem(ME); } catch { return null; } };
export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, set] = useState(() => { const id = frame ?? savedMe() ?? 'kiran'; return state.residents.some((r) => r.id === id) ? id : 'kiran'; });
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const setMe = (id: string) => { set(id); setFilters(NO_FILTERS); if (!frame) try { localStorage.setItem(ME, id); } catch { /* fine */ } };
  return <Context.Provider value={{ me, setMe, filters, setFilters }}>{children}</Context.Provider>;
}
export const useSession = () => { const v = useContext(Context); if (!v) throw new Error('SessionProvider is missing'); return v; };

// Dates ---------------------------------------------------------------------
const date = (day: number) => new Date(day * DAY * 60000);
const f = (day: number, o: Intl.DateTimeFormatOptions) => date(day).toLocaleDateString('en-IN', { ...o, timeZone: 'UTC' });
export const fmtDay = (day: number) => f(day, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
export const fmtShort = (day: number) => f(day, { day: 'numeric', month: 'short' });
export const fmtMonth = (day: number) => f(day, { month: 'long', year: 'numeric' });
export const weekday = (day: number) => date(day).getUTCDay();
export const dateNo = (day: number) => date(day).getUTCDate();
export const monthStart = (day: number) => day - dateNo(day) + 1;
export const fmtRange = (a: number, b: number) => (a === b ? fmtDay(a) : `${fmtDay(a)} to ${fmtDay(b)}`);
export const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
export const fmtTime = (now: number) => { const m = Math.floor(now) % DAY; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const fmtWhen = (at: number, now: number) => { const d = dayOf(now) - dayOf(at); return `${d === 0 ? 'Today' : d === 1 ? 'Yesterday' : fmtDay(dayOf(at))}, ${fmtTime(at)}`; };
