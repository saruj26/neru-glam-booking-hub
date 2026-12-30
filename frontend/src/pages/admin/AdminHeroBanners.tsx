import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Eye, Pencil, Copy, Trash2, GripVertical, ArrowUp, ArrowDown,
  Image as ImageIcon, Film, Upload, X, Loader2, Power, Globe, GlobeLock, CalendarClock,
  ChevronLeft, ChevronRight, MonitorPlay,
} from 'lucide-react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { toast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import {
  heroBannersApi, newHeroBanner, isLive, checkUpload, UPLOAD_RULES,
  type HeroBanner, type MediaType, type PublicHeroBanner,
} from '@/lib/heroBanners';
import { mediaUrl } from '@/lib/api';
import { HeroSlideView } from '@/components/home/HeroCarousel';

/* ─── Small UI primitives (compact admin styling) ───────────────────── */
const inputCls =
  'w-full h-10 px-3 rounded-lg border border-[#F3DCE5] bg-white text-sm text-[#29212A] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E91E63]/30 focus:border-[#E91E63]';

function Field({ label, hint, error, children, required }: { label: string; hint?: string; error?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="block text-[12px] font-semibold text-[#29212A] mb-1">
        {label} {required && <span className="text-[#E91E63]">*</span>}
      </span>
      {children}
      {error ? <span className="block text-[11px] text-red-600 mt-1">{error}</span>
        : hint ? <span className="block text-[11px] text-gray-500 mt-1">{hint}</span> : null}
    </label>
  );
}

