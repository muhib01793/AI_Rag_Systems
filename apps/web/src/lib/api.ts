import { useAuthStore, type AuthUser } from '../store/authStore';

export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface CitationItem {
  sourceIndex?: number;
  documentId: string;
  documentName: string;
  pageNumber: number | null;
  snippet: string;
  score?: number | null;
}

export interface DocumentItem {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  pageCount?: number | null;
  chunkCount: number;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  failure?: string | null;
  createdAt: string;
  updatedAt: string;
  collections?: Array<{ collection: { id: string; name: string } }>;
}

export interface CollectionItem {
  id: string;
  name: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { documents: number };
}

export interface ConversationItem {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
}

export interface MessageItem {
  id: string;
  conversationId: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  citations?: CitationItem[] | null;
  createdAt: string;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const { refreshToken, setSession, clearSession } = useAuthStore.getState();
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearSession();
        return false;
      }
      const data = (await res.json()) as AuthResponse;
      setSession(data.user, data.accessToken, data.refreshToken);
      return true;
    } catch {
      clearSession();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const { accessToken } = useAuthStore.getState();
  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (!(init.body instanceof FormData) && !headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return apiFetch<T>(path, init, false);
    }
  }

  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({ message: res.statusText }));
    const msg = Array.isArray(errPayload.message)
      ? errPayload.message.join(', ')
      : errPayload.message ?? 'Request failed';
    throw new Error(msg);
  }

  return (await res.json()) as T;
}

export interface StreamCallbacks {
  onStart?: (data: { conversationId: string; userMessageId: string }) => void;
  onToken?: (text: string) => void;
  onCitation?: (citation: CitationItem) => void;
  onComplete?: (data: { conversationId: string; message: MessageItem }) => void;
  onError?: (message: string) => void;
}

export async function streamSseRequest(
  path: string,
  body: unknown,
  callbacks: StreamCallbacks,
  signal: AbortSignal,
): Promise<void> {
  const { accessToken } = useAuthStore.getState();
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(text || 'Failed to start stream');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      if (!frame.trim()) continue;
      let event = 'message';
      let data = '';
      for (const line of frame.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      if (!data) continue;
      const parsed = JSON.parse(data);
      if (event === 'message_start') callbacks.onStart?.(parsed);
      else if (event === 'token') callbacks.onToken?.(parsed.text ?? '');
      else if (event === 'citation') callbacks.onCitation?.(parsed);
      else if (event === 'message_complete') callbacks.onComplete?.(parsed);
      else if (event === 'error') callbacks.onError?.(parsed.message ?? 'Streaming error');
    }
  }
}
