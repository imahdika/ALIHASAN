import React, { useRef, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { useFamilyData } from './hooks/useFamilyData';
import { supabaseConfigured } from './lib/supabase';
import Header from './components/Header';
import TreeView, { type TreeViewHandle } from './components/TreeView';
import Toolbar from './components/Toolbar';
import PersonProfileModal from './components/PersonProfileModal';
import PersonFormModal, { type PersonFormContext } from './components/PersonFormModal';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import ConfirmDialog from './components/ConfirmDialog';
import type { Person } from './types';
import { AlertTriangle } from 'lucide-react';

function AppContent() {
  const { isAdmin } = useAuth();
  const data = useFamilyData();
  const treeRef = useRef<TreeViewHandle>(null);

  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [formContext, setFormContext] = useState<PersonFormContext | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null);

  const selectPerson = (p: Person) => {
    setSelectedPerson(p);
    setTimeout(() => treeRef.current?.centerOnPerson(p.id), 50);
  };

  const openQuickAdd = (person: Person, relation: 'parent' | 'child' | 'spouse' | 'sibling') => {
    setFormContext({ mode: 'create', anchorPerson: person, relation });
  };

  const openStandaloneAdd = () => setFormContext({ mode: 'create' });

  const openEdit = (person: Person) => setFormContext({ mode: 'edit', existingPerson: person });

  const childCountFor = (id: string) =>
    data.relationships.filter((r) => r.relationship_type === 'parent' && r.person_id === id).length;

  const requestDelete = (person: Person) => setDeleteTarget(person);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await data.deletePerson(deleteTarget.id);
    if (selectedPerson?.id === deleteTarget.id) setSelectedPerson(null);
    setDeleteTarget(null);
  };

  const handleFormSubmit = async (
    fields: Parameters<NonNullable<React.ComponentProps<typeof PersonFormModal>['onSubmit']>>[0],
    photoFile: File | null
  ) => {
    if (!formContext) return;
    if (formContext.mode === 'edit' && formContext.existingPerson) {
      const updated = await data.updatePerson(formContext.existingPerson.id, fields);
      if (photoFile) {
        const url = await data.uploadPhoto(updated.id, photoFile);
        await data.updatePerson(updated.id, { photo_url: url });
      }
      if (selectedPerson?.id === updated.id) setSelectedPerson({ ...updated });
    } else if (formContext.anchorPerson && formContext.relation) {
      const created = await data.addPersonWithRelation(fields, formContext.anchorPerson.id, formContext.relation);
      if (photoFile) {
        const url = await data.uploadPhoto(created.id, photoFile);
        await data.updatePerson(created.id, { photo_url: url });
      }
    } else {
      const created = await data.addPerson(fields);
      if (photoFile) {
        const url = await data.uploadPhoto(created.id, photoFile);
        await data.updatePerson(created.id, { photo_url: url });
      }
    }
    setFormContext(null);
  };

  if (!supabaseConfigured) {
    return (
      <div className="h-screen flex items-center justify-center p-6 text-center">
        <div className="max-w-md">
          <AlertTriangle className="w-10 h-10 text-gold-500 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold mb-2">Supabase is not configured</h1>
          <p className="text-sm text-brand-500">
            Copy <code>.env.example</code> to <code>.env</code> and add your Supabase project URL and anon key, then
            restart the dev server. See README.md for full setup instructions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header
        siteTitle={data.settings?.site_title || 'Family Tree'}
        people={data.people}
        editMode={editMode && isAdmin}
        onToggleEditMode={() => setEditMode((v) => !v)}
        onSelectPerson={selectPerson}
        onOpenLogin={() => setShowLogin(true)}
        onOpenDashboard={() => setShowDashboard(true)}
      />

      <div className="relative flex-1 flex flex-col overflow-hidden">
        {data.loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-brand-50/70 dark:bg-brand-950/70">
            <p className="text-brand-500 text-sm">Loading family tree...</p>
          </div>
        )}
        {data.error && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 text-sm px-4 py-2 rounded-lg shadow">
            {data.error}
          </div>
        )}
        <TreeView
          ref={treeRef}
          people={data.people}
          relationships={data.relationships}
          selectedPersonId={selectedPerson?.id || null}
          isAdmin={isAdmin}
          editMode={editMode}
          onSelect={selectPerson}
          onQuickAdd={openQuickAdd}
          onEdit={openEdit}
          onDelete={requestDelete}
        />
        <Toolbar
          onZoomIn={() => treeRef.current?.zoomIn()}
          onZoomOut={() => treeRef.current?.zoomOut()}
          onFit={() => treeRef.current?.fitTree()}
          onCenter={() => selectedPerson && treeRef.current?.centerOnPerson(selectedPerson.id)}
          hasSelection={Boolean(selectedPerson)}
        />
      </div>

      {selectedPerson && (
        <PersonProfileModal
          person={data.people.find((p) => p.id === selectedPerson.id) || selectedPerson}
          people={data.people}
          relationships={data.relationships}
          comments={data.comments}
          isAdmin={isAdmin}
          editMode={editMode}
          onClose={() => setSelectedPerson(null)}
          onSelectPerson={selectPerson}
          onEdit={openEdit}
          onDelete={requestDelete}
          onQuickAdd={openQuickAdd}
          onAddComment={data.addComment}
          onUpdateComment={data.updateComment}
          onDeleteComment={data.deleteComment}
        />
      )}

      {formContext && <PersonFormModal context={formContext} onClose={() => setFormContext(null)} onSubmit={handleFormSubmit} />}

      {showLogin && <AdminLogin onClose={() => setShowLogin(false)} />}

      {showDashboard && (
        <AdminDashboard
          data={data}
          onClose={() => setShowDashboard(false)}
          onEditPerson={openEdit}
          onAddPersonStandalone={openStandaloneAdd}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.full_name}?`}
          message={
            childCountFor(deleteTarget.id) > 0
              ? `${deleteTarget.full_name} has ${childCountFor(deleteTarget.id)} child relationship(s) recorded. Deleting them removes their info and relationships, but NOT their children or other relatives.`
              : `This will permanently delete ${deleteTarget.full_name}, their relationships, and their comments. This cannot be undone.`
          }
          danger
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
