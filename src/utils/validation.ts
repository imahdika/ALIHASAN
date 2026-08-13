import type { Relationship } from '../types';

/** Returns true if `ancestorId` is already an ancestor of `personId` (walking up parent links). */
function isAncestor(ancestorId: string, personId: string, relationships: Relationship[]): boolean {
  const parentEdges = relationships.filter((r) => r.relationship_type === 'parent');
  const visited = new Set<string>();
  const queue: string[] = [personId];
  while (queue.length) {
    const current = queue.shift()!;
    const parents = parentEdges.filter((r) => r.related_person_id === current).map((r) => r.person_id);
    for (const p of parents) {
      if (p === ancestorId) return true;
      if (!visited.has(p)) {
        visited.add(p);
        queue.push(p);
      }
    }
  }
  return false;
}

export interface RelationshipCheck {
  ok: boolean;
  error?: string;
}

export function validateParentChild(
  parentId: string,
  childId: string,
  relationships: Relationship[]
): RelationshipCheck {
  if (parentId === childId) return { ok: false, error: 'A person cannot be their own parent or child.' };

  const duplicate = relationships.some(
    (r) =>
      r.relationship_type === 'parent' &&
      r.person_id === parentId &&
      r.related_person_id === childId
  );
  if (duplicate) return { ok: false, error: 'This parent/child relationship already exists.' };

  // Prevent cycles: the proposed child cannot already be an ancestor of the proposed parent.
  if (isAncestor(childId, parentId, relationships)) {
    return { ok: false, error: 'This would create a circular relationship (a loop of ancestors).' };
  }
  return { ok: true };
}

export function validateSpouse(personA: string, personB: string, relationships: Relationship[]): RelationshipCheck {
  if (personA === personB) return { ok: false, error: 'A person cannot be their own spouse.' };
  const duplicate = relationships.some(
    (r) =>
      r.relationship_type === 'spouse' &&
      ((r.person_id === personA && r.related_person_id === personB) ||
        (r.person_id === personB && r.related_person_id === personA))
  );
  if (duplicate) return { ok: false, error: 'This spouse relationship already exists.' };
  return { ok: true };
}

export function isValidDateString(value: string): boolean {
  if (!value) return true;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}
