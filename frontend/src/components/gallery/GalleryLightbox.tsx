import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ChevronLeft, ChevronRight, CalendarHeart, Sparkles } from 'lucide-react';
import SafeImage from '@/components/services/SafeImage';
import type { GalleryImage } from '@/lib/galleryUtils';

export interface LightboxService { serviceId: string; title: string; bookingUrl: string }

/**
 * Accessible image viewer: ←/→ keys, Esc to close, swipe on touch, background
 * scroll locked while open, focus moved in on open and restored on close.
 */
export default function GalleryLightbox({
  items, index, onIndex, onClose, categoryName, serviceFor,
}: {
  items: GalleryImage[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  categoryName: (img: GalleryImage) => string;
  serviceFor: (img: GalleryImage) => LightboxService | null;
}) {
  const img = items[index];
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const [shown, setShown] = useState(false);
  const n = items.length;
  const go = (d: number) => onIndex((index + d + n) % n);

  // focus + scroll lock + restore
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus();
    requestAnimationFrame(() => setShown(true));
    return () => { document.body.style.overflow = overflow; previous?.focus?.(); };
  }, []);

  // keyboard: arrows, escape, and a simple focus trap
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && n > 1) go(1);
      else if (e.key === 'ArrowLeft' && n > 1) go(-1);
      else if (e.key === 'Tab' && dialog.current) {
        const f = dialog.current.querySelectorAll<HTMLElement>('button, a[href]');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!img) return null;
  const service = serviceFor(img);

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lb-title"
      className={`fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 transition-opacity duration-200 ${shown ? 'opacity-100' : 'opacity-0'}`}
      style={{ background: 'rgba(24,12,20,0.88)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-5xl max-h-full flex flex-col lg:flex-row bg-white rounded-2xl overflow-hidden shadow-2xl">
        <div
          className="relative flex-1 min-h-0 bg-[#1a1016] flex items-center justify-center"
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchX.current == null || n < 2) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          <SafeImage
            key={img.imageUrl}
            src={img.imageUrl}
            alt={img.imageAlt || img.title}
            className="np-gal-lb-img w-full max-h-[56vh] lg:max-h-[82vh] object-contain"
          />
          {n > 1 && (
            <>
              <button onClick={() => go(-1)} aria-label="Previous image" className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 hover:bg-white text-[#29212A] flex items-center justify-center shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63]">
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => go(1)} aria-label="Next image" className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 hover:bg-white text-[#29212A] flex items-center justify-center shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63]">
                <ChevronRight size={20} />
              </button>
            </>
          )}
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/55 text-white text-xs" aria-live="polite">
            {index + 1} / {n}
          </span>
        </div>

        <aside className="lg:w-[320px] flex-shrink-0 p-5 flex flex-col gap-2 overflow-y-auto">
          <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#E91E63]">{categoryName(img)}</span>
          <h2 id="lb-title" className="text-xl font-bold text-[#29212A] leading-snug pr-8" style={{ fontFamily: "'Playfair Display', serif" }}>{img.title}</h2>
          {img.styleInspiration && (
            <span className="self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF0E8] text-[#C2410C] text-[11px] font-semibold">
              <Sparkles size={11} /> Style inspiration
            </span>
          )}
          {img.description && <p className="text-sm text-[#6B7280] leading-relaxed">{img.description}</p>}
          {img.customerName && <p className="text-xs text-[#6B7280]">Client: <span className="font-semibold text-[#29212A]">{img.customerName}</span></p>}
          {service && (
            <div className="mt-auto pt-3">
              <p className="text-xs text-[#6B7280] mb-2">Related service: <span className="font-semibold text-[#29212A]">{service.title}</span></p>
              <Link to={service.bookingUrl} onClick={onClose} className="np-btn-primary h-10 w-full inline-flex items-center justify-center gap-2 text-[13px]">
                <CalendarHeart size={15} /> Book This Look
              </Link>
            </div>
          )}
        </aside>

        <button ref={closeBtn} onClick={onClose} aria-label="Close" className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#29212A] flex items-center justify-center shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63]">
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
