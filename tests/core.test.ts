import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PHRASES, LANG_CODES, findPhrase, normalizeText } from '../src/data/phrases';
import { parseImport, exportKit, safeTranslations, type Translation } from '../src/lib/storage';
import { splitForApi, translateOnline, translate, nativeAvailability } from '../src/lib/translation';
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v) });
vi.stubGlobal('window', {});
vi.stubGlobal('navigator', { onLine: true });
vi.stubGlobal('crypto', { randomUUID: () => 'test-uuid' });
beforeEach(() => { memory.clear(); vi.stubGlobal('navigator', { onLine: true }); vi.stubGlobal('window', {}); });
describe('Offline phrasebook', () => {
  it('contains unique entries with all four languages and no empty translations', () => {
    expect(PHRASES.length).toBe(70);
    expect(new Set(PHRASES.map(p => p.id)).size).toBe(PHRASES.length);
    for (const phrase of PHRASES) for (const lang of LANG_CODES) expect(phrase.text[lang].trim().length).toBeGreaterThan(0);
  });
  it('matches punctuation, Unicode width, and case without matching unrelated sentences', () => {
    expect(findPhrase('  THANK YOU! ', 'en')?.id).toBe('phrase-2');
    expect(findPhrase('ありがとうございます', 'ja')?.id).toBe('phrase-2');
    expect(findPhrase('I have a reservation for tomorrow', 'en')).toBeUndefined();
  });
  it('translates every phrase in all twelve directions with the network disabled', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const network = vi.fn(); vi.stubGlobal('fetch', network);
    for (const phrase of PHRASES) for (const from of LANG_CODES) for (const to of LANG_CODES) {
      if (from === to) continue;
      const r = await translate(phrase.text[from], from, to, true);
      expect(r.target).toBe(phrase.text[to]); expect(r.engine).toBe('Offline phrase');
    }
    expect(network).not.toHaveBeenCalled();
  });
  it('does not call online service when offline only is enabled', async () => {
    const network = vi.fn(); vi.stubGlobal('fetch', network);
    await expect(translate('I need a blue umbrella tomorrow.', 'en', 'ja', true)).rejects.toThrow('downloaded AI pack');
    expect(network).not.toHaveBeenCalled();
  });
  it('uses saved custom translations while offline', async () => {
    memory.set('boarding:v1:saved', JSON.stringify([{ id: 'a', source: 'One blue suitcase.', target: '青いスーツケースを一つ。', from: 'en', to: 'ja', engine: 'Online · MyMemory', at: 1 }]));
    vi.stubGlobal('navigator', { onLine: false });
    const r = await translate('One blue suitcase.', 'en', 'ja', true);
    expect(r.engine).toBe('Saved on device'); expect(r.target).toContain('スーツケース');
  });
});
describe('Online translation', () => {
  it('chunks multilingual input by UTF-8 bytes without destroying Unicode characters', () => {
    const text = '日本語と한국어以及中文 👋 '.repeat(45);
    const chunks = splitForApi(text);
    expect(chunks.join('')).toBe(text);
    for (const c of chunks) expect(new TextEncoder().encode(c).length).toBeLessThanOrEqual(450);
  });
  it('returns plain translation text and decodes entities', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ responseStatus: 200, responseData: { translatedText: 'Tea &amp; coffee' } }) }));
    expect(await translateOnline('x', 'ja', 'en')).toBe('Tea & coffee');
  });
  it('handles the real provider quota shape without displaying it as a translation', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ quotaFinished: true, responseStatus: 200, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS' } }) }));
    await expect(translateOnline('x', 'en', 'ja')).rejects.toThrow('daily limit');
  });
  it('rejects malformed or failed provider responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ responseStatus: 403 }) }));
    await expect(translateOnline('x', 'en', 'ja')).rejects.toThrow('could not translate');
  });
});
describe('Travel kit backups', () => {
  const saved: Translation[] = [{ id: '1', source: 'hello', target: '你好', from: 'en', to: 'zh', at: 1, engine: 'Offline phrase' }];
  it('round-trips saved translations and exact address cards', () => {
    const cards = [{ id: 'hotel', kind: 'Hotel' as const, title: 'Hotel', details: '東京都\nRoom 312' }];
    expect(parseImport(exportKit(saved, cards))).toEqual({ saved, cards });
  });
  it('rejects unrelated backups and filters malformed records', () => {
    expect(() => parseImport('{"app":"something-else"}')).toThrow('Boarding');
    expect(safeTranslations([{ id: '1', from: 'xx' }, null, 'bad', ...saved])).toEqual(saved);
  });
});
describe('Import and storage hardening', () => {
  it('filters malformed metadata and oversized imported fields', () => {
    expect(safeTranslations([{ id: 'x', source: 'Hi', target: '你好', from: 'en', to: 'zh', at: 1 }])).toEqual([]);
    expect(parseImport(JSON.stringify({ app: 'boarding', version: 1, saved: [], cards: [{ id: 'x', kind: 'Hotel', title: 'x'.repeat(81), details: 'address' }] })).cards).toEqual([]);
  });
});

it('times out a browser capability probe that never settles', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', { Translator: { availability: () => new Promise(() => {}) } });
  const probe = nativeAvailability('en', 'ja');
  await vi.advanceTimersByTimeAsync(2001);
  expect(await probe).toBe('unavailable');
  vi.useRealTimers();
});
