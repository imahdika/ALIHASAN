import React from 'react';
import { Sun, Moon, LogIn, LogOut, LayoutDashboard, Pencil, TreePine } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Person } from '../types';
import SearchBar from './SearchBar';

interface Props {
  siteTitle: string;
  people: Person[];
  editMode: boolean;
  onToggleEditMode: () => void;
  onSelectPerson: (p: Person) => void;
  onOpenLogin: () => void;
  onOpenDashboard: () => void;
}

export default function Header({ siteTitle, people, editMode, onToggleEditMode, onSelectPerson, onOpenLogin, onOpenDashboard }: Props) {
  const { isAdmin, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="flex items-center gap-3 px-4 sm:px-6 py-3 border-b border-brand-200 dark:border-brand-800 bg-white/80 dark:bg-brand-900/80 backdrop-blur z-30 flex-wrap">
      <div className="flex items-center gap-2 shrink-0">
        <TreePine className="w-6 h-6 text-brand-600 dark:text-gold-400" />
        <h1 className="font-display text-lg sm:text-xl font-bold truncate max-w-[40vw]">{siteTitle}</h1>
      </div>

      <div className="flex-1 flex justify-center min-w-[180px]">
        <SearchBar people={people} onSelect={onSelectPerson} />
      </div>

      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button className="btn-icon" title="Toggle theme" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {isAdmin ? (
          <>
            <button
              className={`btn ${editMode ? 'btn-primary' : 'btn-secondary'} !px-3`}
              onClick={onToggleEditMode}
              title="Toggle edit mode"
            >
              <Pencil className="w-4 h-4" />
              <span className="hidden sm:inline">{editMode ? 'Editing' : 'Edit Mode'}</span>
            </button>
            <button className="btn btn-secondary !px-3" onClick={onOpenDashboard}>
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <button className="btn-icon" title="Sign out" onClick={signOut}>
              <LogOut className="w-5 h-5" />
            </button>
          </>
        ) : (
          <button className="btn btn-secondary !px-3" onClick={onOpenLogin}>
            <LogIn className="w-4 h-4" />
            <span className="hidden sm:inline">Admin</span>
          </button>
        )}
      </div>
    </header>
  );
}
