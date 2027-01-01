/**
 * Keeps a guest's unfinished booking while they log in or register, so they land back on the
 * Confirm step with everything filled in. Stored in sessionStorage (this tab only, cleared when
 * the tab closes) and ignored after 2 hours. Prices are NOT trusted from here — the booking page
 * recalculates them from live data and the server checks them again.
 */
export interface BookingDraft {
  name: string;
  email: string;
  phone: string;
  serviceCategory: string;
  serviceType: string;
  /** yyyy-MM-dd */
  date: string;
  time: string;
  specialRequests: string;
  paymentMethod: 'online' | 'cash';
  agreed: boolean;
  preSelectedName: string | null;
  preSelectedPrice: number | null;
  /** Where the guest was sent: decides the message shown on Login/Register. */
  reason: 'login' | 'register';
  savedAt: number;
}

const KEY = 'neru-booking-draft';
const TTL_MS = 2 * 60 * 60 * 1000;

export function saveBookingDraft(d: Omit<BookingDraft, 'savedAt'>): void {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...d, savedAt: Date.now() })); } catch { /* storage full/blocked */ }
}

export function loadBookingDraft(): BookingDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as BookingDraft;
    if (!d.savedAt || Date.now() - d.savedAt > TTL_MS) { sessionStorage.removeItem(KEY); return null; }
    return d;
  } catch { return null; }
}

export function clearBookingDraft(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}

/** The signed-in customer (from Login/Register), or null for guests. */
export function currentCustomer(): { name?: string; email?: string; phone?: string; token?: string } | null {
  try {
    const c = JSON.parse(localStorage.getItem('neru-customer-auth') || 'null');
    return c?.token ? c : null;
  } catch { return null; }
}
