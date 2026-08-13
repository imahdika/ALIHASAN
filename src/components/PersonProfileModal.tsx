import React from 'react';
import { X, User, Pencil, Trash2, Plus, Heart, Calendar } from 'lucide-react';
import type { Comment, Person, Relationship } from '../types';
import CommentsSection from './CommentsSection';

interface Props {
  person: Person;
  people: Person[];
  relationships: Relationship[];
  comments: Comment[];
  isAdmin: boolean;
  editMode: boolean;
  onClose: () => void;
  onSelectPerson: (p: Person) => void;
  onEdit: (p: Person) => void;
  onDelete: (p: Person) => void;
  onQuickAdd: (p: Person, relation: 'parent' | 'child' | 'spouse' | 'sibling') => void;
  onAddComment: (personId: string, text: string, author: string, isPublic: boolean) => Promise<unknown>;
  onUpdateComment: (id: string, text: string, isPublic: boolean) => Promise<unknown>;
  onDeleteComment: (id: string) => Promise<unknown>;
}

function fmtDate(d: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function PersonProfileModal({
  person,
  people,
  relationships,
  comments,
  isAdmin,
  editMode,
  onClose,
  onSelectPerson,
  onEdit,
  onDelete,
  onQuickAdd,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
}: Props) {
  const byId = new Map(people.map((p) => [p.id, p]));

  const parents = relationships
    .filter((r) => r.relationship_type === 'parent' && r.related_person_id === person.id)
    .map((r) => byId.get(r.person_id))
    .filter((p): p is Person => Boolean(p));

  const children = relationships
    .filter((r) => r.relationship_type === 'parent' && r.person_id === person.id)
    .map((r) => byId.get(r.related_person_id))
    .filter((p): p is Person => Boolean(p));

  const spouses = relationships
    .filter((r) => r.relationship_type === 'spouse' && (r.person_id === person.id || r.related_person_id === person.id))
    .map((r) => byId.get(r.person_id === person.id ? r.related_person_id : r.person_id))
    .filter((p): p is Person => Boolean(p));

  const siblingIds = new Set<string>();
  parents.forEach((parent) => {
    relationships
      .filter((r) => r.relationship_type === 'parent' && r.person_id === parent.id && r.related_person_id !== person.id)
      .forEach((r) => siblingIds.add(r.related_person_id));
  });
  const siblings = [...siblingIds].map((id) => byId.get(id)).filter((p): p is Person => Boolean(p));

  const RelPill = ({ p, label }: { p: Person; label?: string }) => (
    <button
      onClick={() => onSelectPerson(p)}
      className="flex items-center gap-2 bg-brand-50 dark:bg-brand-800 hover:bg-brand-100 dark:hover:bg-brand-700 rounded-full pl-1 pr-3 py-1 text-sm transition-colors"
    >
      <span className="w-6 h-6 rounded-full bg-brand-200 dark:bg-brand-700 overflow-hidden flex items-center justify-center shrink-0">
        {p.photo_url ? <img src={p.photo_url} className="w-full h-full object-cover" /> : <User className="w-3.5 h-3.5" />}
      </span>
      {p.full_name}
      {label && <span className="text-xs text-brand-400">({label})</span>}
    </button>
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="relative h-32 bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-800 dark:to-brand-950 rounded-t-2xl">
          <button onClick={onClose} className="absolute top-3 right-3 btn-icon bg-white/10 hover:bg-white/20 text-white">
            <X className="w-5 h-5" />
          </button>
          <div className="absolute -bottom-10 left-6 w-24 h-24 rounded-2xl overflow-hidden ring-4 ring-white dark:ring-brand-900 bg-brand-100 dark:bg-brand-800 flex items-center justify-center shadow-lg">
            {person.photo_url ? (
              <img src={person.photo_url} alt={person.full_name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-brand-400" />
            )}
          </div>
        </div>

        <div className="pt-12 px-6 pb-6">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-display text-2xl font-bold">{person.full_name}</h2>
              {person.nickname && <p className="text-brand-500 dark:text-brand-400 text-sm">"{person.nickname}"</p>}
            </div>
            {isAdmin && editMode && (
              <div className="flex gap-2">
                <button className="btn btn-secondary !px-3" onClick={() => onEdit(person)}>
                  <Pencil className="w-4 h-4" /> Edit
                </button>
                <button className="btn btn-danger !px-3" onClick={() => onDelete(person)}>
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            )}
          </div>

          {(person.birth_date || person.death_date) && (
            <div className="flex items-center gap-2 text-sm text-brand-500 dark:text-brand-400 mt-2">
              <Calendar className="w-4 h-4" />
              {fmtDate(person.birth_date) && <span>Born {fmtDate(person.birth_date)}</span>}
              {person.death_date && <span>&middot; Died {fmtDate(person.death_date)}</span>}
            </div>
          )}

          {person.biography && <p className="mt-4 text-sm leading-relaxed text-brand-700 dark:text-brand-200">{person.biography}</p>}

          <div className="grid sm:grid-cols-2 gap-4 mt-5">
            {parents.length > 0 && (
              <div>
                <p className="label">Parents</p>
                <div className="flex flex-wrap gap-2">
                  {parents.map((p) => (
                    <RelPill key={p.id} p={p} />
                  ))}
                </div>
              </div>
            )}
            {spouses.length > 0 && (
              <div>
                <p className="label">Spouse{spouses.length > 1 ? 's' : ''}</p>
                <div className="flex flex-wrap gap-2">
                  {spouses.map((p) => (
                    <RelPill key={p.id} p={p} />
                  ))}
                </div>
              </div>
            )}
            {siblings.length > 0 && (
              <div>
                <p className="label">Siblings</p>
                <div className="flex flex-wrap gap-2">
                  {siblings.map((p) => (
                    <RelPill key={p.id} p={p} />
                  ))}
                </div>
              </div>
            )}
            {children.length > 0 && (
              <div>
                <p className="label">Children</p>
                <div className="flex flex-wrap gap-2">
                  {children.map((p) => (
                    <RelPill key={p.id} p={p} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {isAdmin && editMode && (
            <div className="flex flex-wrap gap-2 mt-5">
              <button className="btn btn-secondary" onClick={() => onQuickAdd(person, 'parent')}>
                <Plus className="w-4 h-4" /> Add Parent
              </button>
              <button className="btn btn-secondary" onClick={() => onQuickAdd(person, 'spouse')}>
                <Heart className="w-4 h-4" /> Add Spouse
              </button>
              <button className="btn btn-secondary" onClick={() => onQuickAdd(person, 'child')}>
                <Plus className="w-4 h-4" /> Add Child
              </button>
              <button className="btn btn-secondary" onClick={() => onQuickAdd(person, 'sibling')}>
                <Plus className="w-4 h-4" /> Add Sibling
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-brand-100 dark:border-brand-800 pt-4">
            <CommentsSection
              personId={person.id}
              comments={comments}
              isAdmin={isAdmin && editMode}
              onAdd={onAddComment}
              onUpdate={onUpdateComment}
              onDelete={onDeleteComment}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