function Pill({ tone, children }: { tone: 'green' | 'gray' | 'pink' | 'amber'; children: ReactNode }) {
  const t = {
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    gray: 'bg-gray-100 text-gray-600 ring-gray-200',
    pink: 'bg-[#FFF0F5] text-[#BE185D] ring-[#F9C6D7]',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  }[tone];
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ring-1 ${t}`}>{children}</span>;
}

/* ISO ⇄ <input type="datetime-local"> */
const toLocalInput = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');

const isSafeLink = (url?: string | null) =>
  !!url && ((url.startsWith('/') && !url.startsWith('//')) || /^https?:\/\/[^\s]+$/i.test(url));

/* ─── Media upload field ────────────────────────────────────────────── */
function MediaField({
  label, kind, value, onChange, hint, required, error,
}: { label: string; kind: MediaType; value?: string | null; onChange: (v: string) => void; hint: string; required?: boolean; error?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const pick = async (file?: File) => {
    if (!file) return;
    const problem = checkUpload(file, kind);
    if (problem) { setErr(problem); return; }
    setErr(null);
    setPct(0);
    try {
      const url = await heroBannersApi.upload(file, kind, setPct);
      onChange(url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setPct(null);
      if (ref.current) ref.current.value = '';
    }
  };

  return (
    <div>
      <span className="block text-[12px] font-semibold text-[#29212A] mb-1">
        {label} {required && <span className="text-[#E91E63]">*</span>}
      </span>
      <div className="flex gap-3 items-start">
        <div className="w-40 h-[68px] rounded-lg border border-dashed border-[#F3DCE5] bg-[#FFF7F8] overflow-hidden flex items-center justify-center flex-shrink-0">
          {value ? (
            kind === 'video'
              ? <video src={mediaUrl(value)} className="w-full h-full object-cover" muted playsInline />
              : <img src={mediaUrl(value)} alt="" className="w-full h-full object-cover" />
          ) : kind === 'video' ? <Film size={20} className="text-gray-300" /> : <ImageIcon size={20} className="text-gray-300" />}
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => ref.current?.click()} disabled={pct !== null}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold text-[#E91E63] bg-[#FFF0F5] hover:bg-[#FFE4EC] disabled:opacity-60">
              {pct !== null ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
              {value ? 'Replace' : 'Upload'}
            </button>
            {value && pct === null && (
              <button type="button" onClick={() => onChange('')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200">
                <X size={13} /> Remove
              </button>
            )}
          </div>
          {pct !== null && <Progress value={pct} className="h-1.5" />}
          <p className={`text-[11px] ${err || error ? 'text-red-600' : 'text-gray-500'}`}>{err || error || hint}</p>
        </div>
      </div>
      <input ref={ref} type="file" hidden accept={UPLOAD_RULES[kind].types.join(',')} onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}

/* ─── Preview (renders the real public slide component) ─────────────── */
function PreviewDialog({ banner, onClose }: { banner: HeroBanner | null; onClose: () => void }) {
  if (!banner) return null;
  const pub = { ...banner, id: banner.id ?? 'preview' } as PublicHeroBanner;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-6xl p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-4">
          <DialogTitle className="text-base">Preview · {banner.name || 'Untitled banner'}</DialogTitle>
          <DialogDescription className="text-xs">Exactly as it will appear on the homepage (desktop width).</DialogDescription>
        </DialogHeader>
        <div className={`np-hero relative overflow-hidden mt-2 ${banner.placement && banner.placement !== 'home' ? 'h-[300px]' : 'h-[440px]'}`}>
          <HeroSlideView banner={pub} active index={0} total={1} eager loadMedia reducedMotion={false} playing asH1={false} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Add / edit form ───────────────────────────────────────────────── */
type Errors = Partial<Record<keyof HeroBanner | 'form', string>>;

function validate(b: HeroBanner): Errors {
  const e: Errors = {};
  if (!b.name.trim()) e.name = 'Banner name is required.';
  else if (b.name.length > 80) e.name = 'Max 80 characters.';
  if (!b.heading.trim()) e.heading = 'Main heading is required.';
  else if (b.heading.length > 90) e.heading = 'Max 90 characters.';
  if ((b.highlightedHeading ?? '').length > 60) e.highlightedHeading = 'Max 60 characters.';
  if ((b.subtitle ?? '').length > 60) e.subtitle = 'Max 60 characters.';
  if ((b.description ?? '').length > 260) e.description = 'Max 260 characters.';
  if (b.mediaType === 'image' && !b.desktopImage) e.desktopImage = 'Upload a desktop cover image.';
  if (b.mediaType === 'video' && !b.videoUrl) e.videoUrl = 'Upload a video file.';
  if (b.showPrimaryButton) {
    if (!b.primaryButtonLabel?.trim()) e.primaryButtonLabel = 'Label is required.';
    if (!isSafeLink(b.primaryButtonUrl)) e.primaryButtonUrl = 'Use a route like /booking or a full http(s) URL.';
  }
  if (b.showSecondaryButton) {
    if (!b.secondaryButtonLabel?.trim()) e.secondaryButtonLabel = 'Label is required.';
    if (!isSafeLink(b.secondaryButtonUrl)) e.secondaryButtonUrl = 'Use a route like /services or a full http(s) URL.';
  }
  if (b.startsAt && b.endsAt && new Date(b.endsAt) <= new Date(b.startsAt)) e.endsAt = 'End must be after start.';
  return e;
}

const TAB_OF: Partial<Record<keyof HeroBanner, string>> = {
  name: 'content', heading: 'content', highlightedHeading: 'content', subtitle: 'content', description: 'content',
  desktopImage: 'media', videoUrl: 'media',
  primaryButtonLabel: 'buttons', primaryButtonUrl: 'buttons', secondaryButtonLabel: 'buttons', secondaryButtonUrl: 'buttons',
  endsAt: 'publish',
};

function BannerFormDialog({
  initial, onClose, onSaved, onPreview,
}: { initial: HeroBanner; onClose: () => void; onSaved: () => void; onPreview: (b: HeroBanner) => void }) {
  const [b, setB] = useState<HeroBanner>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('content');
  const set = <K extends keyof HeroBanner>(k: K, v: HeroBanner[K]) => setB((p) => ({ ...p, [k]: v }));
  const editing = !!initial.id;

  const save = async () => {
    const e = validate(b);
    setErrors(e);
    const first = Object.keys(e)[0] as keyof HeroBanner | undefined;
    if (first) { setTab(TAB_OF[first] ?? 'content'); return; }
    setSaving(true);
    try {
      if (editing) await heroBannersApi.update(initial.id!, b);
      else await heroBannersApi.create(b);
      toast({ title: editing ? 'Banner updated' : 'Banner created', description: isLive(b) ? 'It is now live on the homepage.' : 'Saved. It is not live yet (check status/schedule).' });
      onSaved();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not save the banner.' });
    } finally {
      setSaving(false);
    }
  };

  const err = (k: keyof HeroBanner) => errors[k];

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-5">
          <DialogTitle className="text-lg" style={{ fontFamily: "'Playfair Display', serif" }}>
            {editing ? 'Edit hero banner' : 'Add hero banner'}
          </DialogTitle>
          <DialogDescription className="text-xs">Recommended images: desktop 1920 × 800, mobile 1080 × 1350. Keep the left side of desktop images clear for text.</DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab} className="px-6">
          <TabsList className="w-full grid grid-cols-3 sm:grid-cols-6 h-auto bg-[#FFF0F5]">
            {[['content', 'Content'], ['media', 'Media'], ['buttons', 'Buttons'], ['design', 'Design'], ['animation', 'Animation'], ['publish', 'Publishing']].map(([v, l]) => (
              <TabsTrigger key={v} value={v} className="text-xs data-[state=active]:text-[#E91E63]">{l}</TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="content" className="space-y-3.5 pt-3">
            <Field label="Banner name" hint="Internal only — not shown on the website." error={err('name')} required>
              <input className={inputCls} value={b.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Bridal season 2027" />
            </Field>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <Field label="Main heading" error={err('heading')} required>
                <input className={inputCls} value={b.heading} onChange={(e) => set('heading', e.target.value)} placeholder="Your Beauty," />
              </Field>
              <Field label="Highlighted heading text" hint="Shown on a new line in the brand gradient." error={err('highlightedHeading')}>
                <input className={inputCls} value={b.highlightedHeading ?? ''} onChange={(e) => set('highlightedHeading', e.target.value)} placeholder="Elevated." />
              </Field>
            </div>
            <Field label="Promotional label" hint="Small pill above the heading (optional)." error={err('subtitle')}>
              <input className={inputCls} value={b.subtitle ?? ''} onChange={(e) => set('subtitle', e.target.value)} placeholder="Bridal & Occasion Makeup" />
            </Field>
            <Field label="Description" hint={`${(b.description ?? '').length}/260`} error={err('description')}>
              <textarea className={`${inputCls} h-20 py-2 resize-none`} value={b.description ?? ''} onChange={(e) => set('description', e.target.value)} />
            </Field>
            <Field label="Image alt text" hint="Describe the image for screen readers and SEO.">
              <input className={inputCls} value={b.imageAlt ?? ''} onChange={(e) => set('imageAlt', e.target.value)} />
            </Field>
          </TabsContent>

          <TabsContent value="media" className="space-y-4 pt-3">
            <div className="flex gap-2">
              {(['image', 'video'] as const).map((t) => (
                <button key={t} type="button" onClick={() => set('mediaType', t)}
                  className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold ring-1 transition ${b.mediaType === t ? 'bg-[#E91E63] text-white ring-[#E91E63]' : 'bg-white text-gray-600 ring-[#F3DCE5] hover:bg-[#FFF0F5]'}`}>
                  {t === 'image' ? <ImageIcon size={14} /> : <Film size={14} />} {t === 'image' ? 'Static image' : 'Video'}
                </button>
              ))}
            </div>
            {b.mediaType === 'video' ? (
              <>
                <MediaField label="Background video" kind="video" value={b.videoUrl} onChange={(v) => set('videoUrl', v)} hint="MP4 or WebM, up to 25 MB. Plays muted and inline." required error={err('videoUrl')} />
                <MediaField label="Poster image" kind="image" value={b.posterImage} onChange={(v) => set('posterImage', v)} hint="Shown while the video loads and when motion is reduced." />
              </>
            ) : (
              <MediaField label="Desktop cover image" kind="image" value={b.desktopImage} onChange={(v) => set('desktopImage', v)} hint="1920 × 800 recommended · JPG, PNG or WebP · max 5 MB" required error={err('desktopImage')} />
            )}
            <MediaField label="Mobile image (optional)" kind="image" value={b.mobileImage} onChange={(v) => set('mobileImage', v)} hint="1080 × 1350 recommended. Falls back to the desktop image." />
          </TabsContent>

          <TabsContent value="buttons" className="space-y-4 pt-3">
            {(['primary', 'secondary'] as const).map((which) => {
              const show = which === 'primary' ? 'showPrimaryButton' : 'showSecondaryButton';
              const lbl = which === 'primary' ? 'primaryButtonLabel' : 'secondaryButtonLabel';
              const url = which === 'primary' ? 'primaryButtonUrl' : 'secondaryButtonUrl';
              return (
                <div key={which} className="rounded-xl border border-[#F3DCE5] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold capitalize">{which} button</p>
                    <label className="flex items-center gap-2 text-xs text-gray-600">
                      Show <Switch checked={b[show]} onCheckedChange={(v) => set(show, v)} />
                    </label>
                  </div>
                  <div className={`grid sm:grid-cols-2 gap-3 ${b[show] ? '' : 'opacity-50 pointer-events-none'}`}>
                    <Field label="Label" error={err(lbl)}>
                      <input className={inputCls} value={b[lbl] ?? ''} onChange={(e) => set(lbl, e.target.value)} />
                    </Field>
                    <Field label="Link" hint="App route (/booking) or https:// URL" error={err(url)}>
                      <input className={inputCls} list="np-routes" value={b[url] ?? ''} onChange={(e) => set(url, e.target.value)} />
                    </Field>
                  </div>
                </div>
              );
            })}
            <datalist id="np-routes">
              {['/booking', '/services', '/gallery', '/beauty-tips', '/contact', '/register', '/dashboard'].map((r) => <option key={r} value={r} />)}
            </datalist>
          </TabsContent>

          <TabsContent value="design" className="space-y-4 pt-3">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Content alignment">
                <select className={inputCls} value={b.contentAlignment} onChange={(e) => set('contentAlignment', e.target.value as HeroBanner['contentAlignment'])}>
                  <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                </select>
              </Field>
              <Field label="Text colour" hint="Use Light on dark images, Dark on light images.">
                <select className={inputCls} value={b.textColor} onChange={(e) => set('textColor', e.target.value as HeroBanner['textColor'])}>
                  <option value="dark">Dark</option><option value="light">Light</option>
                </select>
              </Field>
              <Field label="Background colour" hint="Shown behind the image and on mobile.">
                <div className="flex gap-2">
                  <input type="color" className="h-10 w-12 rounded-lg border border-[#F3DCE5] p-1" value={b.backgroundColor || '#FFF1F2'} onChange={(e) => set('backgroundColor', e.target.value)} />
                  <input className={inputCls} value={b.backgroundColor ?? ''} onChange={(e) => set('backgroundColor', e.target.value)} />
                </div>
              </Field>
              <Field label="Overlay colour">
                <div className="flex gap-2">
                  <input type="color" className="h-10 w-12 rounded-lg border border-[#F3DCE5] p-1" value={b.overlayColor || '#000000'} onChange={(e) => set('overlayColor', e.target.value)} />
                  <input className={inputCls} value={b.overlayColor ?? ''} onChange={(e) => set('overlayColor', e.target.value)} />
                </div>
              </Field>
            </div>
            <Field label={`Overlay opacity · ${Math.round(b.overlayOpacity * 100)}%`} hint="Darkens/tints the image to improve text contrast (0–80%).">
              <Slider className="mt-2" min={0} max={0.8} step={0.05} value={[b.overlayOpacity]} onValueChange={([v]) => set('overlayOpacity', v)} />
            </Field>
            <Field label={`Image vertical focus · ${b.imageFocusY ?? 15}%`} hint="Which part of the photo stays visible when the wide hero crops it: 0% = top (keeps heads and hair), 50% = centre, 100% = bottom.">
              <Slider className="mt-2" min={0} max={100} step={5} value={[b.imageFocusY ?? 15]} onValueChange={([v]) => set('imageFocusY', v)} />
            </Field>
            <Field label="Gradient background (optional)" hint="e.g. linear-gradient(135deg, #FFE4EC, #FFEDD5). Overrides the background colour.">
              <input className={inputCls} value={b.backgroundGradient ?? ''} onChange={(e) => set('backgroundGradient', e.target.value)} />
            </Field>
          </TabsContent>

          <TabsContent value="animation" className="space-y-4 pt-3">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Animation type" hint="Parallax follows the mouse on desktop only.">
                <select className={inputCls} value={b.animationType} onChange={(e) => set('animationType', e.target.value as HeroBanner['animationType'])}>
                  <option value="none">None</option><option value="parallax">3D Parallax</option><option value="floating">Floating</option>
                  <option value="kenburns">Ken Burns zoom</option><option value="fade">Fade</option>
                </select>
              </Field>
              <Field label="Animation speed">
                <select className={inputCls} value={b.animationSpeed} onChange={(e) => set('animationSpeed', e.target.value as HeroBanner['animationSpeed'])}>
                  <option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option>
                </select>
              </Field>
            </div>
            <Field label={`Slide duration · ${b.slideDuration}s`} hint="How long this slide stays before the next one (3–20 s).">
              <Slider className="mt-2" min={3} max={20} step={1} value={[b.slideDuration]} onValueChange={([v]) => set('slideDuration', v)} />
            </Field>
            <div className={`grid sm:grid-cols-2 gap-3 ${b.mediaType === 'video' ? '' : 'opacity-50 pointer-events-none'}`}>
              <label className="flex items-center justify-between rounded-xl border border-[#F3DCE5] px-4 h-11 text-sm">Video autoplay <Switch checked={b.videoAutoplay} onCheckedChange={(v) => set('videoAutoplay', v)} /></label>
              <label className="flex items-center justify-between rounded-xl border border-[#F3DCE5] px-4 h-11 text-sm">Loop video <Switch checked={b.videoLoop} onCheckedChange={(v) => set('videoLoop', v)} /></label>
            </div>
          </TabsContent>

          <TabsContent value="publish" className="space-y-4 pt-3">
            <Field label="Show on" hint="Homepage banners rotate in the carousel; the Services page shows the first live banner.">
              <select className={inputCls} value={b.placement ?? 'home'} onChange={(e) => set('placement', e.target.value as HeroBanner['placement'])}>
                <option value="home">Homepage carousel</option>
                <option value="services">Services page hero</option>
                <option value="gallery">Gallery page hero</option>
                <option value="tips">Beauty Tips page hero</option>
                <option value="contact">Contact page hero</option>
              </select>
            </Field>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Display order" hint="Lower numbers show first.">
                <input type="number" min={1} className={inputCls} value={b.displayOrder} onChange={(e) => set('displayOrder', Math.max(1, Number(e.target.value) || 1))} />
              </Field>
              <Field label="Publication">
                <select className={inputCls} value={b.publicationStatus} onChange={(e) => set('publicationStatus', e.target.value as HeroBanner['publicationStatus'])}>
                  <option value="draft">Draft</option><option value="published">Published</option>
                </select>
              </Field>
              <label className="block">
                <span className="block text-[12px] font-semibold mb-1">Active</span>
                <span className="flex items-center h-10 gap-2 text-sm text-gray-600"><Switch checked={b.isActive} onCheckedChange={(v) => set('isActive', v)} /> {b.isActive ? 'Active' : 'Inactive'}</span>
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Start (optional)" hint="Leave empty to start immediately.">
                <input type="datetime-local" className={inputCls} value={toLocalInput(b.startsAt)} onChange={(e) => set('startsAt', fromLocalInput(e.target.value))} />
              </Field>
              <Field label="End (optional)" hint="Leave empty to run indefinitely." error={err('endsAt')}>
                <input type="datetime-local" className={inputCls} value={toLocalInput(b.endsAt)} onChange={(e) => set('endsAt', fromLocalInput(e.target.value))} />
              </Field>
            </div>
            <p className={`text-xs rounded-lg px-3 py-2 ${isLive(b) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {isLive(b) ? 'This banner will be live on the homepage as soon as you save.' : 'This banner will not be visible until it is Active, Published and inside its schedule.'}
            </p>
          </TabsContent>
        </Tabs>

        {errors.form && <p className="mx-6 mt-3 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">{errors.form}</p>}

        <DialogFooter className="px-6 py-4 mt-3 border-t border-[#F3DCE5] gap-2 sm:gap-2">
          <button type="button" onClick={() => onPreview(b)} className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg text-sm font-semibold text-[#E91E63] bg-[#FFF0F5] hover:bg-[#FFE4EC] sm:mr-auto">
            <MonitorPlay size={15} /> Preview
          </button>
          <button type="button" onClick={onClose} disabled={saving} className="h-10 px-4 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
          <button type="button" onClick={save} disabled={saving} className="np-btn-primary inline-flex items-center justify-center gap-2 h-10 px-5 disabled:opacity-70">
            {saving && <Loader2 size={15} className="animate-spin" />} {editing ? 'Save changes' : 'Create banner'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Page ──────────────────────────────────────────────────────────── */
const PAGE_SIZE = 8;

export default function AdminHeroBanners() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [placement, setPlacement] = useState<'all' | 'home' | 'services' | 'gallery' | 'tips' | 'contact'>('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<HeroBanner | null>(null);
  const [preview, setPreview] = useState<HeroBanner | null>(null);
  const [toDelete, setToDelete] = useState<HeroBanner | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const dragId = useRef<string | null>(null);

  useEffect(() => { if (!localStorage.getItem('neru-admin-auth')) navigate('/admin'); }, [navigate]);

  const load = async () => {
    try {
      setLoadError(null);
      setBanners(await heroBannersApi.list());
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not load banners.';
      setLoadError(/401|403/.test(msg) ? 'Your admin session has expired. Please sign in again.' : msg);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  /** Re-fetch the admin list and tell any open homepage query to refresh. */
  const refresh = async () => {
    await load();
    qc.invalidateQueries({ queryKey: ['hero-banners'] });
  };

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return banners.filter((b) => {
      if (s && !b.name.toLowerCase().includes(s) && !b.heading.toLowerCase().includes(s)) return false;
      if (placement !== 'all' && (b.placement ?? 'home') !== placement) return false;
      if (status === 'live') return isLive(b);
      if (status === 'active') return b.isActive;
      if (status === 'inactive') return !b.isActive;
      if (status === 'published') return b.publicationStatus === 'published';
      if (status === 'draft') return b.publicationStatus === 'draft';
      return true;
    });
  }, [banners, search, status, placement]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const canReorder = !search.trim() && status === 'all' && placement === 'all';

  const run = async (id: string, fn: () => Promise<unknown>, ok: string) => {
    setBusyId(id);
    try { await fn(); toast({ title: ok }); await refresh(); }
    catch (e) { toast({ title: 'Action failed', description: e instanceof Error ? e.message : undefined, variant: 'destructive' }); }
    finally { setBusyId(null); }
  };

  const saveOrder = async (ordered: HeroBanner[]) => {
    setBanners(ordered.map((b, i) => ({ ...b, displayOrder: i + 1 })));   // optimistic
    try {
      await heroBannersApi.reorder(ordered.map((b) => b.id!));
      qc.invalidateQueries({ queryKey: ['hero-banners'] });
      toast({ title: 'Display order updated' });
    } catch (e) {
      toast({ title: 'Could not save order', description: e instanceof Error ? e.message : undefined, variant: 'destructive' });
      await load();
    }
  };
  const move = (id: string, delta: number) => {
    const i = banners.findIndex((b) => b.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= banners.length) return;
    const next = [...banners];
    [next[i], next[j]] = [next[j], next[i]];
    saveOrder(next);
  };
  const onDrop = (targetId: string) => {
    const from = banners.findIndex((b) => b.id === dragId.current);
    const to = banners.findIndex((b) => b.id === targetId);
    dragId.current = null;
    if (from < 0 || to < 0 || from === to) return;
    const next = [...banners];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    saveOrder(next);
  };

  const liveCount = banners.filter((b) => isLive(b) && (b.placement ?? 'home') === 'home').length;
  const iconBtn = 'w-8 h-8 inline-flex items-center justify-center rounded-lg text-gray-500 hover:text-[#E91E63] hover:bg-[#FFF0F5] transition disabled:opacity-40';

  return (
    <AdminLayout>
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E91E63]">Website Management</p>
            <h1 className="text-2xl font-bold text-[#29212A]" style={{ fontFamily: "'Playfair Display', serif" }}>Hero Banners</h1>
            <p className="text-sm text-gray-500 mt-0.5">{liveCount} live on the homepage · {banners.length} total</p>
          </div>
          <button onClick={() => setEditing(newHeroBanner(banners.length + 1, placement === 'all' ? 'home' : placement))} className="np-btn-primary inline-flex items-center justify-center gap-2 h-10 px-4">
            <Plus size={16} /> Add banner
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className={`${inputCls} pl-9`} placeholder="Search by name or heading…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className={`${inputCls} sm:w-48`} value={placement} onChange={(e) => { setPlacement(e.target.value as typeof placement); setPage(1); }} aria-label="Page">
            <option value="all">All pages</option>
            <option value="home">Homepage</option>
            <option value="services">Services page</option>
            <option value="gallery">Gallery page</option>
            <option value="tips">Beauty Tips page</option>
            <option value="contact">Contact page</option>
          </select>
          <select className={`${inputCls} sm:w-48`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="all">All banners</option>
            <option value="live">Live now</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-[#F3DCE5] shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-[#E91E63]" /></div>
          ) : loadError ? (
            <div className="p-8 text-center text-sm text-red-700">
              {loadError}
              <div className="mt-3"><button onClick={() => navigate('/admin')} className="np-link underline">Go to admin login</button></div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <ImageIcon className="mx-auto text-gray-300" size={32} />
              <p className="mt-2 text-sm text-gray-500">{banners.length ? 'No banners match your filters.' : 'No hero banners yet. The homepage shows a default hero until you add one.'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#FDEEF3] text-[11px] uppercase tracking-wider text-[#29212A]">
                  <tr>
                    <th className="w-8" />
                    <th className="text-left px-3 py-2.5 font-semibold">Banner</th>
                    <th className="text-left px-3 py-2.5 font-semibold hidden md:table-cell">Order</th>
                    <th className="text-left px-3 py-2.5 font-semibold">Status</th>
                    <th className="text-left px-3 py-2.5 font-semibold hidden lg:table-cell">Visibility</th>
                    <th className="text-left px-3 py-2.5 font-semibold hidden xl:table-cell">Updated</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b) => {
                    const id = b.id!;
                    const live = isLive(b);
                    const thumb = mediaUrl(b.mediaType === 'video' ? b.posterImage || b.desktopImage : b.desktopImage);
                    const absIdx = banners.findIndex((x) => x.id === id);
                    return (
                      <tr
                        key={id}
                        draggable={canReorder}
                        onDragStart={() => { dragId.current = id; }}
                        onDragOver={(e) => canReorder && e.preventDefault()}
                        onDrop={() => canReorder && onDrop(id)}
                        className={`border-t border-[#F3DCE5] hover:bg-[#FFF7F8] ${busyId === id ? 'opacity-60' : ''}`}
                      >
                        <td className="pl-2 text-gray-300">{canReorder && <GripVertical size={16} className="cursor-grab" aria-hidden="true" />}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <div className="relative w-24 h-12 rounded-lg overflow-hidden bg-[#FFF0F5] flex-shrink-0">
                              {thumb && <img src={thumb} alt="" className="w-full h-full object-cover" loading="lazy" />}
                              {b.mediaType === 'video' && <Film size={12} className="absolute bottom-1 right-1 text-white drop-shadow" />}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#29212A] truncate">{b.name}{b.placement && b.placement !== 'home' && <span className="ml-1.5 align-middle text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFEDD5] text-[#C2410C]">{b.placement === 'services' ? 'Services page' : b.placement === 'tips' ? 'Beauty Tips page' : b.placement === 'contact' ? 'Contact page' : 'Gallery page'}</span>}</p>
                              <p className="text-xs text-gray-500 truncate max-w-[260px]">{b.heading} {b.highlightedHeading}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 hidden md:table-cell">
                          <div className="flex items-center gap-1">
                            <span className="w-6 text-center font-semibold">{b.displayOrder}</span>
                            {canReorder && (
                              <>
                                <button className={iconBtn} disabled={absIdx === 0} onClick={() => move(id, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
                                <button className={iconBtn} disabled={absIdx === banners.length - 1} onClick={() => move(id, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {live && <Pill tone="green">● Live</Pill>}
                            <Pill tone={b.isActive ? 'pink' : 'gray'}>{b.isActive ? 'Active' : 'Inactive'}</Pill>
                            <Pill tone={b.publicationStatus === 'published' ? 'pink' : 'amber'}>{b.publicationStatus === 'published' ? 'Published' : 'Draft'}</Pill>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-gray-500 hidden lg:table-cell">
                          {b.startsAt || b.endsAt ? (
                            <span className="inline-flex items-start gap-1"><CalendarClock size={13} className="mt-0.5 flex-shrink-0" />
                              <span>{b.startsAt ? fmt(b.startsAt) : 'Now'}<br />→ {b.endsAt ? fmt(b.endsAt) : 'No end'}</span>
                            </span>
                          ) : 'Always'}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-gray-500 hidden xl:table-cell whitespace-nowrap">{fmt(b.updatedAt)}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex justify-end gap-0.5">
                            <button className={iconBtn} title="Preview" aria-label="Preview" onClick={() => setPreview(b)}><Eye size={15} /></button>
                            <button className={iconBtn} title="Edit" aria-label="Edit" onClick={() => setEditing(b)}><Pencil size={15} /></button>
                            <button className={iconBtn} title="Duplicate" aria-label="Duplicate" disabled={busyId === id}
                              onClick={() => run(id, () => heroBannersApi.duplicate(id), 'Banner duplicated as a draft')}><Copy size={15} /></button>
                            <button className={iconBtn} title={b.isActive ? 'Deactivate' : 'Activate'} aria-label={b.isActive ? 'Deactivate' : 'Activate'} disabled={busyId === id}
                              onClick={() => run(id, () => heroBannersApi.setStatus(id, { isActive: !b.isActive }), b.isActive ? 'Banner deactivated' : 'Banner activated')}>
                              <Power size={15} className={b.isActive ? 'text-emerald-600' : ''} />
                            </button>
                            <button className={iconBtn} title={b.publicationStatus === 'published' ? 'Unpublish' : 'Publish'} aria-label={b.publicationStatus === 'published' ? 'Unpublish' : 'Publish'} disabled={busyId === id}
                              onClick={() => run(id, () => heroBannersApi.setStatus(id, { publicationStatus: b.publicationStatus === 'published' ? 'draft' : 'published' }), b.publicationStatus === 'published' ? 'Banner unpublished' : 'Banner published')}>
                              {b.publicationStatus === 'published' ? <Globe size={15} className="text-[#E91E63]" /> : <GlobeLock size={15} />}
                            </button>
                            <button className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} title="Delete" aria-label="Delete" onClick={() => setToDelete(b)}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !loadError && filtered.length > 0 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-[#F3DCE5] text-xs text-gray-500">
              <span>{canReorder ? 'Drag rows or use the arrows to change order.' : 'Clear search and filters to reorder.'}</span>
              {pages > 1 && (
                <div className="flex items-center gap-1">
                  <button className={iconBtn} disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={15} /></button>
                  <span>Page {page} of {pages}</span>
                  <button className={iconBtn} disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={15} /></button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {editing && (
        <BannerFormDialog
          key={editing.id ?? 'new'}
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await refresh(); }}
          onPreview={setPreview}
        />
      )}
      <PreviewDialog banner={preview} onClose={() => setPreview(null)} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{toDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The banner is removed from the homepage immediately and its uploaded files are deleted (unless another banner uses them). This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => { const b = toDelete!; setToDelete(null); run(b.id!, () => heroBannersApi.remove(b.id!), 'Banner deleted'); }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
