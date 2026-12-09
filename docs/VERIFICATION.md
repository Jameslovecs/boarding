# Release verification

## Automated checks

- TypeScript production check and Vite production build pass.
- 13 unit/integration tests pass, including all **70 × 12 = 840** offline phrase direction combinations without a network call.
- 20 end-to-end browser checks pass across desktop Google Chrome and mobile-sized WebKit.
- Coverage includes translation, result labels, saving, large-text display, reply language switching, phrase search/filtering, travel-card CRUD and persistence, real service-worker offline reload, provider quota failures, cached translation reuse, responsive overflow, backup import/export/deduplication, Offline only controls, and XSS-safe rendering of imported data.
- A separate large-model integration test passed in a fresh persistent Chrome profile: download, disconnect the network, reload, then translate unseen text into Chinese, Korean, and Japanese using the universal model.
- `npm audit` reports zero known vulnerabilities at the time of verification.

The large-model integration check is separate and opt-in because it downloads about 650 MB:

```sh
BOARDING_MODEL_QA=1 npx playwright test tests/e2e/model.spec.ts --project=desktop --workers=1
```

## Manual checks

- A real MyMemory response was requested through the visible product for “My flight leaves at nine tomorrow morning.” The UI displayed a Japanese translation and the correct online source label.
- The universal M2M100 model was downloaded in a real Chrome browser, survived a page reload, and generated a new Japanese translation with Online translation disabled.
- Desktop and 390 px mobile layouts were visually inspected, including a completed translation.
- The public HTTPS deployment passed offline reload in Chrome and mobile WebKit, and a fresh download → disconnect → reload → unseen-text test using the universal model. A host redirect issue discovered during these tests was corrected in the service worker.
- Native browser language packs were installed successfully in both directions using separate click actions. English→Chinese returned a new sentence in about 0.6 seconds, and Korean→English in about 0.4 seconds on the test Mac. These are individual observations, not a benchmark or device-wide guarantee.

## Important limitations

- Private browsing can refuse large cache entries even when an initial storage estimate looks sufficient. Boarding verifies the actual model cache after setup and reports an incomplete download rather than claiming offline readiness.
- Model execution being functional is not proof of translation accuracy. The universal model produced an imperfect rendering of an ambiguous “left my jacket” sentence; its limitation is disclosed in the UI.
- No claim of simultaneous speech interpretation or consistent sub-second latency is made.
- Browser microphone recognition and read-aloud depend on browser permissions and installed device voices. No live human microphone recording has been certified across devices.
- WebKit mobile emulation is not a physical iPhone or Android device test.
- No mainland-China network test, real aircraft test, professional native-speaker phrase review, or accessibility certification has been performed.
- No billing, subscriptions, native app-store binaries, account sync, analytics, or paid service has been enabled.
