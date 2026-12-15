const API_BASE = import.meta.env.VITE_API_URL || '/api';

let refreshPromise = null;

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    }).finally(() => {
      refreshPromise = null;
    });
  }
  const res = await refreshPromise;
  return res.ok;
}

export async function apiFetch(path, options = {}, _retried = false) {
  const { body, headers = {}, ...rest } = options;

  const isFormData = body instanceof FormData;
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      ...(!isFormData && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined && !isFormData && typeof body !== 'string' ? JSON.stringify(body) : body,
  });

  if (res.status === 401 && !_retried && !path.startsWith('/auth/login') && !path.startsWith('/auth/register') && !path.startsWith('/auth/refresh')) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return apiFetch(path, options, true);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const err = new Error(data?.message || 'Something went wrong');
    err.status = res.status;
    err.errors = data?.errors;
    throw err;
  }

  return data;
}
