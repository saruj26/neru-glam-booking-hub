import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Pencil, Trash2, Loader2, Upload, X, Star, ArrowUp, ArrowDown, ExternalLink,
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
import { Progress } from '@/components/ui/progress';
import SafeImage from '@/components/services/SafeImage';
import { serviceCategoriesApi } from '@/lib/apiService';
import type { ServiceCategory } from '@/lib/galleryUtils';
import {
  servicesApi, packagesApi, newService, newPackage, formatPrice, formatDuration, checkImage,
  type SalonService, type ServicePackage, type PackageIcon,
} from '@/lib/services';

const inputCls =
  'w-full h-10 px-3 rounded-lg border border-[#F3DCE5] bg-white text-sm text-[#29212A] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E91E63]/30 focus:border-[#E91E63]';
const iconBtn = 'w-8 h-8 inline-flex items-center justify-center rounded-lg text-gray-500 hover:text-[#E91E63] hover:bg-[#FFF0F5] transition disabled:opacity-40';

function Field({ label, hint, error, children, required }: { label: string; hint?: string; error?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="block text-[12px] font-semibold text-[#29212A] mb-1">{label} {required && <span className="text-[#E91E63]">*</span>}</span>
      {children}
      {error ? <span className="block text-[11px] text-red-600 mt-1">{error}</span> : hint ? <span className="block text-[11px] text-gray-500 mt-1">{hint}</span> : null}
    </label>
  );
}

const errMsg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const numOrNull = (v: string) => (v.trim() === '' ? null : Number(v));

