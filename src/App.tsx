import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, AudioLines, Bookmark, BookOpen, Check, CheckCheck, ChevronRight, CircleHelp, Clock3, Coffee, Download, Globe2, Heart, History, Languages, Luggage, MapPin, MessageCircle, Mic, Plane, Send, Settings2, ShieldCheck, Sparkles, Square, Trash2, Volume2, Wifi, WifiOff, X, Smartphone, ExternalLink } from 'lucide-react';
import { LANGUAGES, LANG_CODES, PHRASES, type Lang } from './data/phrases';
import { getSettings, getHistory, getSaved, getCards, writeStore, type Settings, type Translation, type TravelCard } from './lib/storage';
import { translate, type SpeechRecognitionLike } from './lib/translation';
import { speak } from './lib/speech';
import { Badge, LanguageSelect, Logo, Modal, PrivacyNote, ResultActions, Spinner } from './components';
import Phrasebook, { phraseResult } from './Phrasebook';
import TravelKit from './TravelKit';
import OfflineCenter from './OfflineCenter';
type Page = 'translate' | 'phrases' | 'kit' | 'offline';
const NAV = [{ id: 'translate', name: 'Translate', icon: Languages }, { id: 'phrases', name: 'Phrasebook', icon: BookOpen }, { id: 'kit', name: 'My travel kit', icon: Luggage }, { id: 'offline', name: 'Offline center', icon: WifiOff }] as const;
const fromHash = (): Page => NAV.some(n => n.id === location.hash.slice(1)) ? location.hash.slice(1) as Page : 'translate';
const sameTranslation = (a: Translation, b: Translation) => a.source === b.source && a.from === b.from && a.to === b.to;
export default function App() {
  const [page, setPage] = useState<Page>(fromHash);
  const [settings, setSettings] = useState<Settings>(getSettings);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [history, setHistory] = useState<Translation[]>(getHistory);
  const [saved, setSaved] = useState<Translation[]>(getSaved);
  const [cards, setCards] = useState<TravelCard[]>(getCards);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<Translation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [shellReady, setShellReady] = useState(false);
  const [modal, setModal] = useState<'settings' | 'about' | 'install' | 'voice' | 'clear' | null>(null);
  const [showing, setShowing] = useState<Translation | null>(null);
  const [toast, setToast] = useState('');
  const [listening, setListening] = useState(false);
  const [voicesReady, setVoicesReady] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const request = useRef<AbortController | null>(null);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const voiceDirection = useRef<{ from: Lang; to: Lang }>({ from: settings.from, to: settings.to });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = (message: string) => { clearTimeout(toastTimer.current); setToast(message); toastTimer.current = setTimeout(() => setToast(''), 6000); };
  const persist = (key: string, value: unknown) => { if (!writeStore(key, value)) notify('Browser storage is full or unavailable. This change will not survive a reload. Export your travel kit.'); };
  const updateSettings = (update: Partial<Settings>) => setSettings(old => { const next = { ...old, ...update }; persist('settings', next); return next; });
  const updateSaved = (items: Translation[]) => { setSaved(items); persist('saved', items); };
  const updateCards = (items: TravelCard[]) => { setCards(items); persist('cards', items); };
  const isSaved = (r: Translation) => saved.some(s => sameTranslation(s, r));
  const toggleSave = (r: Translation) => {
    if (isSaved(r)) { updateSaved(saved.filter(s => !sameTranslation(s, r))); notify('Removed from your travel kit.'); }
    else if (saved.length >= 100) notify('Your kit holds 100 translations. Remove one to make room.');
    else { updateSaved([r, ...saved]); notify('Saved to your travel kit. Available offline.'); }
  };
  const navigate = (next: Page) => { location.hash = next; setPage(next); };
  useEffect(() => {
    const hash = () => setPage(fromHash());
    const connection = () => setOnline(navigator.onLine);
    const prompt = (event: Event) => { event.preventDefault(); setInstallPrompt(event); };
    const voices = () => setVoicesReady(!!window.speechSynthesis?.getVoices().length);
    window.addEventListener('hashchange', hash); window.addEventListener('online', connection); window.addEventListener('offline', connection); window.addEventListener('beforeinstallprompt', prompt);
    window.speechSynthesis?.addEventListener('voiceschanged', voices); voices();
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js').then(async () => { await navigator.serviceWorker.ready; const names = await caches.keys(); setShellReady(names.some(n => n.startsWith('boarding-shell-'))); }).catch(() => setShellReady(false));
    }
    return () => { window.removeEventListener('hashchange', hash); window.removeEventListener('online', connection); window.removeEventListener('offline', connection); window.removeEventListener('beforeinstallprompt', prompt); window.speechSynthesis?.removeEventListener('voiceschanged', voices); recognition.current?.abort(); request.current?.abort(); clearTimeout(toastTimer.current); };
  }, []);
  useEffect(() => { window.scrollTo({ top: 0 }); recognition.current?.abort(); request.current?.abort(); setBusy(false); setListening(false); }, [page]);
  useEffect(() => { if (settings.offlineOnly) { recognition.current?.abort(); request.current?.abort(); setBusy(false); setListening(false); window.speechSynthesis?.cancel(); } }, [settings.offlineOnly]);
  const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); notify('Copied to clipboard.'); } catch { notify('Clipboard is unavailable. Open the large-text card and select the text to copy it.'); } };
  const play = (r: Translation) => { void speak(r.target, r.to, settings.offlineOnly).catch(e => notify(e.message)); };
  const doTranslate = async (text = input, from = settings.from, to = settings.to) => {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setError(''); setBusy(true); setResult(null);
    try {
      const r = await translate(text, from, to, settingsRef.current.offlineOnly, controller.signal);
      if (controller.signal.aborted) return;
      setResult(r);
      if (settingsRef.current.rememberHistory) setHistory(old => { const next = [r, ...old.filter(h => !sameTranslation(h, r))].slice(0, 20); persist('history', next); return next; });
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.'); }
    finally { if (request.current === controller) setBusy(false); }
  };
  const changeLanguage = (which: 'from' | 'to', value: Lang) => {
    if (which === 'from') updateSettings({ from: value, to: value === settings.to ? settings.from : settings.to });
    else updateSettings({ to: value, from: value === settings.from ? settings.to : settings.from });
    setResult(null); setError('');
  };
  const swap = () => { updateSettings({ from: settings.to, to: settings.from }); setInput(result?.target ?? ''); setResult(null); setError(''); };
  const startVoice = (from: Lang, to: Lang) => {
    if (settings.offlineOnly || !online) { notify('Voice input needs an online speech service in this version. Type a message or choose an offline phrase.'); return; }
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) { notify('Voice input is not supported in this browser. Type your message, or try Chrome or Safari.'); return; }
    if (!settings.voiceConsent) { voiceDirection.current = { from, to }; setModal('voice'); return; }
    beginVoice(from, to);
  };
  const beginVoice = (from: Lang, to: Lang) => {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) return;
    recognition.current?.abort();
    window.speechSynthesis?.cancel();
    const instance = new Recognition(); recognition.current = instance;
    instance.lang = LANGUAGES[from].locale; instance.interimResults = true; instance.continuous = false;
    updateSettings({ from, to }); setInput(''); setResult(null); setError(''); setListening(true);
    let submitted = false;
    instance.onresult = event => {
      if (recognition.current !== instance) return;
      const text = Array.from(event.results).map(r => r[0].transcript).join(' ');
      setInput(text.slice(0, 500));
      if (Array.from(event.results).some(r => r.isFinal) && !submitted) { submitted = true; setListening(false); void doTranslate(text.slice(0, 500), from, to); }
    };
    instance.onerror = e => { if (recognition.current !== instance) return; setListening(false); setError(e.error === 'not-allowed' ? 'Microphone access was denied. Allow it in your browser’s site settings, or type instead.' : e.error === 'no-speech' ? 'No speech was detected. Try again closer to your microphone.' : e.error === 'aborted' ? '' : 'Voice input could not connect. Check your connection or type your message.'); };
    instance.onend = () => { if (recognition.current === instance) setListening(false); };
    try { instance.start(); } catch { setListening(false); setError('Could not start the microphone. Please try again.'); }
  };
  const install = async () => { if (installPrompt) { await installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); } else setModal('install'); };
  const phraseActions = { onSave: toggleSave, onShow: setShowing, onSpeak: play };
  return <div className="app-shell"><a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar"><button className="brand-button" aria-label="Boarding home" onClick={() => navigate('translate')}><Logo/></button><div className="sidebar-caption">YOUR WORDS. EVERYWHERE.</div>
      <nav aria-label="Main navigation">{NAV.map(n => { const Icon = n.icon; return <button key={n.id} aria-label={n.name} className={`nav-item ${page === n.id ? 'active' : ''}`} aria-current={page === n.id ? 'page' : undefined} onClick={() => navigate(n.id)}><Icon size={20}/><span>{n.name}</span>{n.id === 'kit' && saved.length > 0 && <span className="nav-count">{saved.length}</span>}</button>; })}</nav>
      <div className="sidebar-trip"><div className="trip-icon"><Plane size={20}/></div><span className="eyebrow">NEXT STOP</span><strong>{LANGUAGES[settings.to].country}</strong><button onClick={() => navigate('kit')} className="text-button">Make it your trip <ChevronRight size={14}/></button><div className="ticket-dash"/><div className="mini-languages"><span>Hello</span><span>你好</span><span>こんにちは</span><span>안녕</span></div></div>
      <div className="sidebar-bottom"><button className="nav-item" onClick={() => setModal('settings')}><Settings2 size={18}/><span>Preferences</span></button><button className="nav-item" onClick={() => setModal('about')}><CircleHelp size={18}/><span>Help & privacy</span></button><div className="made-for">Made for the moments in between.</div></div>
    </aside>
    <div className="main-shell"><header className="topbar"><div className="mobile-brand"><Logo small/></div><div className="breadcrumb">Your travel companion<span>/</span><strong>{NAV.find(n => n.id === page)?.name}</strong></div><div className="topbar-actions"><button className="connection-status" onClick={() => navigate('offline')}>{online ? <Wifi size={15}/> : <WifiOff size={15}/>}<span>{online ? 'You’re connected' : 'You’re offline'}</span></button><span className="topbar-divider"/><button className="button light small-button install-button" onClick={install}><Download size={16}/><span>Install app</span></button><button className="mobile-settings icon-button" aria-label="Preferences" onClick={() => setModal('settings')}><Settings2 size={19}/></button></div></header>
    <main id="main-content" tabIndex={-1}>
    {page === 'translate' && <div className="page-content translate-page"><section className="welcome"><div><div className="hello-line"><span className="tiny-spark"><Sparkles size={14}/></span> A WORLD OF CONVERSATIONS AWAITS</div><h1>A little less lost.<br/><em>A lot more understood.</em></h1><p>From your first hello to your next adventure.<br className="mobile-only"/> We’ll help you find the words.</p></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hello-bubble bubble-ja">こんにちは<span>Hello, world.</span></div><div className="hello-bubble bubble-ko">안녕하세요</div><div className="hero-plane"><Plane size={47} strokeWidth={1.3}/></div><div className="art-star star-one">✦</div><div className="art-star star-two">✧</div><div className="art-dot"/></div></section>
      <div className="workspace-grid"><div className="translator-column"><section className="translator panel" aria-label="Travel translator"><div className="translator-top"><span className="translator-label"><Languages size={18}/>Let’s talk</span><Badge tone={settings.offlineOnly ? 'green' : 'purple'}>{settings.offlineOnly ? <WifiOff size={12}/> : <Sparkles size={12}/>} {settings.offlineOnly ? 'Offline only' : 'Smart translation'}</Badge></div><div className="language-bar"><LanguageSelect label="I speak" value={settings.from} onChange={v => changeLanguage('from', v)} disabled={busy || listening}/><button className="swap-button" aria-label="Swap languages" onClick={swap} disabled={busy || listening}><ArrowLeftRight size={18}/></button><LanguageSelect label="Translate into" value={settings.to} onChange={v => changeLanguage('to', v)} disabled={busy || listening}/></div>
      <div className={`input-area ${listening ? 'listening' : ''}`}><label className="sr-only" htmlFor="message">Your message</label><textarea ref={inputRef} id="message" placeholder="What would you like to say?" maxLength={500} value={input} disabled={busy} onChange={e => { setInput(e.target.value); setResult(null); setError(''); }} onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (!busy && !listening) void doTranslate(); } }}/><div className="input-meta"><span>{listening ? <><span className="recording-dot"/>Listening… speak a short sentence.</> : 'Type a message, or use your microphone.'}</span><span>{input.length}/500</span></div></div>
      <div className="translate-controls"><button className={`button secondary mic-button ${listening ? 'recording' : ''}`} disabled={busy} onClick={() => listening ? recognition.current?.stop() : startVoice(settings.from, settings.to)}>{listening ? <Square size={17}/> : <Mic size={18}/>}<span>{listening ? 'Stop listening' : 'Speak'}</span></button>{busy ? <button className="button primary" onClick={() => { request.current?.abort(); setBusy(false); }}><Spinner/>Cancel</button> : <button className="button primary translate-button" disabled={!input.trim() || listening} onClick={() => void doTranslate()}><span>Translate</span><Sparkles size={17}/></button>}</div>
      <div className="translation-disclosure"><ShieldCheck size={13}/><p>{settings.offlineOnly ? 'Offline only is on. New messages need a downloaded AI pack.' : 'Travel phrases stay on your device. Other text may be sent to MyMemory for free online translation.'} <button onClick={() => setModal('about')}>How it works</button></p></div>
      {error && <div className="translation-error" role="alert"><p>{error}</p><button className="text-button" onClick={() => navigate('phrases')}>Open offline phrasebook</button></div>}
      <div className={`output-area ${result ? 'has-result' : ''}`} aria-live="polite" aria-busy={busy}>{busy ? <div className="output-empty"><span className="output-icon"><Spinner/></span><h3>Finding the right words…</h3><p>On-device AI can take longer on some devices.</p></div> : result ? <><div className="section-title"><span className="eyebrow">{LANGUAGES[result.to].name}</span><Badge tone={result.engine.startsWith('Online') ? 'neutral' : 'green'}>{result.engine.startsWith('Online') ? <Globe2 size={12}/> : <ShieldCheck size={12}/>} {result.engine}</Badge></div><p className="translated-text" lang={result.to}>{result.target}</p>{result.pronunciation && <p className="pronunciation">{result.pronunciation}</p>}<p className="result-note">AI and phrase translations can miss context. Confirm important details.{result.ms != null && <span>{result.ms < 100 ? 'Instant' : `${(result.ms / 1000).toFixed(1)}s`}</span>}</p><ResultActions result={result} saved={isSaved(result)} {...phraseActions} onCopy={copy}/><button className="reply-button" onClick={() => { updateSettings({ from: result.to, to: result.from }); setInput(''); setResult(null); inputRef.current?.focus(); }}><MessageCircle size={15}/>Let them reply in {LANGUAGES[result.to].name}</button></> : <div className="output-empty"><span className="output-icon"><MessageCircle size={23} strokeWidth={1.6}/></span><h3>Your words, a little further.</h3><p>Your translation will appear here.</p></div>}</div>
      </section><div className="try-row"><span>TRY SAYING</span>{[{ text: 'A little water', id: 'phrase-13' }, { text: 'Find my gate', id: 'phrase-23' }, { text: 'Something vegetarian', id: 'phrase-35' }].map(p => <button key={p.id} disabled={busy || listening} onClick={() => { const r = phraseResult(p.id, settings.from, settings.to); setInput(r.source); void doTranslate(r.source); }}>{p.text}</button>)}</div>
      </div><aside className="travel-aside"><section className="ready-card"><div className="section-title"><span className="ready-icon"><Plane size={23}/></span><Badge>BEFORE YOU GO</Badge></div><h2>No signal?<br/>Still connected.</h2><p>Your phrasebook and saved words can travel offline with you.</p><div className="ready-status"><span className={`status-check ${shellReady ? 'yes' : ''}`}>{shellReady ? <Check size={13}/> : <Download size={13}/>}</span><span>{shellReady ? `${PHRASES.length} travel phrases ready` : 'Preparing offline phrasebook'}</span></div><button className="button white full" onClick={() => navigate('offline')}>Check offline readiness<ChevronRight size={16}/></button><span className="card-footnote">New translations need a pack or internet.</span></section>
      <section className="pocket-card"><div className="pocket-heading"><span className="pocket-icon"><Heart size={18}/></span><h3>A little local goes a long way.</h3></div><p>A simple “thank you” can make someone’s day.</p><div className="daily-word"><span lang={settings.to}>{PHRASES[1].text[settings.to]}</span><small>{PHRASES[1].pronunciation?.[settings.to] ?? 'Thank you'}</small></div><button className="text-button" onClick={() => play(phraseResult('phrase-2', settings.from, settings.to))}><Volume2 size={15}/>Hear it in {LANGUAGES[settings.to].name}</button></section>
      </aside></div>
      <section className="recent-section"><div className="section-title"><h2><History size={18}/>Recent conversations</h2>{history.length > 0 && <button className="text-button muted" onClick={() => setModal('clear')}>Clear history</button>}</div>{history.length ? <div className="recent-list">{history.slice(0, 4).map(r => <div className="recent-item" key={r.id}><span className="recent-language">{LANGUAGES[r.to].short}</span><button className="recent-text" disabled={busy || listening} onClick={() => { setInput(r.source); updateSettings({ from: r.from, to: r.to }); setResult(r); inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}><span lang={r.from}>{r.source}</span><small lang={r.to}>{r.target}</small></button><button className={`icon-button ${isSaved(r) ? 'is-saved' : ''}`} aria-label={`${isSaved(r) ? 'Unsave' : 'Save'} recent translation`} onClick={() => toggleSave(r)}><Bookmark size={17} fill={isSaved(r) ? 'currentColor' : 'none'}/></button></div>)}</div> : <div className="recent-empty"><MessageCircle size={20}/><p>{settings.rememberHistory ? 'Your conversations will land here. Only on this device.' : 'Conversation history is turned off in Preferences.'}</p></div>}</section>
      <div className="bottom-caption"><PrivacyNote/><span>EN <span>·</span> 中文 <span>·</span> 日本語 <span>·</span> 한국어</span></div>
    </div>}
    {page === 'phrases' && <Phrasebook from={settings.from} to={settings.to} onToChange={v => changeLanguage('to', v)} {...phraseActions} isSaved={isSaved}/>}
    {page === 'kit' && <TravelKit saved={saved} cards={cards} onCardsChange={updateCards} onSavedChange={updateSaved} {...phraseActions} onCopy={copy} notify={notify} destination={settings.to} onDestinationChange={v => changeLanguage('to', v)} onBrowse={() => navigate('phrases')}/>}
    {page === 'offline' && <OfflineCenter shellReady={shellReady} savedCount={saved.length} from={settings.from} to={settings.to} offlineOnly={settings.offlineOnly} onOfflineChange={v => updateSettings({ offlineOnly: v })} notify={notify} onInstall={install}/>}
    </main><footer className="site-footer"><span>Boarding. Bring your curiosity.</span><div><button onClick={() => setModal('about')}>Privacy & help</button><a href="https://github.com/Jameslovecs/boarding" target="_blank" rel="noreferrer">Open source <ExternalLink size={12}/></a><span>Free to explore</span></div></footer></div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{NAV.map(n => { const Icon = n.icon; return <button key={n.id} onClick={() => navigate(n.id)} className={page === n.id ? 'active' : ''} aria-current={page === n.id ? 'page' : undefined}><Icon size={21}/><span>{n.id === 'kit' ? 'Travel kit' : n.id === 'offline' ? 'Offline' : n.name}</span></button>; })}</nav>
    {toast && <div className="toast" role="status"><Check size={17}/><span>{toast}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast('')}><X size={16}/></button></div>}
    {showing && <Modal title="Show this to the other person" className="show-card" onClose={() => setShowing(null)}><div className="show-language">{LANGUAGES[showing.to].name} · {LANGUAGES[showing.to].native}</div><div className="large-translation" lang={showing.to}>{showing.target}</div>{showing.pronunciation && <p className="pronunciation">{showing.pronunciation}</p>}<p className="show-source" lang={showing.from}>{showing.source}</p><div className="modal-actions"><button className="button primary" onClick={() => play(showing)}><Volume2 size={17}/>Read aloud</button><button className="button secondary" onClick={() => copy(showing.target)}>Copy text</button></div></Modal>}
    {modal === 'settings' && <Modal title="Make yourself at home" onClose={() => setModal(null)}><div className="settings-list"><div className="setting-row"><div><strong>Offline only</strong><p>Use phrases, saved translations, and downloaded AI. Online translation and microphone input stay off.</p></div><button role="switch" aria-label="Offline only" aria-checked={settings.offlineOnly} className={`switch ${settings.offlineOnly ? 'on' : ''}`} onClick={() => updateSettings({ offlineOnly: !settings.offlineOnly })}><span/></button></div><div className="setting-row"><div><strong>Remember recent conversations</strong><p>Keep your last 20 translations on this device. Turning this off also clears existing history.</p></div><button role="switch" aria-label="Remember recent conversations" aria-checked={settings.rememberHistory} className={`switch ${settings.rememberHistory ? 'on' : ''}`} onClick={() => { updateSettings({ rememberHistory: !settings.rememberHistory }); if (settings.rememberHistory) { setHistory([]); persist('history', []); } }}><span/></button></div><div className="setting-row"><div><strong>Microphone permission reminder</strong><p>Voice input uses your browser’s speech service, which may process audio online.</p></div><button className="button light small-button" onClick={() => { updateSettings({ voiceConsent: false }); notify('You will be asked before using voice input again.'); }}>Reset</button></div></div><p className="fine-print">All settings apply only to this browser. No account is required.</p></Modal>}
    {modal === 'about' && <Modal title="A few things worth knowing" className="help-modal" onClose={() => setModal(null)}><div className="help-section"><h3>How translation works</h3><p>Boarding first checks its offline phrasebook and your saved or recent translations. It then uses a ready browser AI pack or downloaded universal pack. If neither is ready, it sends your message to MyMemory when connected and Offline only is off.</p><p>Translation starts only when you press Translate, choose a sample, or finish a voice message. Each result labels its source. New text is not guaranteed to work offline without an AI pack.</p></div><div className="help-section"><h3>Free, with no account</h3><p>There is no payment, subscription, or sign-up. The free MyMemory service has a shared limit of approximately 5,000 characters per day per IP address. Availability and quality can vary. On-device translation and the phrasebook do not use that quota.</p></div><div className="help-section"><h3>Your privacy</h3><p>Your travel cards, saved phrases, preferences, and recent history stay in browser storage. Boarding has no account database, analytics, or advertising trackers. Hosting providers may keep ordinary access logs.</p><p>Online translation sends your text and IP address directly to MyMemory. Voice input may send audio to your browser vendor’s speech service. Read aloud uses device voices; some voices need online processing. Optional AI downloads connect to Hugging Face. Do not submit sensitive information to online services.</p><p><a href="https://mymemory.translated.net/doc/en/privacy.php" target="_blank" rel="noreferrer">MyMemory privacy policy</a> · <a href="https://huggingface.co/privacy" target="_blank" rel="noreferrer">Hugging Face privacy policy</a></p></div><div className="help-section"><h3>Before your flight</h3><p>Visit Offline center, download what you need, and test in airplane mode. Add Boarding to your home screen. Export your travel kit as a backup. Clearing site data removes saved items and model downloads.</p></div><div className="help-section"><h3>Designed for everyday travel</h3><p>This is turn-by-turn translation, not simultaneous interpretation. AI can make mistakes, and the universal model can be slow. Confirm names, numbers, allergies, and important instructions with the other person. For an emergency, seek help from staff or local emergency services.</p></div><a className="button secondary full" href="https://github.com/Jameslovecs/boarding/issues" target="_blank" rel="noreferrer">Report an issue on GitHub <ExternalLink size={16}/></a></Modal>}
    {modal === 'install' && <Modal title="Take Boarding with you" onClose={() => setModal(null)}><div className="install-illustration"><Logo/></div><p>Keep your travel companion one tap away. Install while connected, then check Offline center before you leave.</p><div className="install-step"><Smartphone size={24}/><div><h3>iPhone or iPad</h3><p>Open this link in Safari. Tap Share, then Add to Home Screen.</p></div></div><div className="install-step"><Globe2 size={24}/><div><h3>Android or desktop</h3><p>Open in Chrome or Edge. In the browser menu, choose Install app or Add to Home screen. On desktop, look for the install icon in the address bar.</p></div></div><p className="fine-print">If you are using an in-app browser, open the link in your regular browser first.</p></Modal>}
    {modal === 'voice' && <Modal title="Before you turn on the microphone" onClose={() => setModal(null)}><div className="voice-intro"><Mic size={32}/></div><p>Your browser handles speech recognition and may send audio to its online speech service. Boarding does not store your audio. The recognized text follows your translation settings.</p><p>You can always type or use the offline phrasebook instead.</p><div className="modal-actions"><button className="button secondary" onClick={() => setModal(null)}>Type instead</button><button className="button primary" onClick={() => { updateSettings({ voiceConsent: true }); setModal(null); beginVoice(voiceDirection.current.from, voiceDirection.current.to); }}><Mic size={17}/>Continue with voice</button></div></Modal>}
    {modal === 'clear' && <Modal title="Clear recent conversations?" onClose={() => setModal(null)}><p>This removes your recent history from this device. Your saved translations and travel cards will stay in your kit.</p><div className="modal-actions"><button className="button secondary" onClick={() => setModal(null)}>Keep history</button><button className="button destructive" onClick={() => { setHistory([]); persist('history', []); setModal(null); notify('Recent conversations cleared.'); }}>Clear history</button></div></Modal>}
  </div>;
}
