import { api, BASE_URL, getToken, mediaUrl } from './api';

/* ── Currency ─────────────────────────────────────────────────────────
 * Neru Beauty is a Sri Lankan salon and every stored price is a plain
 * number in Sri Lankan Rupees. This is the single place that decides how
 * those numbers are displayed.                                           */
export const CURRENCY = { code: 'LKR', prefix: 'Rs.', locale: 'en-LK' } as const;

export function formatPrice(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return 'Price on request';
  return `${CURRENCY.prefix} ${Math.round(n).toLocaleString(CURRENCY.locale)}`;
}

export function formatDuration(min?: number | null): string | null {
  if (!min) return null;
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} hr${h > 1 ? 's' : ''}${m ? ` ${m} min` : ''}` : `${m} min`;
}

/* ── Types ───────────────────────────────────────────────────────────── */
export interface SalonService {
  id?: string;
  serviceId: string;
  title: string;
  description: string;
  category: string;
  price: number | null;
  durationMinutes: number | null;
  image: string;
  images: string[];
  order: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type PackageIcon = 'layers' | 'star' | 'crown' | 'sparkles' | 'heart';

export interface ServicePackage {
  id?: string;
  packageId?: string;
  name: string;
  subtitle: string;
  description: string;
  price: number | null;
  durationMinutes: number | null;
  features: string[];
  icon: PackageIcon;
  bookingCategory: string;
  featured: boolean;
  badge: string;
  order: number;
  active: boolean;
  updatedAt?: string;
}

export const newService = (category = ''): SalonService => ({
  serviceId: '', title: '', description: '', category, price: null, durationMinutes: null,
  image: '', images: [], order: 0, active: true,
});

export const newPackage = (): ServicePackage => ({
  name: '', subtitle: '', description: '', price: null, durationMinutes: null, features: [],
  icon: 'sparkles', bookingCategory: 'other', featured: false, badge: '', order: 0, active: true,
});

/* ── Booking links ───────────────────────────────────────────────────
 * The existing booking page pre-fills from ?category&serviceType&price.  */
export function serviceBookingUrl(s: Pick<SalonService, 'category' | 'title' | 'serviceId' | 'price'>): string {
  const q = new URLSearchParams({ category: s.category, serviceType: s.title, serviceId: s.serviceId });
  if (s.price) q.set('price', String(Math.round(s.price)));
  return `/booking?${q}`;
}

export function packageBookingUrl(p: ServicePackage): string {
  const q = new URLSearchParams({ category: p.bookingCategory, serviceType: p.name, packageId: p.packageId ?? '' });
  if (p.price) q.set('price', String(Math.round(p.price)));
  return `/booking?${q}`;
}

/* ── API ─────────────────────────────────────────────────────────────── */
export const servicesApi = {
  list: (all = false) => api.get<SalonService[]>(`/api/services${all ? '?all=true' : ''}`),
  get: (serviceId: string) => api.get<SalonService>(`/api/services/${encodeURIComponent(serviceId)}`),
  create: (s: SalonService) => api.post<SalonService>('/api/services', s),
  update: (serviceId: string, s: SalonService) => api.put<SalonService>(`/api/services/${encodeURIComponent(serviceId)}`, s),
  remove: (serviceId: string) => api.delete<{ message: string }>(`/api/services/${encodeURIComponent(serviceId)}`),

  /** Upload a service image (JPG/PNG/WebP ≤ 5 MB). Resolves with the stored path. */
  upload: (file: File, onProgress?: (pct: number) => void) =>
    new Promise<string>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${BASE_URL}/api/services/upload`);
      const token = getToken();
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        let body: { url?: string; message?: string } = {};
        try { body = JSON.parse(xhr.responseText); } catch { /* non-JSON error */ }
        if (xhr.status >= 200 && xhr.status < 300 && body.url) resolve(body.url);
        else reject(new Error(body.message || (xhr.status === 401 ? 'Your admin session has expired.' : `Upload failed (${xhr.status}).`)));
      };
      xhr.onerror = () => reject(new Error('Network error while uploading.'));
      const fd = new FormData();
      fd.append('file', file);
      xhr.send(fd);
    }),
};

export const packagesApi = {
  list: (all = false) => api.get<ServicePackage[]>(`/api/service-packages${all ? '?all=true' : ''}`),
  create: (p: ServicePackage) => api.post<ServicePackage>('/api/service-packages', p),
  update: (packageId: string, p: ServicePackage) => api.put<ServicePackage>(`/api/service-packages/${packageId}`, p),
  remove: (packageId: string) => api.delete<{ message: string }>(`/api/service-packages/${packageId}`),
};

export const IMAGE_RULES = { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 5 * 1024 * 1024 };

export function checkImage(file: File): string | null {
  if (!IMAGE_RULES.types.includes(file.type)) return 'Only JPG, PNG or WebP images are allowed.';
  if (file.size > IMAGE_RULES.maxBytes) return 'Image is larger than 5 MB.';
  return null;
}

export { mediaUrl };
