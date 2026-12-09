import { findPhrase, normalizeText, type Lang } from '../data/phrases';
import { getHistory, getSaved, type Translation } from './storage';
import { portableInstalled, translatePortable } from './portable';
export type NativeTranslator = { translate(text: string): Promise<string>; destroy(): void };
declare global {
  interface Window {
    Translator?: {
      availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
      create(options: { sourceLanguage: string; targetLanguage: string; monitor?: (m: EventTarget) => void }): Promise<NativeTranslator>;
    };
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}
export type SpeechRecognitionLike = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: { results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
const nativeInstances = new Map<string, NativeTranslator>();
export async function nativeAvailability(from: Lang, to: Lang): Promise<string> {
  if (!window.Translator) return 'unsupported';
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      window.Translator.availability({ sourceLanguage: from, targetLanguage: to }),
      new Promise<string>(resolve => { timer = setTimeout(() => resolve('unavailable'), 2000); }),
    ]);
  } catch { return 'unavailable'; }
  finally { clearTimeout(timer); }
}
export async function prepareNative(from: Lang, to: Lang, onProgress?: (n: number) => void) {
  if (!window.Translator) throw new Error('On-device browser translation is not supported here. Try desktop Chrome, or use the universal pack.');
  const key = `${from}-${to}`;
  if (nativeInstances.has(key)) return nativeInstances.get(key)!;
  const translator = await window.Translator.create({ sourceLanguage: from, targetLanguage: to, monitor: m => {
    m.addEventListener('downloadprogress', e => onProgress?.((e as Event & { loaded: number }).loaded * 100));
  } });
  nativeInstances.set(key, translator);
  return translator;
}
export function splitForApi(text: string, maxBytes = 450): string[] {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let chunk = '';
  for (const character of text) {
    if (encoder.encode(chunk + character).length > maxBytes) { chunks.push(chunk); chunk = ''; }
    chunk += character;
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}
function decodeEntities(text: string) {
  // Return plain text only; it is always rendered by React, never injected as HTML.
  return text.replace(/&#(\d+);/g, (_, code) => { const n = Number(code); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''; })
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
export async function translateOnline(text: string, from: Lang, to: Lang, signal?: AbortSignal): Promise<string> {
  const chunks = splitForApi(text);
  const results: string[] = [];
  for (const chunk of chunks) {
    const params = new URLSearchParams({ q: chunk, langpair: `${from === 'zh' ? 'zh-CN' : from}|${to === 'zh' ? 'zh-CN' : to}` });
    let response: Response;
    try { response = await fetch(`https://api.mymemory.translated.net/get?${params}`, { signal: AbortSignal.any([signal ?? new AbortController().signal, AbortSignal.timeout(18000)]), referrerPolicy: 'no-referrer' }); }
    catch (error) { if (signal?.aborted) throw new Error('Translation canceled.'); throw new Error('Could not reach online translation. Check your connection, try again, or use an offline phrase.'); }
    if (!response.ok) throw new Error('Online translation is temporarily unavailable. Your offline phrases still work.');
    const data = await response.json();
    if (data.quotaFinished || Number(data.responseStatus) === 429 || /MYMEMORY WARNING|USED ALL AVAILABLE/i.test(data.responseData?.translatedText ?? '')) throw new Error('The free translation service has reached its daily limit for your connection. Use saved phrases or an on-device pack, or try again tomorrow.');
    if (Number(data.responseStatus) !== 200 || typeof data.responseData?.translatedText !== 'string' || !data.responseData.translatedText.trim()) throw new Error('The translation service could not translate this text. Try a shorter sentence.');
    results.push(decodeEntities(data.responseData.translatedText));
  }
  return results.join(to === 'ja' || to === 'zh' ? '' : ' ');
}
export async function translate(text: string, from: Lang, to: Lang, offlineOnly: boolean, signal?: AbortSignal): Promise<Translation> {
  const source = text.trim();
  if (!source) throw new Error('Type a message first.');
  if (source.length > 500) throw new Error('Keep each message under 500 characters.');
  const start = performance.now();
  let target = '', engine = '', pronunciation: string | undefined;
  if (from === to) { target = source; engine = 'Same language'; }
  else {
    const phrase = findPhrase(source, from);
    const cached = [...getSaved(), ...getHistory()].find(t => t.from === from && t.to === to && normalizeText(t.source) === normalizeText(source));
    if (phrase) { target = phrase.text[to]; engine = 'Offline phrase'; pronunciation = phrase.pronunciation?.[to]; }
    else if (cached) { target = cached.target; engine = 'Saved on device'; pronunciation = cached.pronunciation; }
    else if (await nativeAvailability(from, to) === 'available') {
      const translator = await prepareNative(from, to);
      target = await translator.translate(source); engine = 'On-device AI';
    } else if (await portableInstalled()) {
      target = await translatePortable(source, from, to, signal); engine = 'On-device AI · universal';
    } else {
      if (offlineOnly || !navigator.onLine) throw new Error('This new message needs a downloaded AI pack or an internet connection. Your phrasebook and saved translations are ready offline.');
      target = await translateOnline(source, from, to, signal); engine = 'Online · MyMemory';
    }
  }
  if (signal?.aborted) throw new Error('Translation canceled.');
  return { id: crypto.randomUUID(), source, target, from, to, engine, at: Date.now(), pronunciation, ms: Math.round(performance.now() - start) };
}
