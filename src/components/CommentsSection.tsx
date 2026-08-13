import React, { useState } from 'react';
import { Trash2, Pencil, Check, X, Lock, Globe } from 'lucide-react';
import type { Comment } from '../types';

interface Props {
  personId: string;
  comments: Comment[];
  isAdmin: boolean;
  onAdd: (personId: string, text: string, author: string, isPublic: boolean) => Promise<unknown>;
  onUpdate: (id: string, text: string, isPublic: boolean) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
}

export default function CommentsSection({ personId, comments, isAdmin, onAdd, onUpdate, onDelete }: Props) {
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editPublic, setEditPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const visible = comments
    .filter((c) => c.person_id === personId)
    .filter((c) => isAdmin || c.is_public)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const submit = async () => {
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      await onAdd(personId, text.trim(), author.trim(), isPublic);
      setText('');
      setAuthor('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h4 className="font-semibold text-sm mb-2">Comments &amp; Notes</h4>
      <div className="space-y-2 mb-3 max-h-56 overflow-y-auto pr-1">
        {visible.length === 0 && <p className="text-sm text-brand-400">No comments yet.</p>}
        {visible.map((c) => (
          <div key={c.id} className="bg-brand-50 dark:bg-brand-800 rounded-lg p-3 text-sm">
            {editingId === c.id ? (
              <div className="space-y-2">
                <textarea className="input" rows={2} value={editText} onChange={(e) => setEditText(e.target.value)} />
                {isAdmin && (
                  <label className="flex items-center gap-2 text-xs text-brand-500">
                    <input type="checkbox" checked={editPublic} onChange={(e) => setEditPublic(e.target.checked)} />
                    Visible to visitors
                  </label>
                )}
                <div className="flex gap-2">
                  <button
                    className="btn btn-primary !py-1 !px-2"
                    onClick={async () => {
                      await onUpdate(c.id, editText.trim(), editPublic);
                      setEditingId(null);
                    }}
                  >
                    <Check className="w-3.5 h-3.5" /> Save
                  </button>
                  <button className="btn btn-secondary !py-1 !px-2" onClick={() => setEditingId(null)}>
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="whitespace-pre-line">{c.comment_text}</p>
                <div className="flex items-center justify-between mt-2 text-xs text-brand-400">
                  <span>
                    {c.author ? `${c.author} \u00b7 ` : ''}
                    {new Date(c.created_at).toLocaleDateString()}
                    {isAdmin && (
                      <span className="ml-2 inline-flex items-center gap-1">
                        {c.is_public ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {c.is_public ? 'public' : 'private'}
                      </span>
                    )}
                  </span>
                  {isAdmin && (
                    <span className="flex gap-1">
                      <button
                        className="btn-icon !p-1"
                        onClick={() => {
                          setEditingId(c.id);
                          setEditText(c.comment_text);
                          setEditPublic(c.is_public);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button className="btn-icon !p-1 hover:text-red-600" onClick={() => onDelete(c.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {isAdmin && (
        <div className="space-y-2 border-t border-brand-100 dark:border-brand-800 pt-3">
          <textarea
            className="input"
            rows={2}
            placeholder="Add a comment or note..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex items-center gap-3 flex-wrap">
            <input
              className="input flex-1 min-w-[140px]"
              placeholder="Author (optional)"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
            <label className="flex items-center gap-2 text-xs text-brand-500 whitespace-nowrap">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              Visible to visitors
            </label>
            <button className="btn btn-primary" disabled={submitting || !text.trim()} onClick={submit}>
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
