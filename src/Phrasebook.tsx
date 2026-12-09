import { useState } from 'react';
import { Search, Bookmark, Volume2, Maximize2, BookOpen, X, Check } from 'lucide-react';
import { PHRASES, CATEGORIES, LANGUAGES, type Lang, type Category } from './data/phrases';
import { LanguageSelect, Badge } from './components';
import type { Translation } from './lib/storage';
export const phraseResult = (id: string, from: Lang, to: Lang): Translation => {
  const phrase = PHRASES.find(p => p.id === id)!;
  return { id: crypto.randomUUID(), source: phrase.text[from], target: phrase.text[to], from, to, at: Date.now(), engine: 'Offline phrase', pronunciation: phrase.pronunciation?.[to] };
};
export default function Phrasebook({ from, to, onToChange, onSave, onShow, onSpeak, isSaved }: { from: Lang; to: Lang; onToChange: (to: Lang) => void; onSave: (r: Translation) => void; onShow: (r: Translation) => void; onSpeak: (r: Translation) => void; isSaved: (r: Translation) => boolean; }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'All phrases' | 'Saved'>('All phrases');
  const filtered = PHRASES.filter(p => {
    if (category === 'Saved' && !isSaved(phraseResult(p.id, from, to))) return false;
    if (category !== 'All phrases' && category !== 'Saved' && p.category !== category) return false;
    return Object.values(p.text).some(t => t.toLowerCase().includes(query.toLowerCase()));
  });
  return <div className="page-content"><div className="page-heading"><div><span className="eyebrow accent">THE RIGHT WORDS, ALREADY PACKED</span><h1>Little phrases.<br/><em>Big possibilities.</em></h1><p>{PHRASES.length} useful things to say. Four languages. Zero internet needed after setup.</p></div><span className="heading-icon"><BookOpen size={36}/></span></div>
    <div className="phrasebook-toolbar"><div className="search-box"><Search size={19}/><input aria-label="Search phrases" placeholder="Find a phrase, like “water” or “taxi”…" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button className="icon-button" aria-label="Clear search" onClick={() => setQuery('')}><X size={16}/></button>}</div><LanguageSelect value={to} onChange={onToChange} label="Translate into"/></div>
    <div className="filter-chips" aria-label="Phrase categories">{(['All phrases', ...CATEGORIES, 'Saved'] as const).map(c => <button key={c} className={`chip ${category === c ? 'selected' : ''}`} aria-pressed={category === c} onClick={() => setCategory(c)}>{c === 'Saved' && <Bookmark size={14}/>} {c}</button>)}</div>
    <div className="section-title results-count"><p>{filtered.length} {filtered.length === 1 ? 'phrase' : 'phrases'}</p><Badge tone="green"><Check size={13}/>Available offline</Badge></div>
    <div className="phrase-grid">{filtered.map(p => { const r = phraseResult(p.id, from, to); const saved = isSaved(r); return <article className="phrase-card" key={p.id}><div className="section-title"><span className="phrase-category">{p.category}</span><button className={`icon-button ${saved ? 'is-saved' : ''}`} aria-label={`${saved ? 'Unsave' : 'Save'} ${p.text.en}`} onClick={() => onSave(r)}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'}/></button></div><p className="phrase-original" lang={from}>{p.text[from]}</p>{from !== 'en' && <p className="phrase-english">{p.text.en}</p>}<p className="phrase-translated" lang={to}>{p.text[to]}</p>{p.pronunciation?.[to] && <p className="pronunciation">{p.pronunciation[to]}</p>}<div className="phrase-actions"><button className="text-button" onClick={() => onSpeak(r)} aria-label={`Listen to ${p.text.en}`}><Volume2 size={16}/>Listen</button><button className="text-button" onClick={() => onShow(r)} aria-label={`Show ${p.text.en}`}><Maximize2 size={15}/>Show card</button></div></article>; })}</div>
    {!filtered.length && <div className="empty-state"><Search size={30}/><h3>{category === 'Saved' ? 'Your favorites will be right here.' : 'No phrases found.'}</h3><p>{category === 'Saved' ? 'Tap the bookmark on a phrase to keep it close.' : 'Try a shorter word, or choose another category.'}</p><button className="button secondary" onClick={() => { setCategory('All phrases'); setQuery(''); }}>Browse all phrases</button></div>}
    <p className="fine-print page-note">These are general travel phrases, not professional interpretation. For allergies, medical needs, or important details, ask the other person to confirm their understanding.</p>
  </div>;
}
