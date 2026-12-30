export const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

/** Turns a stored media path ("/uploads/banners/x.webp") into a URL the browser can load. */
export function mediaUrl(path?: string | null): string {
  if (!path) return '';
  return /^https?:\/\//i.test(path) ? path : `${BASE_URL}${path}`;
}

/** Admin pages send the admin token first, so a customer session in the same
 *  browser can't shadow it; everywhere else the customer token wins. */
export function getToken(): string | null {
  const read = (key: string) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw).token as string | undefined) ?? null : null;
    } catch {
      return null;
    }
  };
  const onAdmin = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  return onAdmin
    ? read('neru-admin-auth') ?? read('neru-customer-auth')
    : read('neru-customer-auth') ?? read('neru-admin-auth');
}

/** Error thrown for non-2xx responses; keeps the HTTP status and parsed body (e.g. field `errors`). */
export class ApiError extends Error {
  constructor(message: string, public status: number, public data?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    let data: unknown = undefined;
    try { data = await res.json(); message = (data as { message?: string })?.message ?? message; } catch { /* */ }
    throw new ApiError(message, res.status, data);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : ({} as T);
}

/** Multipart upload with progress. Resolves with the stored file path from `{ url }`. */
export function uploadFile(path: string, file: File, onProgress?: (pct: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}${path}`);
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let body: { url?: string; message?: string } = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* non-JSON error body */ }
      if (xhr.status >= 200 && xhr.status < 300 && body.url) resolve(body.url);
      else reject(new Error(body.message || (xhr.status === 401 ? 'Your admin session has expired.' : `Upload failed (${xhr.status}).`)));
    };
    xhr.onerror = () => reject(new Error('Network error while uploading.'));
    const fd = new FormData();
    fd.append('file', file);
    xhr.send(fd);
  });
}

export const api = {
  get:    <T>(path: string)              => request<T>('GET',    path),
  post:   <T>(path: string, body: unknown) => request<T>('POST',   path, body),
  put:    <T>(path: string, body: unknown) => request<T>('PUT',    path, body),
  patch:  <T>(path: string, body: unknown) => request<T>('PATCH',  path, body),
  delete: <T>(path: string)              => request<T>('DELETE', path),
};
