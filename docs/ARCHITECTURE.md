# Architecture

## Stack

React + TypeScript + Vite. Static HTTPS hosting. Browser localStorage, Cache Storage, Service Worker, Speech Synthesis, Web Speech Recognition, optional browser Translator API, and a Transformers.js Web Worker for quantized M2M100 inference.

## Translation routing

A translation request runs in this order:

1. Reject empty input or input longer than 500 characters.
2. Return identical text for the same language.
3. Find an exact phrasebook match after conservative Unicode/punctuation normalization.
4. Reuse an exact locally saved or recent translation for the requested language direction.
5. Use the browser Translator API if its selected pair reports `available`.
6. Use the optional universal model if required files exist in Cache Storage and setup completed.
7. If connected and Offline only is off, use the free MyMemory GET endpoint.
8. Otherwise, show an actionable error and offer the offline phrasebook. Never invent a result.

All network translation is initiated by an explicit translation action. There is no translation on each keystroke. MyMemory requests are split into <=450 UTF-8-byte segments because its per-request segment limit is byte-based. Long messages can lose context across these segments; short travel sentences are best. Requests have an 18-second timeout and use AbortController for cancellation. Outputs are plain text rendered by React, not HTML.

## Optional model

`Xenova/m2m100_418M`, `dtype: q8`, WASM, one thread, in a dedicated worker. No cross-origin isolation is required. Runtime `.mjs` and `.wasm` files are served from the same origin. Model files use the Transformers.js browser cache. The service worker stores runtime files when requested. Initial model setup is user-initiated and size/memory requirements are shown beforehand.

Pack progress is shared across navigation. Downloads can be stopped; complete files already cached are reused. Setup has a 20-minute upper bound and inference a 120-second bound. Canceling terminates the worker. Required model cache entries are checked before claiming a usable pack. Removing the model deletes only this model's entries from the Transformers cache.

The browser's native Translator model is managed by the browser. Each translation direction has its own explicit download button because Chromium may consume user activation per download. It is intentionally separate from the universal model.

## Persistence

- `boarding:v1:settings`: language pair, offline preference, history preference, speech consent.
- `boarding:v1:history`: last 20 results if history is enabled.
- `boarding:v1:saved`: up to 100 saved results.
- `boarding:v1:cards`: up to 50 travel cards.
- `boarding:portable-ready`: model setup marker; actual cache contents are also checked.
- `boarding-shell-<content hash>`: app HTML, CSS, JavaScript, fonts, icons, and manifest.
- `boarding-runtime-v1`: lazily downloaded WASM runtime assets.
- Transformers.js cache: downloaded model files.

Storage failures are surfaced. JSON imports validate shape, language codes, field types, length caps, and total size. Imports merge without overwriting existing cards. No sync or cross-device account is implied.

## Updates

Each production build hashes shell contents, emits a new service worker, and precaches a complete shell atomically. Activation removes only older Boarding shell caches and claims clients. Navigation tries the current online document with a 3.5-second timeout, then falls back to the complete cached shell. This avoids serving an old version indefinitely while keeping offline reload reliable. Cached navigation responses are reconstructed to remove redirect metadata, because some static hosts redirect index.html to the root URL. Model and user data caches survive app updates. If browser storage is evicted, the app reports the missing pack rather than treating a localStorage marker as proof.

## Source organization

- `src/App.tsx`: shared state, translation UI, navigation, speech flow, dialogs.
- `src/Phrasebook.tsx`: searchable/filterable offline phrases.
- `src/TravelKit.tsx`: saved translations, cards, import/export.
- `src/OfflineCenter.tsx`: device readiness and pack downloads.
- `src/lib/translation.ts`: engine selection and online provider adapter.
- `src/lib/portable.ts`, `translation.worker.ts`: local model lifecycle and inference.
- `src/lib/storage.ts`: local data validation and backup format.
- `src/data/phrases.ts`: complete four-language phrasebook.
- `scripts/build-sw.mjs`: production offline shell generation.
