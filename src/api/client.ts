import type {
  QuizResultRecord,
  ResultsPayload,
  SaveResultInput,
  UserProfile,
} from '../types/account';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  status: number;
  code: string;
  unavailable: boolean;

  constructor(message: string, status: number, code: string, unavailable = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.unavailable = unavailable;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('Backend API is unreachable.', 0, 'API_UNAVAILABLE', true);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    // Static hosts (e.g. GitHub Pages) return HTML 404 for /api/*
    throw new ApiError('Backend API is not available on static hosting.', response.status, 'API_UNAVAILABLE', true);
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof data.error === 'string' ? data.error : 'Request failed.';
    const code = typeof data.code === 'string' ? data.code : 'REQUEST_ERROR';
    throw new ApiError(message, response.status, code, false);
  }

  return data as T;
}

export async function fetchCurrentUser(): Promise<{
  user: UserProfile | null;
  apiAvailable: boolean;
}> {
  try {
    const data = await apiRequest<{ user: UserProfile }>('/api/auth/me', {
      method: 'GET',
    });
    return { user: data.user, apiAvailable: true };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.unavailable) {
        return { user: null, apiAvailable: false };
      }
      if (err.status === 401) {
        return { user: null, apiAvailable: true };
      }
    }
    return { user: null, apiAvailable: false };
  }
}

export async function registerAccount(
  username: string,
  password: string
): Promise<UserProfile> {
  const data = await apiRequest<{ user: UserProfile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return data.user;
}

export async function loginAccount(
  username: string,
  password: string
): Promise<UserProfile> {
  const data = await apiRequest<{ user: UserProfile }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return data.user;
}

export async function logoutAccount(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function deleteAccount(password: string): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/account', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });
}

export async function saveQuizResult(
  payload: SaveResultInput
): Promise<QuizResultRecord> {
  const data = await apiRequest<{ result: QuizResultRecord }>('/api/results', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.result;
}

export async function fetchUserResults(): Promise<ResultsPayload> {
  return apiRequest<ResultsPayload>('/api/results', {
    method: 'GET',
  });
}