/* ─── Images: upload, reorder, remove (first image = cover) ─────────── */
function ImagesField({ images, onChange, error }: { images: string[]; onChange: (v: string[]) => void; error?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setErr(null);
    const added: string[] = [];
    for (const file of Array.from(files)) {
      const problem = checkImage(file);
      if (problem) { setErr(`${file.name}: ${problem}`); continue; }
      setPct(0);
      try { added.push(await servicesApi.upload(file, setPct)); }
      catch (e) { setErr(errMsg(e, 'Upload failed.')); }
    }
    setPct(null);
    if (ref.current) ref.current.value = '';
    if (added.length) onChange([...images, ...added]);
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <span className="block text-[12px] font-semibold text-[#29212A] mb-1">Images <span className="text-[#E91E63]">*</span></span>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {images.map((src, i) => (
          <div key={src} className="relative group rounded-lg overflow-hidden border border-[#F3DCE5] aspect-[4/3]">
            <SafeImage src={src} alt="" className="w-full h-full object-cover" />
            {i === 0 && <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#E91E63] text-white text-[9px] font-bold">COVER</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/45 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
              <button type="button" className="p-1 text-white disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move left"><ArrowUp size={13} className="-rotate-90" /></button>
              <button type="button" className="p-1 text-white" onClick={() => onChange(images.filter((_, k) => k !== i))} aria-label="Remove image"><X size={13} /></button>
              <button type="button" className="p-1 text-white disabled:opacity-30" disabled={i === images.length - 1} onClick={() => move(i, 1)} aria-label="Move right"><ArrowDown size={13} className="-rotate-90" /></button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => ref.current?.click()} disabled={pct !== null}
          className="aspect-[4/3] rounded-lg border border-dashed border-[#F3DCE5] bg-[#FFF7F8] flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[#E91E63] hover:bg-[#FFF0F5] disabled:opacity-60">
          {pct !== null ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {pct !== null ? `${pct}%` : 'Upload'}
        </button>
      </div>
      {pct !== null && <Progress value={pct} className="h-1.5 mt-2" />}
      <p className={`text-[11px] mt-1 ${err || error ? 'text-red-600' : 'text-gray-500'}`}>{err || error || 'JPG, PNG or WebP · max 5 MB · the first image is the cover.'}</p>
      <input ref={ref} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files)} />
    </div>
  );
}

/* ─── Service dialog ────────────────────────────────────────────────── */
function ServiceDialog({ initial, categories, onClose, onSaved }: { initial: SalonService; categories: ServiceCategory[]; onClose: () => void; onSaved: () => void }) {
  const [s, setS] = useState<SalonService>({ ...initial, images: initial.images?.length ? initial.images : initial.image ? [initial.image] : [] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof SalonService>(k: K, v: SalonService[K]) => setS((p) => ({ ...p, [k]: v }));
  const editing = !!initial.serviceId;

  const save = async () => {
    const e: Record<string, string> = {};
    if (s.title.trim().length < 2) e.title = 'Title must be at least 2 characters.';
    if (s.description.trim().length < 10) e.description = 'Description must be at least 10 characters.';
    if (!s.category) e.category = 'Choose a category.';
    if (s.price != null && (Number.isNaN(s.price) || s.price < 0)) e.price = 'Enter a valid amount.';
    if (s.durationMinutes != null && (Number.isNaN(s.durationMinutes) || s.durationMinutes < 5)) e.durationMinutes = 'Minimum 5 minutes.';
    if (!s.images.length) e.images = 'Upload at least one image.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const body = { ...s, image: s.images[0] };
      if (editing) await servicesApi.update(initial.serviceId, body); else await servicesApi.create(body);
      toast({ title: editing ? 'Service updated' : 'Service added', description: s.active ? 'Changes are live on the Services page.' : 'Saved as inactive (hidden from the public).' });
      onSaved();
    } catch (err) {
      setErrors({ form: errMsg(err, 'Could not save the service.') });
    } finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: "'Playfair Display', serif" }}>{editing ? 'Edit service' : 'Add service'}</DialogTitle>
          <DialogDescription className="text-xs">Prices are in Sri Lankan Rupees (LKR). Leave price empty to show “Price on request”.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <Field label="Service title" error={errors.title} required>
            <input className={inputCls} value={s.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field label="Description" hint={`${s.description.length}/600 — the Services page shows the first two lines.`} error={errors.description} required>
            <textarea className={`${inputCls} h-24 py-2 resize-none`} maxLength={600} value={s.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Category" error={errors.category} required>
              <select className={inputCls} value={s.category} onChange={(e) => set('category', e.target.value)}>
                <option value="">Select…</option>
                {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}{c.active ? '' : ' (inactive)'}</option>)}
              </select>
            </Field>
            <Field label="Starting price (Rs.)" error={errors.price}>
              <input type="number" min={0} step={100} className={inputCls} value={s.price ?? ''} onChange={(e) => set('price', numOrNull(e.target.value))} placeholder="e.g. 5000" />
            </Field>
            <Field label="Duration (minutes)" error={errors.durationMinutes} hint="Optional">
              <input type="number" min={5} step={5} className={inputCls} value={s.durationMinutes ?? ''} onChange={(e) => set('durationMinutes', numOrNull(e.target.value))} />
            </Field>
          </div>
          <ImagesField images={s.images} onChange={(v) => set('images', v)} error={errors.images} />
          <label className="flex items-center justify-between rounded-xl border border-[#F3DCE5] px-4 h-11 text-sm">
            Visible on the website <Switch checked={s.active} onCheckedChange={(v) => set('active', v)} />
          </label>
          {errors.form && <p className="text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">{errors.form}</p>}
        </div>
        <DialogFooter className="gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="h-10 px-4 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
          <button type="button" onClick={save} disabled={saving} className="np-btn-primary inline-flex items-center justify-center gap-2 h-10 px-5 disabled:opacity-70">
            {saving && <Loader2 size={15} className="animate-spin" />} {editing ? 'Save changes' : 'Add service'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Package dialog ────────────────────────────────────────────────── */
function PackageDialog({ initial, categories, onClose, onSaved }: { initial: ServicePackage; categories: ServiceCategory[]; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState<ServicePackage>(initial);
  const [featuresText, setFeaturesText] = useState(initial.features.join('\n'));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof ServicePackage>(k: K, v: ServicePackage[K]) => setP((x) => ({ ...x, [k]: v }));
  const editing = !!initial.packageId;

  const save = async () => {
    const e: Record<string, string> = {};
    if (p.name.trim().length < 2) e.name = 'Name must be at least 2 characters.';
    if (p.price != null && (Number.isNaN(p.price) || p.price < 0)) e.price = 'Enter a valid amount.';
    if (p.durationMinutes != null && (Number.isNaN(p.durationMinutes) || p.durationMinutes < 5)) e.durationMinutes = 'Minimum 5 minutes.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const body = { ...p, features: featuresText.split('\n').map((f) => f.trim()).filter(Boolean) };
      if (editing) await packagesApi.update(initial.packageId!, body); else await packagesApi.create(body);
      toast({ title: editing ? 'Package updated' : 'Package added' });
      onSaved();
    } catch (err) {
      setErrors({ form: errMsg(err, 'Could not save the package.') });
    } finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: "'Playfair Display', serif" }}>{editing ? 'Edit package' : 'Add package'}</DialogTitle>
          <DialogDescription className="text-xs">Shown in “Packages & Pricing” on the Services page. Prices in LKR.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <Field label="Package name" error={errors.name} required><input className={inputCls} value={p.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Subtitle"><input className={inputCls} value={p.subtitle} onChange={(e) => set('subtitle', e.target.value)} placeholder="e.g. Occasion Ready" /></Field>
          </div>
          <Field label="Short description" hint={`${p.description.length}/300`}>
            <textarea className={`${inputCls} h-20 py-2 resize-none`} maxLength={300} value={p.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Starting price (Rs.)" error={errors.price} hint="Empty = “Price on request”">
              <input type="number" min={0} step={100} className={inputCls} value={p.price ?? ''} onChange={(e) => set('price', numOrNull(e.target.value))} />
            </Field>
            <Field label="Session (minutes)" error={errors.durationMinutes} hint="Optional">
              <input type="number" min={5} step={5} className={inputCls} value={p.durationMinutes ?? ''} onChange={(e) => set('durationMinutes', numOrNull(e.target.value))} />
            </Field>
            <Field label="Icon">
              <select className={inputCls} value={p.icon} onChange={(e) => set('icon', e.target.value as PackageIcon)}>
                {(['layers', 'star', 'crown', 'sparkles', 'heart'] as const).map((i) => <option key={i} value={i}>{i[0].toUpperCase() + i.slice(1)}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Included treatments" hint="One per line (up to 15).">
            <textarea className={`${inputCls} h-32 py-2`} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} />
          </Field>
          <div className="grid sm:grid-cols-2 gap-3.5">
            <Field label="Booking category" hint="Pre-selected when a customer books this package.">
              <select className={inputCls} value={p.bookingCategory} onChange={(e) => set('bookingCategory', e.target.value)}>
                {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Highlight label" hint="Shown only when Featured is on, e.g. Recommended.">
              <input className={inputCls} maxLength={24} value={p.badge} onChange={(e) => set('badge', e.target.value)} />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between rounded-xl border border-[#F3DCE5] px-4 h-11 text-sm">Featured (highlighted) <Switch checked={p.featured} onCheckedChange={(v) => set('featured', v)} /></label>
            <label className="flex items-center justify-between rounded-xl border border-[#F3DCE5] px-4 h-11 text-sm">Visible on the website <Switch checked={p.active} onCheckedChange={(v) => set('active', v)} /></label>
          </div>
          {errors.form && <p className="text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">{errors.form}</p>}
        </div>
        <DialogFooter className="gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="h-10 px-4 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
          <button type="button" onClick={save} disabled={saving} className="np-btn-primary inline-flex items-center justify-center gap-2 h-10 px-5 disabled:opacity-70">
            {saving && <Loader2 size={15} className="animate-spin" />} {editing ? 'Save changes' : 'Add package'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ═══ Page ═════════════════════════════════════════════════════════════ */
export default function AdminServices() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState('services');
  const [services, setServices] = useState<SalonService[]>([]);
  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [editService, setEditService] = useState<SalonService | null>(null);
  const [editPackage, setEditPackage] = useState<ServicePackage | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'service' | 'package'; id: string; name: string } | null>(null);

  useEffect(() => { if (!localStorage.getItem('neru-admin-auth')) navigate('/admin'); }, [navigate]);

  const load = async () => {
    try {
      setLoadError(null);
      const [s, p, c] = await Promise.all([servicesApi.list(true), packagesApi.list(true), serviceCategoriesApi.getAll()]);
      setServices(s); setPackages(p); setCategories(c);
    } catch (e) {
      const m = errMsg(e, 'Could not load services.');
      setLoadError(/401|403|unauthor/i.test(m) ? 'Your admin session has expired. Please sign in again.' : m);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const refresh = async () => {
    await load();
    qc.invalidateQueries({ queryKey: ['services'] });
    qc.invalidateQueries({ queryKey: ['service-packages'] });
  };

  const catName = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, c.name])), [categories]);
  const filtered = services.filter((s) => {
    const q = search.trim().toLowerCase();
    return (catFilter === 'all' || s.category === catFilter) && (!q || s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q));
  });

  const toggleService = async (s: SalonService) => {
    try { await servicesApi.update(s.serviceId, { ...s, active: !s.active }); toast({ title: s.active ? 'Service hidden' : 'Service visible' }); await refresh(); }
    catch (e) { toast({ title: 'Update failed', description: errMsg(e, ''), variant: 'destructive' }); }
  };

  const movePackage = async (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= packages.length) return;
    const a = packages[i], b = packages[j];
    try {
      await Promise.all([packagesApi.update(a.packageId!, { ...a, order: b.order }), packagesApi.update(b.packageId!, { ...b, order: a.order })]);
      await refresh();
    } catch (e) { toast({ title: 'Could not reorder', description: errMsg(e, ''), variant: 'destructive' }); }
  };

  const doDelete = async () => {
    if (!confirm) return;
    const c = confirm; setConfirm(null);
    try {
      if (c.kind === 'service') await servicesApi.remove(c.id); else await packagesApi.remove(c.id);
      toast({ title: `${c.kind === 'service' ? 'Service' : 'Package'} deleted` });
      await refresh();
    } catch (e) { toast({ title: 'Delete failed', description: errMsg(e, ''), variant: 'destructive' }); }
  };

  const activeCats = categories.filter((c) => c.active);

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#29212A]" style={{ fontFamily: "'Playfair Display', serif" }}>Services & Packages</h1>
            <p className="text-sm text-gray-500 mt-0.5">Everything here appears on the public <a href="/services" target="_blank" rel="noreferrer" className="text-[#E91E63] hover:underline inline-flex items-center gap-0.5">Services page <ExternalLink size={12} /></a> as soon as you save.</p>
          </div>
          <button
            onClick={() => (tab === 'services' ? setEditService(newService(activeCats[0]?.slug ?? '')) : setEditPackage(newPackage()))}
            className="np-btn-primary inline-flex items-center justify-center gap-2 h-10 px-4"
          >
            <Plus size={16} /> {tab === 'services' ? 'Add service' : 'Add package'}
          </button>
        </div>

        {loadError ? (
          <div className="bg-white rounded-2xl border border-red-100 p-8 text-center text-sm text-red-700">
            {loadError}<div className="mt-3"><button onClick={() => navigate('/admin')} className="underline">Go to admin login</button></div>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="bg-[#FFF0F5]">
              <TabsTrigger value="services" className="data-[state=active]:text-[#E91E63]">Services ({services.length})</TabsTrigger>
              <TabsTrigger value="packages" className="data-[state=active]:text-[#E91E63]">Packages ({packages.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="services" className="space-y-3 mt-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input className={`${inputCls} pl-9`} placeholder="Search services…" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className={`${inputCls} sm:w-56`} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                  <option value="all">All categories</option>
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </div>
              <div className="bg-white rounded-2xl border border-[#F3DCE5] overflow-hidden">
                {loading ? <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-[#E91E63]" /></div> : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#FDEEF3] text-[11px] uppercase tracking-wider">
                        <tr>
                          <th className="text-left px-4 py-2.5 font-semibold">Service</th>
                          <th className="text-left px-3 py-2.5 font-semibold hidden md:table-cell">Category</th>
                          <th className="text-left px-3 py-2.5 font-semibold">Price</th>
                          <th className="text-left px-3 py-2.5 font-semibold hidden lg:table-cell">Duration</th>
                          <th className="text-left px-3 py-2.5 font-semibold">Visible</th>
                          <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.length === 0 && <tr><td colSpan={6} className="text-center py-10 text-gray-400">No services found</td></tr>}
                        {filtered.map((s) => (
                          <tr key={s.serviceId} className="border-t border-[#F3DCE5] hover:bg-[#FFF7F8]">
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-3 min-w-[220px]">
                                <SafeImage src={s.image} alt="" className="w-14 h-10 rounded-lg object-cover flex-shrink-0" />
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#29212A] truncate">{s.title}</p>
                                  <p className="text-xs text-gray-500 truncate max-w-[260px]">{s.description}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 hidden md:table-cell text-gray-600">{catName[s.category] ?? <span className="text-red-600">{s.category} (missing)</span>}</td>
                            <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{formatPrice(s.price)}</td>
                            <td className="px-3 py-2.5 hidden lg:table-cell text-gray-500">{formatDuration(s.durationMinutes) ?? '—'}</td>
                            <td className="px-3 py-2.5"><Switch checked={s.active} onCheckedChange={() => toggleService(s)} aria-label={`Visible: ${s.title}`} /></td>
                            <td className="px-4 py-2.5">
                              <div className="flex justify-end gap-0.5">
                                <button className={iconBtn} title="Edit" aria-label={`Edit ${s.title}`} onClick={() => setEditService(s)}><Pencil size={15} /></button>
                                <button className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} title="Delete" aria-label={`Delete ${s.title}`} onClick={() => setConfirm({ kind: 'service', id: s.serviceId, name: s.title })}><Trash2 size={15} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="packages" className="mt-4">
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {packages.map((p, i) => (
                  <div key={p.packageId} className={`bg-white rounded-2xl border p-4 flex flex-col ${p.featured ? 'border-[#E91E63]/50' : 'border-[#F3DCE5]'} ${p.active ? '' : 'opacity-60'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#29212A] flex items-center gap-1.5">{p.name} {p.featured && <Star size={13} className="text-[#E91E63] fill-[#E91E63]" />}</p>
                        <p className="text-xs text-gray-500">{p.subtitle}</p>
                      </div>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${p.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>{p.active ? 'Visible' : 'Hidden'}</span>
                    </div>
                    <p className={`mt-2 font-bold ${p.price == null ? 'text-amber-600 text-sm' : 'text-lg'}`}>{formatPrice(p.price)}</p>
                    <p className="text-xs text-gray-500 mt-1">{p.features.length} inclusions{formatDuration(p.durationMinutes) ? ` · ${formatDuration(p.durationMinutes)}` : ''}</p>
                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <div className="flex gap-0.5">
                        <button className={iconBtn} disabled={i === 0} onClick={() => movePackage(i, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
                        <button className={iconBtn} disabled={i === packages.length - 1} onClick={() => movePackage(i, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
                      </div>
                      <div className="flex gap-0.5">
                        <button className={iconBtn} aria-label={`Edit ${p.name}`} onClick={() => setEditPackage(p)}><Pencil size={15} /></button>
                        <button className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} aria-label={`Delete ${p.name}`} onClick={() => setConfirm({ kind: 'package', id: p.packageId!, name: p.name })}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  </div>
                ))}
                {!loading && packages.length === 0 && <p className="text-sm text-gray-500">No packages yet — the pricing section is hidden on the website until you add one.</p>}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>

      {editService && <ServiceDialog key={editService.serviceId || 'new'} initial={editService} categories={categories} onClose={() => setEditService(null)} onSaved={async () => { setEditService(null); await refresh(); }} />}
      {editPackage && <PackageDialog key={editPackage.packageId || 'new'} initial={editPackage} categories={categories} onClose={() => setEditPackage(null)} onSaved={async () => { setEditPackage(null); await refresh(); }} />}

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{confirm?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>It is removed from the website immediately. To hide it temporarily, turn off “Visible” instead. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={doDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
