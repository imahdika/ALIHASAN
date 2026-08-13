import React, { useEffect, useMemo, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom';
import type { Person, Relationship } from '../types';
import { buildTreeLayout, TREE_NODE_WIDTH, TREE_NODE_HEIGHT } from '../utils/treeLayout';
import PersonCard from './PersonCard';
import { Users } from 'lucide-react';

export interface TreeViewHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  fitTree: () => void;
  centerOnPerson: (personId: string) => void;
}

interface Props {
  people: Person[];
  relationships: Relationship[];
  selectedPersonId: string | null;
  isAdmin: boolean;
  editMode: boolean;
  onSelect: (p: Person) => void;
  onQuickAdd: (p: Person, relation: 'parent' | 'child' | 'spouse' | 'sibling') => void;
  onEdit: (p: Person) => void;
  onDelete: (p: Person) => void;
}

const PADDING = 120;

const TreeView = forwardRef<TreeViewHandle, Props>(function TreeView(
  { people, relationships, selectedPersonId, isAdmin, editMode, onSelect, onQuickAdd, onEdit, onDelete },
  ref
) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const zoomBehavior = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });

  const layout = useMemo(() => buildTreeLayout(people, relationships), [people, relationships]);

  const bounds = useMemo(() => {
    if (layout.nodes.length === 0) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    layout.nodes.forEach((n) => {
      const spouseWidth = n.spouses.length * TREE_NODE_WIDTH;
      minX = Math.min(minX, n.x - TREE_NODE_WIDTH / 2);
      maxX = Math.max(maxX, n.x + TREE_NODE_WIDTH / 2 + spouseWidth);
      minY = Math.min(minY, n.y);
      maxY = Math.max(maxY, n.y + TREE_NODE_HEIGHT);
    });
    return { minX, maxX, minY, maxY };
  }, [layout]);

  useEffect(() => {
    if (!wrapperRef.current) return;
    const z = zoom<HTMLDivElement, unknown>()
      .scaleExtent([0.15, 2.5])
      .on('zoom', (event) => {
        setTransform({ x: event.transform.x, y: event.transform.y, k: event.transform.k });
      });
    zoomBehavior.current = z;
    select(wrapperRef.current).call(z);
    return () => {
      if (wrapperRef.current) select(wrapperRef.current).on('.zoom', null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fitTree = () => {
    if (!wrapperRef.current || layout.nodes.length === 0) return;
    const wrapperW = wrapperRef.current.clientWidth;
    const wrapperH = wrapperRef.current.clientHeight;
    const contentW = bounds.maxX - bounds.minX + PADDING * 2;
    const contentH = bounds.maxY - bounds.minY + PADDING * 2;
    const scale = Math.min(wrapperW / contentW, wrapperH / contentH, 1.2);
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const t = zoomIdentity.translate(wrapperW / 2 - cx * scale, wrapperH / 2 - cy * scale).scale(scale);
    if (zoomBehavior.current) {
      select(wrapperRef.current).transition().duration(400).call(zoomBehavior.current.transform, t);
    }
  };

  // Auto-fit whenever the dataset size changes.
  useEffect(() => {
    const timer = setTimeout(fitTree, 50);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people.length, relationships.length]);

  const centerOnPerson = (personId: string) => {
    if (!wrapperRef.current) return;
    const node = layout.nodes.find((n) => n.person.id === personId);
    if (!node) return;
    const wrapperW = wrapperRef.current.clientWidth;
    const wrapperH = wrapperRef.current.clientHeight;
    const scale = Math.max(transform.k, 0.8);
    const t = zoomIdentity
      .translate(wrapperW / 2 - node.x * scale, wrapperH / 2 - node.y * scale)
      .scale(scale);
    if (zoomBehavior.current) {
      select(wrapperRef.current).transition().duration(500).call(zoomBehavior.current.transform, t);
    }
  };

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      if (wrapperRef.current && zoomBehavior.current) {
        select(wrapperRef.current).transition().duration(200).call(zoomBehavior.current.scaleBy, 1.3);
      }
    },
    zoomOut: () => {
      if (wrapperRef.current && zoomBehavior.current) {
        select(wrapperRef.current).transition().duration(200).call(zoomBehavior.current.scaleBy, 1 / 1.3);
      }
    },
    fitTree,
    centerOnPerson,
  }));

  if (people.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-brand-400 gap-3">
        <Users className="w-12 h-12" />
        <p className="text-sm">No family members yet.</p>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="tree-canvas flex-1 overflow-hidden relative bg-[radial-gradient(circle,theme(colors.brand.200)_1px,transparent_1px)] dark:bg-[radial-gradient(circle,theme(colors.brand.800)_1px,transparent_1px)] [background-size:24px_24px]">
      <div
        ref={innerRef}
        className="absolute top-0 left-0"
        style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`, transformOrigin: '0 0' }}
      >
        <svg
          className="absolute overflow-visible pointer-events-none"
          style={{ left: 0, top: 0 }}
          width={1}
          height={1}
        >
          <g>
            {layout.links.map((l, i) => {
              const midY = (l.y1 + l.y2) / 2;
              const path = `M ${l.x1} ${l.y1 + TREE_NODE_HEIGHT / 2.4} C ${l.x1} ${midY}, ${l.x2} ${midY}, ${l.x2} ${l.y2 - 40}`;
              return (
                <path
                  key={`${l.sourceId}-${l.targetId}-${i}`}
                  d={path}
                  fill="none"
                  className="stroke-brand-300 dark:stroke-brand-700"
                  strokeWidth={2}
                />
              );
            })}
            {layout.nodes.map((n) =>
              n.spouses.map((s) => {
                const spouseIndex = n.spouses.indexOf(s);
                const x2 = n.x + TREE_NODE_WIDTH * (spouseIndex + 1);
                if (n.person.id > s.id) return null; // draw once per pair
                return (
                  <line
                    key={`spouse-${n.person.id}-${s.id}`}
                    x1={n.x + 60}
                    y1={n.y + 30}
                    x2={x2 - 60}
                    y2={n.y + 30}
                    className="stroke-gold-500"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                );
              })
            )}
          </g>
        </svg>

        {layout.nodes.map((n) => (
          <React.Fragment key={n.person.id}>
            <div className="absolute" style={{ left: n.x - TREE_NODE_WIDTH / 2 + 15, top: n.y }}>
              <PersonCard
                person={n.person}
                isSelected={selectedPersonId === n.person.id}
                isAdmin={isAdmin}
                editMode={editMode}
                onSelect={onSelect}
                onQuickAdd={onQuickAdd}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            </div>
            {n.spouses.map((s, idx) => (
              <div
                key={s.id}
                className="absolute"
                style={{ left: n.x - TREE_NODE_WIDTH / 2 + 15 + TREE_NODE_WIDTH * (idx + 1), top: n.y }}
              >
                <PersonCard
                  person={s}
                  isSelected={selectedPersonId === s.id}
                  isAdmin={isAdmin}
                  editMode={editMode}
                  onSelect={onSelect}
                  onQuickAdd={onQuickAdd}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
});

export default TreeView;
