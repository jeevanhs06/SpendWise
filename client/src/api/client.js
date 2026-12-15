export const API_BASE = import.meta.env.VITE_API_URL || '/api';

const TOKEN_KEY = 'spendwise_access_token';
let refreshPromise = null;

export function setAccessToken(token) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
}

export function getAccessToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) return false;
        const json = await res.json().catch(() => null);
        if (json?.data?.accessToken) setAccessToken(json.data.accessToken);
        return true;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch(path, options = {}, _retried = false) {
  const { body, headers = {}, ...rest } = options;
  const token = getAccessToken();

  const isFormData = body instanceof FormData;
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      ...(!isFormData && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined && !isFormData && typeof body !== 'string' ? JSON.stringify(body) : body,
  });

  if (
    res.status === 401 &&
    !_retried &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return apiFetch(path, options, true);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const isNonJson = !contentType.includes('application/json');
    const message =
      data?.message ||
      (isNonJson
        ? 'Cannot reach the SpendWise backend API. Please ensure the backend server is running and VITE_API_URL is configured.'
        : 'Something went wrong');
    const err = new Error(message);
    err.status = res.status;
    err.errors = data?.errors;
    throw err;
  }

  return data;
}

export async function downloadFile(path, filename) {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
