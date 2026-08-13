import React, { useState } from 'react';
import { X, Upload, User } from 'lucide-react';
import type { Gender, Person } from '../types';
import { isValidDateString } from '../utils/validation';

export interface PersonFormContext {
  mode: 'create' | 'edit';
  anchorPerson?: Person; // person we are adding a relative to
  relation?: 'parent' | 'child' | 'spouse' | 'sibling';
  existingPerson?: Person; // when editing
}

interface Props {
  context: PersonFormContext;
  onClose: () => void;
  onSubmit: (
    data: {
      full_name: string;
      nickname: string | null;
      gender: Gender;
      birth_date: string | null;
      death_date: string | null;
      biography: string | null;
    },
    photoFile: File | null
  ) => Promise<void>;
}

const relationLabel: Record<string, string> = {
  parent: 'parent of',
  child: 'child of',
  spouse: 'spouse of',
  sibling: 'sibling of',
};

export default function PersonFormModal({ context, onClose, onSubmit }: Props) {
  const p = context.existingPerson;
  const [fullName, setFullName] = useState(p?.full_name || '');
  const [nickname, setNickname] = useState(p?.nickname || '');
  const [gender, setGender] = useState<Gender>(p?.gender || 'male');
  const [birthDate, setBirthDate] = useState(p?.birth_date || '');
  const [deathDate, setDeathDate] = useState(p?.death_date || '');
  const [biography, setBiography] = useState(p?.biography || '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(p?.photo_url || null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const submit = async () => {
    setError(null);
    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!isValidDateString(birthDate) || !isValidDateString(deathDate)) {
      setError('Please enter valid dates.');
      return;
    }
    if (birthDate && deathDate && new Date(deathDate) < new Date(birthDate)) {
      setError('Death date cannot be before birth date.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(
        {
          full_name: fullName.trim(),
          nickname: nickname.trim() || null,
          gender,
          birth_date: birthDate || null,
          death_date: deathDate || null,
          biography: biography.trim() || null,
        },
        photoFile
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl font-bold">
            {context.mode === 'edit' ? 'Edit Person' : 'Add Person'}
          </h3>
          <button className="btn-icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {context.mode === 'create' && context.anchorPerson && context.relation && (
          <p className="text-sm bg-gold-500/10 text-gold-600 dark:text-gold-400 rounded-lg px-3 py-2 mb-4">
            New {relationLabel[context.relation]} <strong>{context.anchorPerson.full_name}</strong>
          </p>
        )}

        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-brand-100 dark:bg-brand-800 flex items-center justify-center shrink-0">
            {photoPreview ? <img src={photoPreview} className="w-full h-full object-cover" /> : <User className="w-7 h-7 text-brand-400" />}
          </div>
          <label className="btn btn-secondary cursor-pointer">
            <Upload className="w-4 h-4" /> Upload photo
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="label">Full name *</label>
            <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="label">Nickname</label>
            <input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} />
          </div>
          <div>
            <label className="label">Gender</label>
            <select className="input" value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Date of birth</label>
            <input type="date" className="input" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Date of death</label>
            <input type="date" className="input" value={deathDate} onChange={(e) => setDeathDate(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Biography / description</label>
            <textarea className="input" rows={3} value={biography} onChange={(e) => setBiography(e.target.value)} />
          </div>
        </div>

        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? 'Saving...' : context.mode === 'edit' ? 'Save Changes' : 'Add Person'}
          </button>
        </div>
      </div>
    </div>
  );
}
