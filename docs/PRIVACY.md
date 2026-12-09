# Privacy and data handling

Boarding is a free, static, browser-first application. It does not create an account or maintain an application database. No analytics or advertising scripts are included.

## Data on this device

Preferences, up to 20 recent translations, saved translations, and travel cards are stored in browser localStorage. Models and app assets use browser Cache Storage. These stores are not encrypted separately from the device. Anyone using the same browser profile may be able to read them. Do not save passport numbers, payment details, or other sensitive information.

Turn off history to clear recent results and stop recording new ones. Remove saved items individually. Use your browser's site-data controls to clear all Boarding data. Export a backup first if you want to keep your kit. Exported JSON files contain the actual saved text and card details.

## Data sent to providers

- **MyMemory / Translated:** Online translation sends submitted text, the chosen language pair, and the client's IP address directly to `api.mymemory.translated.net`. MyMemory GET does not intentionally contribute entries using its separate SET endpoint. Provider logging and retention are governed by its own policy: https://mymemory.translated.net/doc/en/privacy.php
- **Browser speech provider:** Voice input may send microphone audio to a browser-vendor speech service. Boarding asks for acknowledgement before starting browser microphone permission. Boarding does not record or upload audio itself.
- **Device voice provider:** Read-aloud uses Speech Synthesis. A non-local voice can rely on a network service. Offline only prevents use of non-local voices.
- **Hugging Face:** Installing the optional model downloads public files. The provider receives ordinary download requests and IP metadata. Translation text is processed locally. Policy: https://huggingface.co/privacy
- **Site hosting:** HTTPS hosting infrastructure may retain normal access logs. The application does not control infrastructure-level retention.

## Offline only

This preference prevents new text from being sent to the online translation provider and disables microphone input. Phrasebook and saved-text operations are local. Previously downloaded AI models run locally. Downloading a model still requires a network connection and an explicit download action.

## Limitations

No formal security audit, regulated-data compliance certification, or professional translation certification is claimed. The product is intended for ordinary travel communication. Use qualified interpretation for medical, legal, or other high-stakes situations.
