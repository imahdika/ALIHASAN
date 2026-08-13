import React from 'react';
import { ZoomIn, ZoomOut, Maximize, Crosshair } from 'lucide-react';

interface Props {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onCenter: () => void;
  hasSelection: boolean;
}

export default function Toolbar({ onZoomIn, onZoomOut, onFit, onCenter, hasSelection }: Props) {
  return (
    <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1 bg-white/90 dark:bg-brand-900/90 backdrop-blur border border-brand-200 dark:border-brand-800 rounded-xl shadow-card p-1">
      <button title="Zoom in" className="btn-icon" onClick={onZoomIn}>
        <ZoomIn className="w-5 h-5" />
      </button>
      <button title="Zoom out" className="btn-icon" onClick={onZoomOut}>
        <ZoomOut className="w-5 h-5" />
      </button>
      <button title="Fit tree" className="btn-icon" onClick={onFit}>
        <Maximize className="w-5 h-5" />
      </button>
      <button title="Center on selected" className="btn-icon disabled:opacity-30" disabled={!hasSelection} onClick={onCenter}>
        <Crosshair className="w-5 h-5" />
      </button>
    </div>
  );
}
