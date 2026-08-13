import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Search, User, X } from 'lucide-react';
import type { Person } from '../types';

interface Props {
  people: Person[];
  onSelect: (p: Person) => void;
}

export default function SearchBar({ people, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return people
      .filter((p) => p.full_name.toLowerCase().includes(q) || (p.nickname || '').toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, people]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full max-w-xs">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-400" />
        <input
          className="input !pl-9 !pr-8"
          placeholder="Search family members..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
        {query && (
          <button
            className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-400 hover:text-brand-600"
            onClick={() => setQuery('')}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {open && results.length > 0 && (
        <div className="absolute mt-1 w-full bg-white dark:bg-brand-900 border border-brand-200 dark:border-brand-800 rounded-xl shadow-lg overflow-hidden z-30">
          {results.map((p) => (
            <button
              key={p.id}
              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-brand-50 dark:hover:bg-brand-800 text-left"
              onClick={() => {
                onSelect(p);
                setOpen(false);
                setQuery('');
              }}
            >
              <span className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-800 overflow-hidden flex items-center justify-center shrink-0">
                {p.photo_url ? <img src={p.photo_url} className="w-full h-full object-cover" /> : <User className="w-4 h-4 text-brand-400" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium truncate">{p.full_name}</span>
                {p.birth_date && <span className="block text-xs text-brand-400">Born {new Date(p.birth_date).getFullYear()}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
