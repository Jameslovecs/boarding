import type { Lang } from '../data/phrases';
export type PackProgress = { status: 'download' | 'loading' | 'ready' | 'error'; percent: number; message: string };
let worker: Worker | undefined;
let jobId = 0;
let packProgress: PackProgress | null = null;
const progressListeners = new Set<(p: PackProgress | null) => void>();
export const getPackProgress = () => packProgress;
export const subscribePackProgress = (fn: (p: PackProgress | null) => void) => { progressListeners.add(fn); return () => { progressListeners.delete(fn); }; };
function publishProgress(p: PackProgress | null) { packProgress = p; for (const fn of progressListeners) fn(p); }
let active: { id: number; resolve: (value: string) => void; reject: (reason: Error) => void; progress?: (p: PackProgress) => void } | undefined;
const MODEL_FILES = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];
export async function portableInstalled(): Promise<boolean> {
  try {
    if (!localStorage.getItem('boarding:portable-ready')) return false;
    const names = await caches.keys();
    const matches = await Promise.all(names.filter(n => n.includes('transformers')).map(async n => (await (await caches.open(n)).keys()).map(r => r.url)));
    const urls = matches.flat();
    return MODEL_FILES.every(file => urls.some(url => url.includes('Xenova/m2m100_418M/') && url.endsWith('/' + file)));
  } catch { return false; }
}
function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./translation.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    const job = active;
    if (!job || data.id !== job.id) return;
    if (data.type === 'progress') job.progress?.(data.progress);
    else if (data.type === 'result') { active = undefined; job.resolve(data.text ?? ''); }
    else if (data.type === 'error') { active = undefined; job.reject(new Error(data.error)); }
  };
  worker.onerror = () => { active?.reject(new Error('Your browser could not run the AI pack. Try desktop Chrome with more free memory.')); active = undefined; worker?.terminate(); worker = undefined; };
  return worker;
}
function request(action: string, args: Record<string, unknown>, progress?: (p: PackProgress) => void, signal?: AbortSignal): Promise<string> {
  if (active) return Promise.reject(new Error('The AI pack is busy. Please wait for the current task.'));
  return new Promise((resolve, reject) => {
    const id = ++jobId;
    const timer = setTimeout(() => { cancelPortable(); }, action === 'load' ? 20 * 60 * 1000 : 120000);
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); };
    const abort = () => cancelPortable();
    if (signal?.aborted) { clearTimeout(timer); reject(new Error('Translation canceled.')); return; }
    active = { id, resolve: value => { cleanup(); resolve(value); }, reject: error => { cleanup(); reject(error); }, progress };
    signal?.addEventListener('abort', abort, { once: true });
    getWorker().postMessage({ id, action, ...args });
  });
}
export async function downloadPortable(progress: (p: PackProgress) => void) {
  if (navigator.storage?.estimate) {
    const storage = await navigator.storage.estimate();
    if (storage.quota && storage.quota - (storage.usage ?? 0) < 750_000_000) throw new Error('Not enough browser storage. Free at least 750 MB and try again.');
  }
  publishProgress({ status: 'download', percent: 0, message: 'Starting download. Keep this tab open…' });
  try {
    await request('load', {}, p => { publishProgress(p); progress(p); });
    localStorage.setItem('boarding:portable-ready', 'true');
    if (!await portableInstalled()) {
      localStorage.removeItem('boarding:portable-ready');
      throw new Error('The model loaded, but this browser could not save a complete offline copy. Use a regular (not private) browser window with at least 750 MB of free storage, or download a browser language pack.');
    }
    await navigator.storage?.persist?.();
  } finally { publishProgress(null); }
}
export const translatePortable = (text: string, from: Lang, to: Lang, signal?: AbortSignal) => request('translate', { text, from, to }, undefined, signal);
export function cancelPortable() { worker?.terminate(); worker = undefined; active?.reject(new Error('AI task stopped. You can retry; already cached files will be reused.')); active = undefined; }
export async function removePortable() {
  cancelPortable();
  localStorage.removeItem('boarding:portable-ready');
  for (const name of await caches.keys()) {
    if (name.includes('transformers')) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) if (req.url.includes('Xenova/m2m100_418M/')) await cache.delete(req);
    }
    if (name.startsWith('boarding-runtime')) await caches.delete(name);
  }
}
