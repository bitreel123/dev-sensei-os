import { useMemo, useRef, useState } from 'react';
import { Search, X, Loader2, TrendingUp } from 'lucide-react';
import wallpaper from '@/assets/search-brain-wallpaper.jpg.asset.json';

// Health-only suggestion vocabulary for the Bing-style search box.
export const healthSuggestions = [
  'Malaria transmission and liver stage', 'Malaria treatment resistance', 'Tuberculosis lung infection', 'Tuberculosis drug resistance',
  'Influenza airway entry', 'Influenza vaccine effectiveness', 'Cholera outbreak response', 'Dengue fever symptoms', 'Mpox transmission',
  'Antimicrobial resistance mechanisms', 'COVID-19 long-term effects', 'SARS-CoV-2 ACE2 receptor', 'Respiratory virus immune response',
  'Breast cancer biomarkers', 'Lung cancer screening', 'Alzheimer disease brain changes', 'Stroke recovery research', 'Heart failure treatment',
  'Diabetes kidney disease', 'Liver fibrosis', 'Hypertension risk factors', 'Genomics of rare disease', 'Gut microbiome health',
  'HIV prevention research', 'Hepatitis B liver infection', 'Measles outbreak', 'Sepsis mortality', 'Asthma airway inflammation',
  'Maternal health outcomes', 'Child vaccination coverage',
];

export function matchSuggestions(input: string, limit = 8) {
  const q = input.trim().toLowerCase();
  if (!q) return healthSuggestions.slice(0, limit);
  const words = q.split(/\s+/);
  return healthSuggestions.filter(s => words.every(w => s.toLowerCase().includes(w))).slice(0, limit);
}

export function BingSearch({ value, onChange, onSearch, loading, placeholder = 'Search health topics', label = 'Search health topics', image }: { value: string; onChange: (v: string) => void; onSearch: (v: string) => void; loading?: boolean; placeholder?: string; label?: string; image?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const blurTimer = useRef<number | undefined>(undefined);
  const list = useMemo(() => matchSuggestions(value), [value]);
  const go = (v: string) => { onChange(v); setOpen(false); setActive(-1); if (v.trim()) onSearch(v.trim()); };
  return <section className="bs-hero" style={{ backgroundImage: `url(${image ?? wallpaper.url})` }}>
    <form role="search" className="bs-form" onSubmit={e => { e.preventDefault(); go(active >= 0 && list[active] ? list[active] : value); }}>
      <div className={`bs-box ${open && list.length ? 'is-open' : ''}`}>
        <Search className="bs-lead" aria-hidden />
        <input value={value} maxLength={160} placeholder={placeholder} aria-label={label} role="combobox" aria-expanded={open && list.length > 0} aria-controls="bs-suggest" aria-autocomplete="list"
          onFocus={() => { window.clearTimeout(blurTimer.current); setOpen(true); }}
          onBlur={() => { blurTimer.current = window.setTimeout(() => setOpen(false), 150); }}
          onChange={e => { onChange(e.target.value); setOpen(true); setActive(-1); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, list.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, -1)); }
            else if (e.key === 'Escape') setOpen(false);
          }} />
        {value && <button type="button" className="bs-clear" aria-label="Clear search" onClick={() => { onChange(''); setOpen(true); }}><X /></button>}
        <button type="submit" className="bs-submit" aria-label="Search">{loading ? <Loader2 className="animate-spin" /> : <Search />}</button>
        {open && list.length > 0 && <ul id="bs-suggest" role="listbox" className="bs-suggest">{list.map((s, i) => <li key={s} role="option" aria-selected={i === active}><button type="button" onMouseDown={e => e.preventDefault()} onClick={() => go(s)} className={i === active ? 'is-active' : ''}>{value.trim() ? <Search /> : <TrendingUp />}<span>{s}</span></button></li>)}</ul>}
      </div>
    </form>
  </section>;
}
