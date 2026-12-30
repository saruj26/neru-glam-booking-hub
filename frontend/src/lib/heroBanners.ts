import { api, BASE_URL, getToken } from './api';

export type MediaType = 'image' | 'video';
export type Alignment = 'left' | 'center' | 'right';
export type AnimationType = 'none' | 'parallax' | 'floating' | 'kenburns' | 'fade';
export type AnimationSpeed = 'slow' | 'normal' | 'fast';
export type Placement = 'home' | 'services' | 'gallery' | 'tips' | 'contact';

/** Fields the public homepage receives. */
export interface PublicHeroBanner {
  id: string;
  heading: string;
  highlightedHeading?: string | null;
  subtitle?: string | null;
  description?: string | null;
  imageAlt?: string | null;
  mediaType: MediaType;
  desktopImage?: string | null;
  mobileImage?: string | null;
  videoUrl?: string | null;
  posterImage?: string | null;
  primaryButtonLabel?: string | null;
  primaryButtonUrl?: string | null;
  showPrimaryButton: boolean;
  secondaryButtonLabel?: string | null;
  secondaryButtonUrl?: string | null;
  showSecondaryButton: boolean;
  contentAlignment: Alignment;
  textColor: 'dark' | 'light';
  backgroundColor?: string | null;
  backgroundGradient?: string | null;
  overlayColor?: string | null;
  overlayOpacity: number;
  /** Vertical focus of the cover image, 0 = top … 100 = bottom. */
  imageFocusY?: number;
  animationType: AnimationType;
  animationSpeed: AnimationSpeed;
  slideDuration: number;
  videoAutoplay: boolean;
  videoLoop: boolean;
}

/** Full admin record. */
export interface HeroBanner extends Omit<PublicHeroBanner, 'id'> {
  id?: string;
  name: string;
  placement: Placement;
  displayOrder: number;
  isActive: boolean;
  publicationStatus: 'draft' | 'published';
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const newHeroBanner = (order: number, placement: Placement = 'home'): HeroBanner => ({
  name: '',
  placement,
  heading: '',
  highlightedHeading: '',
  subtitle: '',
  description: '',
  imageAlt: '',
  mediaType: 'image',
  desktopImage: '',
  mobileImage: '',
  videoUrl: '',
  posterImage: '',
  primaryButtonLabel: 'Book Appointment',
  primaryButtonUrl: '/booking',
  showPrimaryButton: true,
  secondaryButtonLabel: 'View Services',
  secondaryButtonUrl: '/services',
  showSecondaryButton: true,
  contentAlignment: 'left',
  textColor: 'dark',
  backgroundColor: '#FFF1F2',
  backgroundGradient: '',
  overlayColor: '#000000',
  overlayOpacity: 0,
  imageFocusY: 15,
  animationType: 'parallax',
  animationSpeed: 'normal',
  slideDuration: 5,
  videoAutoplay: true,
  videoLoop: true,
  displayOrder: order,
  isActive: true,
  publicationStatus: 'draft',
  startsAt: null,
  endsAt: null,
});

/** True when the banner would be on the homepage right now. */
export function isLive(b: HeroBanner, now = new Date()): boolean {
  if (!b.isActive || b.publicationStatus !== 'published') return false;
  if (b.startsAt && new Date(b.startsAt) > now) return false;
  if (b.endsAt && new Date(b.endsAt) <= now) return false;
  return true;
}

export const heroBannersApi = {
  getPublic: (placement: Placement = 'home') =>
    api.get<PublicHeroBanner[]>(`/api/hero-banners/public?placement=${placement}`),
  list: (search = '', status = 'all') =>
    api.get<HeroBanner[]>(
      `/api/hero-banners?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`,
    ),
  create: (b: HeroBanner) => api.post<HeroBanner>('/api/hero-banners', b),
  update: (id: string, b: HeroBanner) => api.put<HeroBanner>(`/api/hero-banners/${id}`, b),
  remove: (id: string) => api.delete<{ message: string }>(`/api/hero-banners/${id}`),
  setStatus: (id: string, body: { isActive?: boolean; publicationStatus?: 'draft' | 'published' }) =>
    api.patch<HeroBanner>(`/api/hero-banners/${id}/status`, body),
  reorder: (ids: string[]) => api.put<{ message: string }>('/api/hero-banners/reorder', ids),
  duplicate: (id: string) => api.post<HeroBanner>(`/api/hero-banners/${id}/duplicate`, {}),

  /** Multipart upload with progress (fetch can't report upload progress). */
  upload: (file: File, kind: MediaType, onProgress?: (pct: number) => void) =>
    new Promise<string>((resolve, reject) => {
      const form = new FormData();
      form.append('file', file);
      form.append('kind', kind);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${BASE_URL}/api/hero-banners/upload`);
      const token = getToken();
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        let body: { url?: string; message?: string } = {};
        try { body = JSON.parse(xhr.responseText || '{}'); } catch { /* non-JSON error */ }
        if (xhr.status >= 200 && xhr.status < 300 && body.url) resolve(body.url);
        else if (xhr.status === 401 || xhr.status === 403) reject(new Error('Your admin session has expired. Please sign in again.'));
        else reject(new Error(body.message ?? `Upload failed (HTTP ${xhr.status}).`));
      };
      xhr.onerror = () => reject(new Error('Upload failed. Is the API server running?'));
      xhr.send(form);
    }),
};

/** Client-side checks that mirror the server's, for instant feedback. */
export const UPLOAD_RULES = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp'], maxMb: 5, label: 'JPG, PNG or WebP, up to 5 MB' },
  video: { types: ['video/mp4', 'video/webm'], maxMb: 25, label: 'MP4 or WebM, up to 25 MB' },
} as const;

export function checkUpload(file: File, kind: MediaType): string | null {
  const rule = UPLOAD_RULES[kind];
  if (!(rule.types as readonly string[]).includes(file.type)) return `Unsupported file. Use ${rule.label}.`;
  if (file.size > rule.maxMb * 1024 * 1024) return `File is too large. Maximum is ${rule.maxMb} MB.`;
  return null;
}
