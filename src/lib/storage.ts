import { LANG_CODES, type Lang } from '../data/phrases';
export type Translation = { id: string; source: string; target: string; from: Lang; to: Lang; engine: string; at: number; pronunciation?: string; ms?: number };
export type TravelCard = { id: string; kind: 'Hotel' | 'Transport' | 'Contact' | 'Note'; title: string; details: string; };
export type Settings = { from: Lang; to: Lang; offlineOnly: boolean; rememberHistory: boolean; voiceConsent: boolean };
export const defaultSettings: Settings = { from: 'en', to: 'ja', offlineOnly: false, rememberHistory: true, voiceConsent: false };
export const STORE_PREFIX = 'boarding:v1:';
export function readStore<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(STORE_PREFIX + key); return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}
export function writeStore(key: string, value: unknown): boolean {
  try { localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value)); return true; } catch { return false; }
}
export function getSettings(): Settings {
  const raw = readStore<unknown>('settings', {});
  const s = raw && typeof raw === 'object' ? raw as Partial<Settings> : {};
  const from = LANG_CODES.includes(s.from as Lang) ? s.from! : 'en';
  const to = LANG_CODES.includes(s.to as Lang) && s.to !== from ? s.to! : from === 'ja' ? 'en' : 'ja';
  return { from, to, offlineOnly: s.offlineOnly === true, rememberHistory: s.rememberHistory !== false, voiceConsent: s.voiceConsent === true };
}
export function safeTranslations(value: unknown): Translation[] {
  if (!Array.isArray(value)) return [];
  return value.filter(x => x && typeof x.id === 'string' && typeof x.source === 'string' && typeof x.target === 'string' && LANG_CODES.includes(x.from) && LANG_CODES.includes(x.to) && typeof x.at === 'number' && Number.isFinite(x.at) && typeof x.engine === 'string' && x.source.length <= 500 && x.target.length <= 5000 && (x.pronunciation === undefined || typeof x.pronunciation === 'string')).slice(0, 100);
}
export function getHistory() { return safeTranslations(readStore('history', [])).slice(0, 20); }
export function getSaved() { return safeTranslations(readStore('saved', [])); }
export function getCards(): TravelCard[] {
  const cards = readStore<unknown>('cards', []);
  if (!Array.isArray(cards)) return [];
  return cards.filter(c => c && typeof c.id === 'string' && typeof c.title === 'string' && typeof c.details === 'string' && c.title.length <= 80 && c.details.length <= 1500 && ['Hotel', 'Transport', 'Contact', 'Note'].includes(c.kind)).slice(0, 50);
}
export function exportKit(saved: Translation[], cards: TravelCard[]) {
  return JSON.stringify({ app: 'boarding', version: 1, exportedAt: new Date().toISOString(), saved, cards }, null, 2);
}
export function parseImport(text: string): { saved: Translation[]; cards: TravelCard[] } {
  const data = JSON.parse(text);
  if (data.app !== 'boarding' || data.version !== 1 || !Array.isArray(data.saved) || !Array.isArray(data.cards)) throw new Error('Choose a Boarding travel kit backup (.json).');
  const cards = data.cards.filter((c: TravelCard) => c && typeof c.id === 'string' && typeof c.title === 'string' && typeof c.details === 'string' && c.title.length <= 80 && c.details.length <= 1500 && ['Hotel', 'Transport', 'Contact', 'Note'].includes(c.kind)).slice(0, 50);
  return { saved: safeTranslations(data.saved), cards };
}
