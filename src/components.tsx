import { useEffect, useRef, type ReactNode } from 'react';
import { X, ChevronDown, Plane, Volume2, Copy, Bookmark, Maximize2, Check, Loader2, ShieldCheck } from 'lucide-react';
import { LANGUAGES, LANG_CODES, type Lang } from './data/phrases';
import type { Translation } from './lib/storage';
export function Logo({ small = false }: { small?: boolean }) {
  return <span className={`brand ${small ? 'small' : ''}`}><span className="brand-mark"><Plane size={23} strokeWidth={2.1}/></span><span>boarding<span className="brand-dot">.</span></span></span>;
}
export function LanguageSelect({ value, onChange, label, disabled = false }: { value: Lang; onChange: (v: Lang) => void; label: string; disabled?: boolean }) {
  return <label className="language-select"><span className="eyebrow">{label}</span><span className="select-wrap"><span className={`language-symbol symbol-${value}`} aria-hidden="true">{value === 'en' ? 'Aa' : value === 'zh' ? '中' : value === 'ja' ? 'あ' : '한'}</span><select aria-label={label} value={value} onChange={e => onChange(e.target.value as Lang)} disabled={disabled}>{LANG_CODES.map(code => <option key={code} value={code}>{LANGUAGES[code].name}</option>)}</select><ChevronDown size={16} aria-hidden="true"/></span></label>;
}
export function Modal({ title, children, onClose, className = '' }: { title: string; children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => { d?.close(); }; }, []);
  return <dialog ref={ref} className={`modal ${className}`} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) onClose(); }} aria-label={title}><div className="modal-inner"><header className="modal-header"><h2>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={21}/></button></header>{children}</div></dialog>;
}
export function ResultActions({ result, saved, onSave, onShow, onSpeak, onCopy }: { result: Translation; saved: boolean; onSave: (r: Translation) => void; onShow: (r: Translation) => void; onSpeak: (r: Translation) => void; onCopy: (text: string) => void }) {
  return <div className="result-actions"><button onClick={() => onSpeak(result)} className="button light small-button"><Volume2 size={17}/>Listen</button><div className="action-cluster"><button className="icon-button" title="Copy translation" aria-label="Copy translation" onClick={() => onCopy(result.target)}><Copy size={18}/></button><button className={`icon-button ${saved ? 'is-saved' : ''}`} title={saved ? 'Remove saved translation' : 'Save translation'} aria-label={saved ? 'Remove saved translation' : 'Save translation'} onClick={() => onSave(result)}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/></button><button className="icon-button" title="Show large text" aria-label="Show large text" onClick={() => onShow(result)}><Maximize2 size={18}/></button></div></div>;
}
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) { return <span className={`badge badge-${tone}`}>{children}</span>; }
export function Spinner() { return <Loader2 className="spin" size={18} aria-hidden="true"/>; }
export function CheckItem({ ready, title, description }: { ready: boolean; title: string; description: string }) {
  return <div className="check-item"><span className={`check-mark ${ready ? 'ready' : ''}`}>{ready ? <Check size={16}/> : <span/>}</span><div><strong>{title}</strong><p>{description}</p></div></div>;
}
export function PrivacyNote() { return <span className="privacy-note"><ShieldCheck size={14}/> No account. No ads. Your travel kit stays on this device.</span>; }
