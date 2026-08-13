import React from 'react';
import { User, Plus, Pencil, Trash2, Heart } from 'lucide-react';
import type { Person } from '../types';
import { TREE_NODE_WIDTH } from '../utils/treeLayout';

interface Props {
  person: Person;
  isSelected: boolean;
  isAdmin: boolean;
  editMode: boolean;
  onSelect: (p: Person) => void;
  onQuickAdd: (p: Person, relation: 'parent' | 'child' | 'spouse' | 'sibling') => void;
  onEdit: (p: Person) => void;
  onDelete: (p: Person) => void;
}

function lifespan(p: Person) {
  const born = p.birth_date ? new Date(p.birth_date).getFullYear() : null;
  const died = p.death_date ? new Date(p.death_date).getFullYear() : null;
  if (!born && !died) return null;
  return `${born ?? '?'} \u2013 ${died ?? (p.death_date ? '?' : 'present')}`;
}

const genderRing: Record<string, string> = {
  male: 'ring-blue-300 dark:ring-blue-800',
  female: 'ring-pink-300 dark:ring-pink-800',
  other: 'ring-purple-300 dark:ring-purple-800',
};

export default function PersonCard({ person, isSelected, isAdmin, editMode, onSelect, onQuickAdd, onEdit, onDelete }: Props) {
  const span = lifespan(person);
  const canEdit = isAdmin && editMode;

  return (
    <div
      className={`person-card w-[210px] p-3 cursor-pointer select-none relative group ${
        isSelected ? 'ring-2 ring-gold-500' : ''
      }`}
      style={{ width: TREE_NODE_WIDTH - 30 }}
      onClick={() => onSelect(person)}
    >
      {person.is_example && (
        <span className="absolute -top-2 -left-2 bg-gold-500 text-[10px] font-semibold text-white px-2 py-0.5 rounded-full shadow">
          EXAMPLE
        </span>
      )}
      <div className="flex items-center gap-3">
        <div className={`w-12 h-12 rounded-full overflow-hidden ring-2 shrink-0 ${genderRing[person.gender] || genderRing.other} bg-brand-100 dark:bg-brand-800 flex items-center justify-center`}>
          {person.photo_url ? (
            <img src={person.photo_url} alt={person.full_name} className="w-full h-full object-cover" />
          ) : (
            <User className="w-6 h-6 text-brand-400" />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-sm leading-tight truncate">{person.full_name}</p>
          {person.nickname && <p className="text-xs text-brand-500 truncate">"{person.nickname}"</p>}
          {span && <p className="text-xs text-brand-400 mt-0.5">{span}</p>}
        </div>
      </div>

      {canEdit && (
        <div className="mt-2 pt-2 border-t border-brand-100 dark:border-brand-800 flex items-center justify-between opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <div className="flex gap-0.5">
            <button
              title="Add parent"
              className="btn-icon !p-1.5"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(person, 'parent');
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="sr-only">parent</span>
            </button>
            <button
              title="Add spouse"
              className="btn-icon !p-1.5"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(person, 'spouse');
              }}
            >
              <Heart className="w-3.5 h-3.5" />
            </button>
            <button
              title="Add child"
              className="btn-icon !p-1.5"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(person, 'child');
              }}
            >
              <Plus className="w-3.5 h-3.5 rotate-45" />
            </button>
          </div>
          <div className="flex gap-0.5">
            <button
              title="Edit"
              className="btn-icon !p-1.5"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(person);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              title="Delete"
              className="btn-icon !p-1.5 hover:!bg-red-100 dark:hover:!bg-red-950 hover:text-red-600"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(person);
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
