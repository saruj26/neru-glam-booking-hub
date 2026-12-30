import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { toast } from '@/components/ui/use-toast';
import {
  Inbox, Search, Mail, Phone, Trash2, Archive, CheckCheck, Reply, X, Lightbulb, RefreshCw,
} from 'lucide-react';
import { contactMessagesApi, type ContactMessage, type EnquiryStatus } from '@/lib/apiService';

const FILTERS: { key: EnquiryStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'read', label: 'Read' },
  { key: 'replied', label: 'Replied' },
  { key: 'archived', label: 'Archived' },
];

const STATUS_STYLE: Record<EnquiryStatus, string> = {
  new: 'bg-pink-100 text-pink-700',
  read: 'bg-gray-100 text-gray-600',
  replied: 'bg-emerald-100 text-emerald-700',
  archived: 'bg-amber-100 text-amber-700',
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function AdminEnquiries() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<EnquiryStatus | 'all'>('all');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('neru-admin-auth')) navigate('/admin');
  }, [navigate]);

  // Always load everything once; filter on the client so counts stay accurate.
  const listQ = useQuery({
    queryKey: ['contact-messages', 'all'],
    queryFn: () => contactMessagesApi.list('all'),
    refetchInterval: 60_000,
  });
  const all = useMemo(() => listQ.data?.items ?? [], [listQ.data]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all.length };
    for (const m of all) c[m.status] = (c[m.status] ?? 0) + 1;
    return c;
  }, [all]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return all.filter(m =>
      (filter === 'all' || m.status === filter) &&
      (!term || [m.name, m.email, m.phone, m.subject, m.message, m.ideas].some(v => v?.toLowerCase().includes(term))));
  }, [all, filter, q]);

  const open = all.find(m => m.id === openId) ?? null;

  const statusM = useMutation({
    mutationFn: ({ id, status }: { id: string; status: EnquiryStatus }) => contactMessagesApi.setStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contact-messages'] }),
    onError: (e) => toast({ title: 'Could not update enquiry', description: e instanceof Error ? e.message : undefined, variant: 'destructive' }),
  });
  const deleteM = useMutation({
    mutationFn: (id: string) => contactMessagesApi.delete(id),
    onSuccess: () => { setOpenId(null); qc.invalidateQueries({ queryKey: ['contact-messages'] }); toast({ title: 'Enquiry deleted' }); },
    onError: (e) => toast({ title: 'Could not delete enquiry', description: e instanceof Error ? e.message : undefined, variant: 'destructive' }),
  });

  const view = (m: ContactMessage) => {
    setOpenId(m.id);
    if (m.status === 'new') statusM.mutate({ id: m.id, status: 'read' });
  };

  const replyHref = (m: ContactMessage) =>
    `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject} — Neru Beauty`)}&body=${encodeURIComponent(`Hi ${m.name.split(' ')[0]},\n\n`)}`;

  return (
    <AdminLayout>
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2"><Inbox size={20} className="text-pink-600" /> Enquiries</h1>
            <p className="text-sm text-gray-500">Messages sent from the website's Contact Us form.</p>
          </div>
          <button onClick={() => listQ.refetch()}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:bg-gray-50">
            <RefreshCw size={14} className={listQ.isFetching ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}
              className={`h-8 px-3 rounded-full text-xs font-semibold transition ${filter === f.key ? 'text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-600 hover:border-pink-200'}`}
              style={filter === f.key ? { background: 'linear-gradient(135deg,#E91E63,#F97316)' } : undefined}>
              {f.label} <span className="opacity-75">({counts[f.key] ?? 0})</span>
            </button>
          ))}
          <div className="relative ml-auto w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, email, message…" aria-label="Search enquiries"
              className="w-full h-9 rounded-xl border border-gray-200 pl-8 pr-3 text-sm focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {listQ.isLoading ? (
            <div className="p-10 text-center text-sm text-gray-400">Loading enquiries…</div>
          ) : listQ.isError ? (
            <div className="p-10 text-center text-sm text-red-500">
              Could not load enquiries. {listQ.error instanceof Error ? listQ.error.message : ''}
            </div>
          ) : shown.length === 0 ? (
            <div className="p-12 text-center">
              <Inbox size={32} className="mx-auto text-pink-200" />
              <p className="mt-2 text-sm font-semibold text-gray-700">{all.length ? 'No enquiries match' : 'No enquiries yet'}</p>
              <p className="text-xs text-gray-400">{all.length ? 'Try another filter or search.' : 'Messages from the Contact page will appear here.'}</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {shown.map(m => (
                <li key={m.id}>
                  <button onClick={() => view(m)}
                    className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-pink-50/40 focus-visible:outline-none focus-visible:bg-pink-50 flex gap-3 items-start">
                    <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${m.status === 'new' ? 'bg-pink-500' : 'bg-transparent'}`} />
                    <span className="flex-1 min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={`text-sm ${m.status === 'new' ? 'font-bold text-gray-900' : 'font-semibold text-gray-700'}`}>{m.name}</span>
                        <span className="text-xs text-gray-400 truncate">{m.email}</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${STATUS_STYLE[m.status]}`}>{m.status}</span>
                      </span>
                      <span className="block text-xs font-semibold text-pink-700 mt-0.5">{m.subject}</span>
                      <span className="block text-xs text-gray-500 truncate">{m.message}</span>
                    </span>
                    <span className="text-[11px] text-gray-400 whitespace-nowrap hidden sm:block">{fmt(m.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true"
          aria-labelledby="enq-title" onClick={() => setOpenId(null)} onKeyDown={e => e.key === 'Escape' && setOpenId(null)}>
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-pink-600">{open.subject}</p>
                <h2 id="enq-title" className="text-lg font-bold text-gray-900">{open.name}</h2>
                <p className="text-xs text-gray-400">{fmt(open.createdAt)}</p>
              </div>
              <button onClick={() => setOpenId(null)} aria-label="Close" autoFocus
                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100"><X size={16} /></button>
            </div>
            <div className="px-5 py-4 space-y-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <a href={`mailto:${open.email}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 bg-gray-50 rounded-lg px-2.5 py-1.5 hover:bg-pink-50">
                  <Mail size={13} /> {open.email}</a>
                {open.phone && (
                  <a href={`tel:${open.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 bg-gray-50 rounded-lg px-2.5 py-1.5 hover:bg-pink-50">
                    <Phone size={13} /> {open.phone}</a>
                )}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400 mb-1">Message</p>
                <p className="whitespace-pre-wrap text-gray-800 leading-relaxed">{open.message}</p>
              </div>
              {open.ideas && (
                <div className="rounded-xl bg-pink-50/60 border border-pink-100 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-pink-700 mb-1 flex items-center gap-1"><Lightbulb size={12} /> Ideas &amp; special requests</p>
                  <p className="whitespace-pre-wrap text-gray-700">{open.ideas}</p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 px-5 py-4 border-t border-gray-100">
              <a href={replyHref(open)} onClick={() => open.status !== 'replied' && statusM.mutate({ id: open.id, status: 'replied' })}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold text-white"
                style={{ background: 'linear-gradient(135deg,#E91E63,#F97316)' }}>
                <Reply size={14} /> Reply by email</a>
              {open.status !== 'replied' && (
                <button onClick={() => statusM.mutate({ id: open.id, status: 'replied' })}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50">
                  <CheckCheck size={14} /> Mark replied</button>
              )}
              {open.status !== 'archived' ? (
                <button onClick={() => statusM.mutate({ id: open.id, status: 'archived' })}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50">
                  <Archive size={14} /> Archive</button>
              ) : (
                <button onClick={() => statusM.mutate({ id: open.id, status: 'read' })}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50">
                  <Inbox size={14} /> Move to inbox</button>
              )}
              <button onClick={() => { if (confirm('Delete this enquiry permanently?')) deleteM.mutate(open.id); }}
                className="ml-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50">
                <Trash2 size={14} /> Delete</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
