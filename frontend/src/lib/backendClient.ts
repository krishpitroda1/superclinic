/**
 * Runtime server-side client for calling the Express `backend` service.
 * Uses Vercel's injected `BACKEND_URL` service binding in deployed/vercel-dev
 * environments, falling back to `http://localhost:4000` only for standalone local runs.
 * Only invoke from Next.js runtime Route Handlers (never at build time or in middleware).
 */
export function getBackendBaseUrl(): string | null {
  if (process.env.BACKEND_URL) {
    return process.env.BACKEND_URL;
  }
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:4000';
  }
  return null;
}

export async function callBackendService(
  path: string,
  init?: RequestInit
): Promise<Response | null> {
  const baseUrl = getBackendBaseUrl();
  if (!baseUrl) return null;

  const targetUrl = new URL(path.startsWith('/') ? path : `/${path}`, baseUrl);
  return fetch(targetUrl, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {})
    }
  });
}
