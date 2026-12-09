import { pipeline, env } from '@huggingface/transformers';
env.allowLocalModels = false;
env.useBrowserCache = true;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.wasmPaths = new URL('/runtime/', self.location.origin).href;
}
let translator: any;
let loading: Promise<any> | undefined;
const files = new Map<string, { loaded: number; total: number }>();
async function load(id: number) {
  if (translator) return translator;
  loading ??= pipeline('translation', 'Xenova/m2m100_418M', {
    dtype: 'q8', device: 'wasm',
    progress_callback: (data: any) => {
      if (data.status === 'progress') {
        files.set(data.file, { loaded: data.loaded, total: data.total });
        const loaded = [...files.values()].reduce((sum, p) => sum + p.loaded, 0);
        const percent = Math.min(98, Math.round(loaded / 645_000_000 * 100));
        self.postMessage({ id, type: 'progress', progress: { status: 'download', percent, message: `Downloading language files · ${Math.round(loaded / 1_000_000)} MB` } });
      }
      if (data.status === 'done' && data.file?.includes('decoder_model_merged') && [...files.values()].reduce((sum, p) => sum + p.loaded, 0) > 600_000_000) self.postMessage({ id, type: 'progress', progress: { status: 'loading', percent: 98, message: 'Preparing the model on your device…' } });
    },
  });
  try { translator = await loading; return translator; } catch (error) { loading = undefined; throw error; }
}
self.onmessage = async ({ data }) => {
  try {
    const model = await load(data.id);
    let text = '';
    if (data.action === 'translate') {
      const result = await model(data.text, { src_lang: data.from, tgt_lang: data.to, max_new_tokens: 256, repetition_penalty: 1.05 });
      text = result[0].translation_text;
      if (!text?.trim()) throw new Error('The on-device model returned no translation. Try a shorter sentence.');
    }
    self.postMessage({ id: data.id, type: 'result', text });
  } catch (error) {
    self.postMessage({ id: data.id, type: 'error', error: `Could not run the offline model. ${error instanceof Error ? error.message : 'Check storage, memory, and connection, then retry.'}` });
  }
};
