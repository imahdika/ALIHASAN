import type { Person, Relationship, Comment } from '../types';

export interface ExportBundle {
  version: 1;
  exported_at: string;
  people: Person[];
  relationships: Relationship[];
  comments: Comment[];
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportAsJSON(people: Person[], relationships: Relationship[], comments: Comment[]) {
  const bundle: ExportBundle = {
    version: 1,
    exported_at: new Date().toISOString(),
    people,
    relationships,
    comments,
  };
  downloadFile(`family-tree-backup-${Date.now()}.json`, JSON.stringify(bundle, null, 2), 'application/json');
}

function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportAsCSV(people: Person[]) {
  const headers = ['id', 'full_name', 'nickname', 'gender', 'birth_date', 'death_date', 'biography'];
  const rows = people.map((p) =>
    headers.map((h) => csvEscape((p as unknown as Record<string, unknown>)[h])).join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  downloadFile(`family-tree-people-${Date.now()}.csv`, csv, 'text/csv');
}

export function parseImportFile(text: string): ExportBundle {
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.people) || !Array.isArray(data.relationships)) {
    throw new Error('This file does not look like a valid family tree export.');
  }
  if (!Array.isArray(data.comments)) data.comments = [];
  return data as ExportBundle;
}
