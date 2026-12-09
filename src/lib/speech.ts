import { LANGUAGES, type Lang } from '../data/phrases';
export function speak(text: string, lang: Lang, localOnly = false): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) { reject(new Error('Read aloud is not available in this browser. Use the large-text card instead.')); return; }
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const matches = voices.filter(v => v.lang.split('-')[0] === lang);
    const voice = matches.find(v => v.localService) ?? matches[0];
    if (!voice) { reject(new Error(`No ${LANGUAGES[lang].name} voice is installed. Add one in your device’s speech settings, or show the large-text card.`)); return; }
    if ((!navigator.onLine || localOnly) && !voice.localService) { reject(new Error('This voice needs internet. Install a local voice in your device’s speech settings before traveling.')); return; }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGES[lang].locale;
    utterance.voice = voice;
    utterance.rate = 0.85;
    utterance.onend = () => resolve();
    utterance.onerror = e => e.error === 'interrupted' || e.error === 'canceled' ? resolve() : reject(new Error('Audio playback could not start. Try again or show the large-text card.'));
    window.speechSynthesis.speak(utterance);
  });
}
