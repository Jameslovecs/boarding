import { useEffect, useState } from 'react';
import { WifiOff, Download, Check, Cpu, Globe2, HardDrive, Trash2, ExternalLink, Smartphone, Plane, ShieldCheck, Square, RefreshCw, Volume2 } from 'lucide-react';
import { PHRASES, LANGUAGES, type Lang } from './data/phrases';
import { nativeAvailability, prepareNative } from './lib/translation';
import { downloadPortable, portableInstalled, removePortable, cancelPortable, getPackProgress, subscribePackProgress, type PackProgress } from './lib/portable';
import { Badge, CheckItem, Spinner } from './components';
type Props = { shellReady: boolean; savedCount: number; from: Lang; to: Lang; offlineOnly: boolean; onOfflineChange: (v: boolean) => void; notify: (m: string) => void; onInstall: () => void; };
export default function OfflineCenter({ shellReady, savedCount, from, to, offlineOnly, onOfflineChange, notify, onInstall }: Props) {
  const [native, setNative] = useState('checking');
  const [nativeBusy, setNativeBusy] = useState<'forward' | 'reverse' | null>(null);
  const [nativeForward, setNativeForward] = useState('checking');
  const [nativeReverse, setNativeReverse] = useState('checking');
  const [nativeProgress, setNativeProgress] = useState(0);
  const [universal, setUniversal] = useState(false);
  const [progress, setProgress] = useState<PackProgress | null>(getPackProgress);
  const [error, setError] = useState('');
  const [storage, setStorage] = useState('');
  const [localVoice, setLocalVoice] = useState(false);
  const [persisted, setPersisted] = useState(false);
  const refresh = async () => {
    const [a, b, pack] = await Promise.all([nativeAvailability(from, to), nativeAvailability(to, from), portableInstalled()]);
    setNativeForward(a); setNativeReverse(b);
    setNative(a === 'available' && b === 'available' ? 'available' : a === 'unsupported' || b === 'unsupported' ? 'unsupported' : a === 'unavailable' || b === 'unavailable' ? 'unavailable' : 'downloadable');
    setUniversal(pack);
    setLocalVoice('speechSynthesis' in window && speechSynthesis.getVoices().some(v => v.localService && v.lang.startsWith(to)));
    if (navigator.storage?.estimate) { const s = await navigator.storage.estimate(); setStorage(`${Math.round((s.usage ?? 0) / 1e6)} MB used on this device`); }
    if (navigator.storage?.persisted) setPersisted(await navigator.storage.persisted());
  };
  useEffect(() => { void refresh(); }, [from, to]);
  useEffect(() => subscribePackProgress(p => { setProgress(p); if (!p) void refresh(); }), [from, to]);
  const downloadNative = async (direction: 'forward' | 'reverse') => {
    setError(''); setNativeBusy(direction); setNativeProgress(0);
    try {
      // Chromium can consume transient user activation per create() call.
      // Each direction intentionally has its own user-initiated download button.
      await prepareNative(direction === 'forward' ? from : to, direction === 'forward' ? to : from, setNativeProgress);
      await refresh(); notify('This translation direction is ready on your device.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Download failed. Please try again.'); }
    finally { setNativeBusy(null); }
  };
  const downloadUniversal = async () => {
    setError(''); setProgress({ status: 'download', percent: 0, message: 'Starting download. Keep this tab open…' });
    try { await downloadPortable(setProgress); await refresh(); setProgress(null); notify('Universal AI pack is ready. Try a new message with Offline only enabled.'); }
    catch (e) { setProgress(null); setError(e instanceof Error ? e.message : 'Download failed.'); }
  };
  const online = navigator.onLine;
  return <div className="page-content offline-page">
    <div className="page-heading"><div><span className="eyebrow accent">BEFORE YOU TAKE OFF</span><h1>Goodbye, Wi-Fi.<br/><em>Hello, peace of mind.</em></h1><p>Know exactly what will work when you disconnect.</p></div><span className="heading-icon"><WifiOff size={36}/></span></div>
    {error && <div className="error-box" role="alert">{error}</div>}
    <div className="offline-grid"><section className="panel readiness-panel"><div className="section-title"><h2>Your pre-flight check</h2><button className="icon-button" aria-label="Refresh offline status" onClick={refresh}><RefreshCw size={17}/></button></div>
      <CheckItem ready={shellReady} title="The app & phrasebook" description={shellReady ? `All ${PHRASES.length} phrases in four languages are cached for offline use.` : 'Open while connected and wait for the app to finish saving. Offline caching is enabled on the published site.'}/>
      <CheckItem ready={savedCount > 0 && shellReady} title="Your saved translations" description={`${savedCount} saved ${savedCount === 1 ? 'translation' : 'translations'}. Save useful messages before departure.`}/>
      <CheckItem ready={native === 'available' || universal} title="New, unscripted translations" description={native === 'available' ? `${LANGUAGES[from].name} and ${LANGUAGES[to].name} are ready in both directions.` : universal ? 'Universal AI pack is downloaded. Short messages work best.' : 'Needs an AI pack below. The phrasebook works without one.'}/>
      <CheckItem ready={localVoice} title={`${LANGUAGES[to].name} read aloud`} description={localVoice ? 'A local voice is available. Test playback before departure.' : 'No local voice detected. Install one in your device’s speech settings. Text still works.'}/>
      <div className="offline-toggle"><div><strong>Offline only</strong><p>Never send typed text to online translation.</p></div><button role="switch" aria-checked={offlineOnly} aria-label="Offline only" onClick={() => onOfflineChange(!offlineOnly)} className={`switch ${offlineOnly ? 'on' : ''}`}><span/></button></div>
      <p className="fine-print">Microphone input is separate and may require your browser’s online speech service. Offline only disables microphone input in Boarding.</p>
    </section><section className="preflight-card"><Plane size={28}/><h2>A quick airplane-mode rehearsal.</h2><ol><li>Save the phrases and travel cards you’ll need.</li><li>Install Boarding on your home screen.</li><li>Turn on airplane mode, reopen the app, and try a phrase.</li></ol><button className="button white" onClick={onInstall}><Smartphone size={17}/>Install Boarding</button><p>Browser storage can be cleared by your device. Always check before your trip.</p></section></div>
    <div className="section-title pack-heading"><h2>More words. Less internet.</h2><Badge><HardDrive size={13}/>{storage || 'Stored in your browser'}</Badge></div>
    <div className="pack-grid"><section className="panel pack"><div className="pack-icon"><Cpu size={24}/></div><div className="section-title"><h3>Browser language pack</h3><Badge tone={native === 'available' ? 'green' : 'neutral'}>{native === 'available' ? 'Ready' : native === 'unsupported' || native === 'unavailable' ? 'Not supported here' : 'On-device'}</Badge></div><p>Fast, private text translation using your browser’s built-in AI. Prepare each direction with its own download button before your trip.</p><div className="language-pair">{LANGUAGES[from].name}<span>↔</span>{LANGUAGES[to].name}</div>
      {native === 'unsupported' || native === 'unavailable' ? <p className="support-note">Available in supported desktop browsers, including Chrome. Not currently supported by most mobile browsers.</p> : <div className="native-downloads">{(['forward', 'reverse'] as const).map(direction => { const ready = (direction === 'forward' ? nativeForward : nativeReverse) === 'available'; const label = `${LANGUAGES[direction === 'forward' ? from : to].name} to ${LANGUAGES[direction === 'forward' ? to : from].name}`; return <button key={direction} className={`button ${ready ? 'light' : 'primary'} full`} disabled={!!nativeBusy || ready || !online || native === 'checking'} onClick={() => downloadNative(direction)}>{nativeBusy === direction ? <Spinner/> : ready ? <Check size={17}/> : <Download size={17}/>} {nativeBusy === direction ? `Downloading · ${Math.round(nativeProgress)}%` : ready ? `${label} ready` : `Download ${label}`}</button>; })}</div>}
      <p className="fine-print">Download size is managed by your browser.</p></section>
    <section className="panel pack"><div className="pack-icon mint"><Globe2 size={24}/></div><div className="section-title"><h3>Universal AI pack</h3><Badge tone={universal ? 'green' : 'neutral'}>{universal ? 'Downloaded' : 'Optional · 650 MB'}</Badge></div><p>Translate new text between all four languages on your device. Best on a computer; phones may run slowly or run out of memory.</p><div className="universal-languages"><span>EN</span><span>中文</span><span>日本語</span><span>한국어</span></div>
    {progress ? <div className="download-progress"><div className="progress-track"><span style={{ width: `${progress.percent}%` }}/></div><div><span>{progress.message}</span><button className="text-button" onClick={cancelPortable}><Square size={12}/>Stop</button></div></div> : universal ? <div className="section-title"><Badge tone="green"><Check size={14}/>Ready for offline text</Badge><button className="text-button danger" onClick={async () => { await removePortable(); await refresh(); notify('Universal pack removed from this device.'); }}><Trash2 size={15}/>Remove</button></div> : <button className="button secondary full" disabled={!online} onClick={downloadUniversal}><Download size={17}/>Download universal pack</button>}
    <p className="fine-print">Use Wi-Fi. Requires about 750 MB of storage and 2 GB of free memory. Initial setup can take several minutes. No text leaves your device.</p></section></div>
    <div className="storage-note"><ShieldCheck size={20}/><div><strong>{persisted ? 'Persistent storage is enabled' : 'Keep your travel kit safe'}</strong><p>{persisted ? 'Your browser has agreed to retain this app’s local data. Clearing browser data will still remove it.' : 'Export a backup in My travel kit. Your browser may remove downloads when space is low.'}</p></div>{!persisted && <button className="button light small-button" onClick={async () => { const ok = await navigator.storage?.persist?.(); setPersisted(!!ok); notify(ok ? 'Persistent storage enabled.' : 'Your browser manages storage automatically. Keep an exported backup.'); }}>Keep downloads</button>}</div>
  </div>;
}
