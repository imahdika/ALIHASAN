import React, { useRef, useState } from 'react';
import {
  X,
  Users,
  GitBranch,
  MessageSquare,
  Settings as SettingsIcon,
  Download,
  Upload,
  Trash2,
  Pencil,
  Plus,
  User,
} from 'lucide-react';
import type { FamilyData } from '../hooks/useFamilyData';
import type { Person, RelationshipType } from '../types';
import { exportAsCSV, exportAsJSON, parseImportFile } from '../utils/exportImport';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  data: FamilyData;
  onClose: () => void;
  onEditPerson: (p: Person) => void;
  onAddPersonStandalone: () => void;
}

type Tab = 'people' | 'relationships' | 'comments' | 'settings';

export default function AdminDashboard({ data, onClose, onEditPerson, onAddPersonStandalone }: Props) {
  const [tab, setTab] = useState<Tab>('people');
  const [peopleFilter, setPeopleFilter] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Person | null>(null);
  const [pendingRelDelete, setPendingRelDelete] = useState<string | null>(null);
  const [pendingExampleWipe, setPendingExampleWipe] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [relPersonA, setRelPersonA] = useState('');
  const [relPersonB, setRelPersonB] = useState('');
  const [relType, setRelType] = useState<RelationshipType>('parent');
  const [relError, setRelError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const byId = new Map(data.people.map((p) => [p.id, p]));

  const filteredPeople = data.people.filter((p) => p.full_name.toLowerCase().includes(peopleFilter.toLowerCase()));

  const childCount = (id: string) =>
    data.relationships.filter((r) => r.relationship_type === 'parent' && r.person_id === id).length;

  const confirmDeletePerson = async () => {
    if (!pendingDelete) return;
    await data.deletePerson(pendingDelete.id);
    setPendingDelete(null);
  };

  const addRelationshipManual = async () => {
    setRelError(null);
    if (!relPersonA || !relPersonB) {
      setRelError('Choose both people.');
      return;
    }
    try {
      await data.addRelationship(relPersonA, relPersonB, relType);
      setRelPersonA('');
      setRelPersonB('');
    } catch (e) {
      setRelError(e instanceof Error ? e.message : 'Failed to add relationship.');
    }
  };

  const handleImportFile = async (file: File) => {
    setImportError(null);
    try {
      const text = await file.text();
      const bundle = parseImportFile(text);
      await data.importBundle(bundle.people, bundle.relationships, bundle.comments);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Import failed.');
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'people', label: 'People', icon: <Users className="w-4 h-4" /> },
    { id: 'relationships', label: 'Relationships', icon: <GitBranch className="w-4 h-4" /> },
    { id: 'comments', label: 'Comments', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-brand-50 dark:bg-brand-950 flex flex-col">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-brand-200 dark:border-brand-800 bg-white dark:bg-brand-900">
        <h2 className="font-display text-xl font-bold">Admin Dashboard</h2>
        <button className="btn-icon" onClick={onClose}>
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <nav className="w-16 sm:w-52 border-r border-brand-200 dark:border-brand-800 bg-white dark:bg-brand-900 p-2 sm:p-3 flex flex-col gap-1 shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                tab === t.id ? 'bg-brand-600 text-white dark:bg-gold-500 dark:text-brand-950' : 'hover:bg-brand-100 dark:hover:bg-brand-800'
              }`}
            >
              {t.icon}
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'people' && (
            <div>
              <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                <input
                  className="input max-w-xs"
                  placeholder="Filter people..."
                  value={peopleFilter}
                  onChange={(e) => setPeopleFilter(e.target.value)}
                />
                <button className="btn btn-primary" onClick={onAddPersonStandalone}>
                  <Plus className="w-4 h-4" /> Add Person
                </button>
              </div>
              <div className="bg-white dark:bg-brand-900 rounded-xl border border-brand-200 dark:border-brand-800 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-brand-50 dark:bg-brand-800 text-left text-xs uppercase text-brand-500">
                    <tr>
                      <th className="px-4 py-2">Name</th>
                      <th className="px-4 py-2 hidden sm:table-cell">Born</th>
                      <th className="px-4 py-2 hidden sm:table-cell">Died</th>
                      <th className="px-4 py-2">Children</th>
                      <th className="px-4 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPeople.map((p) => (
                      <tr key={p.id} className="border-t border-brand-100 dark:border-brand-800">
                        <td className="px-4 py-2 flex items-center gap-2">
                          <span className="w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-800 overflow-hidden flex items-center justify-center shrink-0">
                            {p.photo_url ? <img src={p.photo_url} className="w-full h-full object-cover" /> : <User className="w-3.5 h-3.5" />}
                          </span>
                          {p.full_name}
                          {p.is_example && <span className="text-[10px] bg-gold-500 text-white px-1.5 py-0.5 rounded-full">EX</span>}
                        </td>
                        <td className="px-4 py-2 hidden sm:table-cell">{p.birth_date ? new Date(p.birth_date).getFullYear() : '—'}</td>
                        <td className="px-4 py-2 hidden sm:table-cell">{p.death_date ? new Date(p.death_date).getFullYear() : '—'}</td>
                        <td className="px-4 py-2">{childCount(p.id)}</td>
                        <td className="px-4 py-2">
                          <div className="flex justify-end gap-1">
                            <button className="btn-icon" onClick={() => onEditPerson(p)}>
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button className="btn-icon hover:text-red-600" onClick={() => setPendingDelete(p)}>
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredPeople.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-brand-400">
                          No people found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'relationships' && (
            <div className="space-y-6 max-w-2xl">
              <div className="bg-white dark:bg-brand-900 rounded-xl border border-brand-200 dark:border-brand-800 p-4">
                <h3 className="font-semibold mb-3">Add Relationship</h3>
                <div className="grid sm:grid-cols-3 gap-3">
                  <select className="input" value={relPersonA} onChange={(e) => setRelPersonA(e.target.value)}>
                    <option value="">Person A</option>
                    {data.people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}
                      </option>
                    ))}
                  </select>
                  <select className="input" value={relType} onChange={(e) => setRelType(e.target.value as RelationshipType)}>
                    <option value="parent">is parent of</option>
                    <option value="spouse">is spouse of</option>
                  </select>
                  <select className="input" value={relPersonB} onChange={(e) => setRelPersonB(e.target.value)}>
                    <option value="">Person B</option>
                    {data.people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                {relError && <p className="text-sm text-red-600 mt-2">{relError}</p>}
                <button className="btn btn-primary mt-3" onClick={addRelationshipManual}>
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>

              <div className="bg-white dark:bg-brand-900 rounded-xl border border-brand-200 dark:border-brand-800 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-brand-50 dark:bg-brand-800 text-left text-xs uppercase text-brand-500">
                    <tr>
                      <th className="px-4 py-2">Relationship</th>
                      <th className="px-4 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.relationships.map((r) => (
                      <tr key={r.id} className="border-t border-brand-100 dark:border-brand-800">
                        <td className="px-4 py-2">
                          {byId.get(r.person_id)?.full_name || 'Unknown'}{' '}
                          <span className="text-brand-400">{r.relationship_type === 'parent' ? 'is parent of' : 'is spouse of'}</span>{' '}
                          {byId.get(r.related_person_id)?.full_name || 'Unknown'}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button className="btn-icon hover:text-red-600" onClick={() => setPendingRelDelete(r.id)}>
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {data.relationships.length === 0 && (
                      <tr>
                        <td colSpan={2} className="px-4 py-6 text-center text-brand-400">
                          No relationships yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'comments' && (
            <div className="max-w-2xl bg-white dark:bg-brand-900 rounded-xl border border-brand-200 dark:border-brand-800 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-brand-50 dark:bg-brand-800 text-left text-xs uppercase text-brand-500">
                  <tr>
                    <th className="px-4 py-2">Person</th>
                    <th className="px-4 py-2">Comment</th>
                    <th className="px-4 py-2">Visibility</th>
                    <th className="px-4 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.comments.map((c) => (
                    <tr key={c.id} className="border-t border-brand-100 dark:border-brand-800 align-top">
                      <td className="px-4 py-2 whitespace-nowrap">{byId.get(c.person_id)?.full_name || 'Unknown'}</td>
                      <td className="px-4 py-2 max-w-xs">{c.comment_text}</td>
                      <td className="px-4 py-2">{c.is_public ? 'Public' : 'Private'}</td>
                      <td className="px-4 py-2 text-right">
                        <button className="btn-icon hover:text-red-600" onClick={() => data.deleteComment(c.id)}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {data.comments.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-brand-400">
                        No comments yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'settings' && (
            <div className="max-w-lg space-y-6">
              <div className="bg-white dark:bg-brand-900 rounded-xl border border-brand-200 dark:border-brand-800 p-4 space-y-3">
                <h3 className="font-semibold">Site Settings</h3>
                <div>
                  <label className="label">Website title</label>
                  <input
                    className="input"
                    defaultValue={data.settings?.site_title || 'Family Tree'}
                    onBlur={(e) => data.updateSettings({ site_title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Family tree name</label>
                  <input
                    className="input"
                    defaultValue={data.settings?.tree_name || 'Our Family'}
                    onBlur={(e) => data.updateSettings({ tree_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="bg-white dark:bg-brand-900 rounded-xl border border-brand-200 dark:border-brand-800 p-4 space-y-3">
                <h3 className="font-semibold">Backup &amp; Restore</h3>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-secondary" onClick={() => exportAsJSON(data.people, data.relationships, data.comments)}>
                    <Download className="w-4 h-4" /> Export JSON
                  </button>
                  <button className="btn btn-secondary" onClick={() => exportAsCSV(data.people)}>
                    <Download className="w-4 h-4" /> Export CSV (people)
                  </button>
                  <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-4 h-4" /> Import JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImportFile(f);
                      e.target.value = '';
                    }}
                  />
                </div>
                {importError && <p className="text-sm text-red-600">{importError}</p>}
                <p className="text-xs text-brand-400">
                  Import restores a previously exported backup. Best used on an empty tree — importing into an existing
                  tree may create duplicate people since original IDs are preserved.
                </p>
              </div>

              {data.people.some((p) => p.is_example) && (
                <div className="bg-white dark:bg-brand-900 rounded-xl border border-red-200 dark:border-red-900 p-4 space-y-2">
                  <h3 className="font-semibold text-red-600">Example Data</h3>
                  <p className="text-sm text-brand-500">
                    Remove the placeholder example family so you can start adding your real family members.
                  </p>
                  <button className="btn btn-danger" onClick={() => setPendingExampleWipe(true)}>
                    <Trash2 className="w-4 h-4" /> Delete Example Data
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {pendingDelete && (
        <ConfirmDialog
          title={`Delete ${pendingDelete.full_name}?`}
          message={
            childCount(pendingDelete.id) > 0
              ? `${pendingDelete.full_name} has ${childCount(pendingDelete.id)} child relationship(s) recorded. Deleting them will remove their info and all their relationships and comments, but will NOT delete their children or other relatives.`
              : `This will permanently delete ${pendingDelete.full_name}, their relationships, and their comments. This cannot be undone.`
          }
          danger
          confirmLabel="Delete"
          onConfirm={confirmDeletePerson}
          onCancel={() => setPendingDelete(null)}
        />
      )}

      {pendingRelDelete && (
        <ConfirmDialog
          title="Remove this relationship?"
          message="This only removes the relationship link, not either person."
          danger
          confirmLabel="Remove"
          onConfirm={async () => {
            await data.deleteRelationship(pendingRelDelete);
            setPendingRelDelete(null);
          }}
          onCancel={() => setPendingRelDelete(null)}
        />
      )}

      {pendingExampleWipe && (
        <ConfirmDialog
          title="Delete all example data?"
          message="This removes every person marked as example data, along with their relationships and comments."
          danger
          confirmLabel="Delete Example Data"
          onConfirm={async () => {
            await data.deleteExampleData();
            setPendingExampleWipe(false);
          }}
          onCancel={() => setPendingExampleWipe(false)}
        />
      )}
    </div>
  );
}
