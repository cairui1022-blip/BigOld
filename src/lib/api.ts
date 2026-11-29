import { auth } from './firebase.ts';
import { getAdminBearerToken, getUserBearerToken } from './authTokenStore.ts';

async function resolveAuthToken(): Promise<string | null> {
  const onAdminRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const adminToken = getAdminBearerToken();
  if (onAdminRoute && adminToken) {
    return adminToken;
  }

  const userToken = getUserBearerToken();
  if (userToken) {
    return userToken;
  }

  if (auth.currentUser) {
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      // Fall through
    }
  }

  if (adminToken) {
    return adminToken;
  }

  return null;
}

async function buildHeaders(includeJson = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = await resolveAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function apiGet<T>(url: string): Promise<T> {
  const headers = await buildHeaders(false);
  const res = await fetch(url, { headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
  const headers = await buildHeaders(true);
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiPut<T>(url: string, body: unknown): Promise<T> {
  const headers = await buildHeaders(true);
  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiPatch<T>(url: string, body: unknown): Promise<T> {
  const headers = await buildHeaders(true);
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiDelete<T>(url: string): Promise<T> {
  const headers = await buildHeaders(false);
  const res = await fetch(url, {
    method: 'DELETE',
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiPostFile<T>(url: string, file: File, mime: string): Promise<T> {
  const headers = await buildHeaders(false);
  const res = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': mime }, body: file });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `上传失败（${res.status}）`);
  return data as T;
}
