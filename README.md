# Boarding

**Your words, wherever you go.** A working, free travel translator for English, Chinese, Japanese, and Korean, with offline phrases and a personal travel kit.

Live product: **https://boarding-travel.jamesbonds520.chatgpt.site**

No account, no API key, no subscription, no payment integration. The interface is in English; translations use the selected language.

## What works

- Text translation between all four languages, with a visible source label on every result.
- Online translation through MyMemory's free public API; no hidden server or demo responses.
- On-device translation through the browser Translator API, when supported and downloaded.
- An optional **~650 MB universal AI pack** (quantized M2M100) that runs locally in a Web Worker.
- **70 offline travel phrases** in all 12 language directions: flights, airports, food, transport, hotels, essentials, and help.
- Browser speech input, device read-aloud, quick language swapping, turn-by-turn replies, and large-text show cards.
- Saved translations, recent history, travel cards with local-language addresses, and JSON backup import/export.
- Installable PWA with a versioned offline app shell and locally hosted fonts.
- Per-device offline readiness check and an Offline only setting that prevents online translation and disables microphone input.
- Responsive desktop and mobile UI, keyboard access, focus-managed dialogs, accessible labels, and reduced-motion support.

## Be clear about offline support

| Feature | Offline behavior |
| --- | --- |
| App and 70 phrases | Available after the published app finishes caching |
| Saved translations and travel cards | Available on the same device/browser after caching |
| New free-form text | Needs a downloaded browser AI pack or universal pack |
| Browser AI pack | Supported desktop browsers; **not most mobile browsers** |
| Universal AI pack | WASM-capable browsers with sufficient memory; best on a computer |
| Voice input | Browser speech recognition; may send audio online; **not offline speech recognition** |
| Read aloud | Works offline only if a suitable local device voice is installed |

This is **turn-by-turn translation, not simultaneous interpretation**. The universal model is an older general translation model: it can mistranslate context and may take seconds or longer per sentence. No universal latency or accuracy guarantee is made. Confirm names, numbers, allergies, and important instructions with the other person.

MyMemory's anonymous free tier is approximately **5,000 characters/day per IP**, shared by users on the same network. The app handles quota, timeouts, and failures explicitly. Providers and model downloads may be unavailable in some regions, including mainland China; this launch does not claim verified China connectivity.

## Run locally

Requirements: **Node.js 22+**, npm, a modern browser.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No `.env` file is needed. The checked-in `.npmrc` skips unused native CUDA binaries on Linux; inference runs in the browser. The offline service worker is enabled in production builds, not the development server.

To test the complete PWA locally:

```sh
npm run build
npm run preview
```

The build copies the required ONNX Runtime files from the installed dependency into `public/runtime/` before bundling. Those generated binaries, model downloads, and build output are not committed.

## Quality checks

```sh
npm run check
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm audit
```

The default desktop end-to-end project uses installed Google Chrome (`channel: 'chrome'`); remove that setting in `playwright.config.ts` if using Playwright's bundled Chromium instead. Mobile checks use WebKit with an iPhone viewport. These are automated browser tests, not certification on every physical device.

See [Verification](docs/VERIFICATION.md) for actual checks, and [Architecture](docs/ARCHITECTURE.md) for data flow and storage.

## Deploy for free

This is a static site. Any HTTPS static host that serves JavaScript and WebAssembly can host `dist/`. Service workers require HTTPS (except localhost).

```sh
npm ci
npm run build
# Publish the contents of dist/
```

No backend, database, authentication provider, or secret is required. Preserve the paths `/sw.js`, `/runtime/`, and `/assets/`. The app uses hash routes, so no SPA rewrite rule is required. The build includes a ~22 MB WASM asset; confirm your host's individual file-size limit. The model weights are downloaded from Hugging Face only when the user chooses to install the pack.

The checked-in `.openai/hosting.json` identifies this particular Sites deployment. Forks should remove it or replace the project ID with their own Site identity. It contains no credential. Deployment-specific credentials must never be committed.

The GitHub Actions workflow runs tests and a production build on pushes and pull requests. It does not enable a paid service or deploy to an unrelated account.

## Privacy

Boarding has no accounts, telemetry, analytics, or advertising trackers. App state is stored in this browser. Hosting providers may keep normal access logs.

- Offline phrases, saved results, travel cards, and local model inference stay on device.
- Online translation sends submitted text and the client's IP directly to MyMemory.
- Browser voice input may send audio to the browser vendor. The app asks before enabling it.
- Non-local read-aloud voices may use their vendor's network service; Offline only permits local voices only.
- Installing the optional model contacts Hugging Face. The text itself is not sent there.
- Backups contain the user's saved text and cards. Treat backup files as personal data.

See [Privacy](docs/PRIVACY.md) and the in-app Help & privacy dialog.

## License and credits

Application code and phrase data: MIT. DM Sans and Fraunces fonts: SIL Open Font License, shipped by Fontsource. Icons: Lucide (ISC). Transformers.js: Apache-2.0. ONNX Runtime: MIT. M2M100 model: MIT (Meta), with ONNX conversion by Xenova. Model weights are not bundled into the source repo.

The phrasebook is authored for this product and has not undergone professional native-speaker or medical review. See [Third-party notices](docs/THIRD_PARTY_NOTICES.md).
