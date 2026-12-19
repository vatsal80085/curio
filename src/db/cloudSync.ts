import type { ArchiveEntry, Collection, JournalEntry, SettingRecord } from '@/types/archive';

export interface AuthStatus {
  cloudEnabled: boolean;
  authenticated: boolean;
}

let cloudModeActive = false;

export function isCloudModeActive(): boolean {
  return cloudModeActive;
}

export function setCloudModeActive(active: boolean): void {
  cloudModeActive = active;
}

export async function checkAuthStatus(): Promise<AuthStatus> {
  try {
    const res = await fetch('/api/auth/status', {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return { cloudEnabled: false, authenticated: false };
    const data = (await res.json()) as Partial<AuthStatus>;
    return {
      cloudEnabled: Boolean(data.cloudEnabled),
      authenticated: Boolean(data.authenticated),
    };
  } catch {
    // Offline or static local dev without serverless functions
    return { cloudEnabled: false, authenticated: false };
  }
}

export async function loginWithPassphrase(passphrase: string): Promise<void> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passphrase }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Incorrect passphrase.');
  }
}

export async function logoutCloud(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {});
  cloudModeActive = false;
}

export interface CloudArchivePayload {
  entries: ArchiveEntry[];
  journal: JournalEntry[];
  collections: Collection[];
  settings: SettingRecord[];
}

export async function fetchCloudArchive(): Promise<CloudArchivePayload> {
  const res = await fetch('/api/archive', {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Failed to load archive from cloud database.');
  }
  return (await res.json()) as CloudArchivePayload;
}

export async function syncCloud(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<void> {
  if (!cloudModeActive) return;
  try {
    const res = await fetch('/api/archive', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload }),
    });
    if (!res.ok && res.status === 401) {
      window.location.reload();
    }
  } catch {
    // Offline fallback: local IndexedDB still has the write
  }
}
