import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import SafeImage from './SafeImage';

/** Draggable before/after comparison. Works with mouse, touch and keyboard (←/→). */
export default function BeforeAfterSlider({ before, after, title }: { before: string; after: string; title: string }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e.clientX);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setPos((p) => Math.max(0, p - 5)); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setPos((p) => Math.min(100, p + 5)); }
  };

  return (
    <div
      ref={box}
      className="relative aspect-[4/3] overflow-hidden select-none touch-pan-y cursor-ew-resize bg-[#FFF0F5]"
      onPointerDown={down}
      onPointerMove={(e) => dragging.current && moveTo(e.clientX)}
      onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }}
    >
      <SafeImage src={after} alt={`${title} — after`} loading="lazy" draggable={false} className="absolute inset-0 w-full h-full object-cover object-[center_30%]" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <SafeImage src={before} alt={`${title} — before`} loading="lazy" draggable={false} className="absolute inset-0 w-full h-full object-cover object-[center_30%]" />
      </div>
      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/55 text-white text-[10px] font-bold tracking-wider">BEFORE</span>
      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-white text-[10px] font-bold tracking-wider" style={{ background: 'var(--np-gradient)' }}>AFTER</span>
      <div className="absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
        <button
          type="button"
          role="slider"
          aria-label={`Compare before and after: ${title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={key}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center text-[#E91E63] text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63]"
        >
          ‹›
        </button>
      </div>
    </div>
  );
}
