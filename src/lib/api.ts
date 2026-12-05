const TOKEN_KEY = 'maem_ba_bearer_token';
let inMemoryToken: string | null = null;

function readStoredToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  try {
    const t = window.sessionStorage.getItem(TOKEN_KEY);
    if (t) {
      inMemoryToken = t;
      return t;
    }
  } catch {
    // Ignore storage restriction
  }
  return null;
}

export function setInMemoryToken(token: string | null) {
  inMemoryToken = token || null;
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

export function getInMemoryToken(): string | null {
  return readStoredToken();
}

export async function apiRequest<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const token = readStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const bearerFromServer = res.headers.get('set-auth-token');
  if (bearerFromServer) {
    setInMemoryToken(bearerFromServer);
  }

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(res.ok ? 'Invalid server response' : `Request failed (${res.status})`);
  }
  if (!res.ok) {
    throw new Error((json.error as string) || (json.message as string) || `Request failed (${res.status})`);
  }
  return json as T;
}
