import { hierarchy, tree, type HierarchyPointNode } from 'd3-hierarchy';
import type { Person, Relationship } from '../types';

export interface LayoutNode {
  person: Person;
  x: number;
  y: number;
  spouses: Person[];
}

export interface LayoutLink {
  sourceId: string;
  targetId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface TreeLayoutResult {
  nodes: LayoutNode[];
  links: LayoutLink[];
  width: number;
  height: number;
}

interface RawNode {
  id: string;
  children: RawNode[];
}

const NODE_WIDTH = 240;
const NODE_HEIGHT = 300;

export function buildTreeLayout(people: Person[], relationships: Relationship[]): TreeLayoutResult {
  if (people.length === 0) {
    return { nodes: [], links: [], width: 0, height: 0 };
  }

  const peopleById = new Map(people.map((p) => [p.id, p]));
  const childrenOf = new Map<string, string[]>();
  const parentsOf = new Map<string, string[]>();
  const spousesOf = new Map<string, string[]>();

  relationships.forEach((r) => {
    if (r.relationship_type === 'parent') {
      if (!peopleById.has(r.person_id) || !peopleById.has(r.related_person_id)) return;
      if (!childrenOf.has(r.person_id)) childrenOf.set(r.person_id, []);
      childrenOf.get(r.person_id)!.push(r.related_person_id);
      if (!parentsOf.has(r.related_person_id)) parentsOf.set(r.related_person_id, []);
      parentsOf.get(r.related_person_id)!.push(r.person_id);
    } else if (r.relationship_type === 'spouse') {
      if (!peopleById.has(r.person_id) || !peopleById.has(r.related_person_id)) return;
      if (!spousesOf.has(r.person_id)) spousesOf.set(r.person_id, []);
      spousesOf.get(r.person_id)!.push(r.related_person_id);
      if (!spousesOf.has(r.related_person_id)) spousesOf.set(r.related_person_id, []);
      spousesOf.get(r.related_person_id)!.push(r.person_id);
    }
  });

  const visited = new Set<string>();

  function buildNode(id: string): RawNode | null {
    if (visited.has(id)) return null;
    visited.add(id);
    const kids = (childrenOf.get(id) || []).filter((cid) => !visited.has(cid));
    return { id, children: kids.map(buildNode).filter((n): n is RawNode => n !== null) };
  }

  const noParentPeople = people.filter((p) => !parentsOf.has(p.id) || parentsOf.get(p.id)!.length === 0);

  // A spouse who has no recorded ancestry of their own ("married in") is attached directly
  // beside their partner's card instead of being placed as a separate independent branch,
  // which avoids the same person appearing twice in the chart.
  const claimedAsSpouse = new Set<string>();
  noParentPeople.forEach((p) => {
    if (claimedAsSpouse.has(p.id)) return;
    const spouseIds = spousesOf.get(p.id) || [];
    for (const sid of spouseIds) {
      const spouseHasNoParents = !parentsOf.has(sid) || parentsOf.get(sid)!.length === 0;
      if (spouseHasNoParents && sid !== p.id && !claimedAsSpouse.has(sid)) {
        claimedAsSpouse.add(sid);
        break;
      }
    }
  });
  claimedAsSpouse.forEach((id) => visited.add(id));

  // Roots: people with no recorded parents (and not already attached as a spouse), placed
  // first for a stable, sensible ordering.
  const roots = noParentPeople.filter((p) => !claimedAsSpouse.has(p.id));
  const rawRoots: RawNode[] = [];
  roots.forEach((r) => {
    const node = buildNode(r.id);
    if (node) rawRoots.push(node);
  });
  // Anyone left over (e.g. cyclic or orphaned data) still gets rendered as their own root.
  people.forEach((p) => {
    if (!visited.has(p.id)) {
      const node = buildNode(p.id);
      if (node) rawRoots.push(node);
    }
  });

  const virtualRoot: RawNode = { id: '__root__', children: rawRoots };
  const root = hierarchy<RawNode>(virtualRoot, (d) => d.children);
  const layout = tree<RawNode>().nodeSize([NODE_WIDTH, NODE_HEIGHT]);
  layout(root);

  const positions = new Map<string, { x: number; y: number }>();
  root.descendants().forEach((d: HierarchyPointNode<RawNode>) => {
    if (d.data.id === '__root__') return;
    positions.set(d.data.id, { x: d.x, y: d.y });
  });

  const nodes: LayoutNode[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  positions.forEach((pos, id) => {
    const person = peopleById.get(id);
    if (!person) return;
    const spouseIds = spousesOf.get(id) || [];
    const spouses = spouseIds.map((sid) => peopleById.get(sid)).filter((p): p is Person => Boolean(p));
    nodes.push({ person, x: pos.x, y: pos.y, spouses });
    minX = Math.min(minX, pos.x - NODE_WIDTH);
    maxX = Math.max(maxX, pos.x + NODE_WIDTH * (1 + spouses.length));
    minY = Math.min(minY, pos.y);
    maxY = Math.max(maxY, pos.y + NODE_HEIGHT);
  });

  const links: LayoutLink[] = [];
  root.links().forEach((l) => {
    if (l.source.data.id === '__root__') return;
    const s = positions.get(l.source.data.id);
    const t = positions.get(l.target.data.id);
    if (s && t) {
      links.push({ sourceId: l.source.data.id, targetId: l.target.data.id, x1: s.x, y1: s.y, x2: t.x, y2: t.y });
    }
  });

  return {
    nodes,
    links,
    width: Number.isFinite(maxX) ? maxX - minX : 0,
    height: Number.isFinite(maxY) ? maxY - minY : 0,
  };
}

export const TREE_NODE_WIDTH = NODE_WIDTH;
export const TREE_NODE_HEIGHT = NODE_HEIGHT;
