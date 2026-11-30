/**
 * Persistent Storage for ClaimLab across sections and browser/app sessions.
 *
 * Uses:
 * - localStorage for lightweight state (mode, text, link, analysis)
 * - IndexedDB for binary video File and high-res screenshot image storage
 */

const STORAGE_KEYS = {
  MODE: 'veriwell_claimlab_mode',
  TEXT: 'veriwell_claimlab_text',
  YT_URL: 'veriwell_claimlab_yt_url',
  ANALYSIS: 'veriwell_claimlab_analysis',
  IMAGE: 'veriwell_claimlab_image',
} as const;

const DB_NAME = 'veriwell_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: any): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// ── LocalStorage Helpers ──────────────────────────────────────────────────────

export function saveInputMode(mode: 'text' | 'image' | 'video' | 'youtube') {
  try {
    localStorage.setItem(STORAGE_KEYS.MODE, mode);
  } catch {}
}

export function loadInputMode(): 'text' | 'image' | 'video' | 'youtube' | null {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.MODE);
    if (val === 'text' || val === 'image' || val === 'video' || val === 'youtube') {
      return val;
    }
  } catch {}
  return null;
}

export function saveInputText(text: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.TEXT, text);
  } catch {}
}

export function loadInputText(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.TEXT);
  } catch {
    return null;
  }
}

export function saveYouTubeUrl(url: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.YT_URL, url);
  } catch {}
}

export function loadYouTubeUrl(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.YT_URL);
  } catch {
    return null;
  }
}

export function saveAnalysis(analysis: any) {
  try {
    if (analysis) {
      localStorage.setItem(STORAGE_KEYS.ANALYSIS, JSON.stringify(analysis));
    } else {
      localStorage.removeItem(STORAGE_KEYS.ANALYSIS);
    }
  } catch {}
}

export function loadAnalysis(): any | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ANALYSIS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ── Image Persistence ─────────────────────────────────────────────────────────

export async function saveImageState(
  image: { base64: string; mimeType: string } | null
): Promise<void> {
  if (!image) {
    try {
      localStorage.removeItem(STORAGE_KEYS.IMAGE);
    } catch {}
    await idbDelete('current_image');
    return;
  }
  // Try localStorage first for quick synchronous access, fall back to idb
  try {
    localStorage.setItem(STORAGE_KEYS.IMAGE, JSON.stringify(image));
  } catch {
    await idbSet('current_image', image);
  }
}

export async function loadImageState(): Promise<{
  base64: string;
  mimeType: string;
  previewUrl: string;
} | null> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.IMAGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.base64 && parsed?.mimeType) {
        return {
          base64: parsed.base64,
          mimeType: parsed.mimeType,
          previewUrl: `data:${parsed.mimeType};base64,${parsed.base64}`,
        };
      }
    }
  } catch {}

  const fromDb = await idbGet<{ base64: string; mimeType: string }>('current_image');
  if (fromDb?.base64 && fromDb?.mimeType) {
    return {
      base64: fromDb.base64,
      mimeType: fromDb.mimeType,
      previewUrl: `data:${fromDb.mimeType};base64,${fromDb.base64}`,
    };
  }
  return null;
}

// ── Video Persistence (via IndexedDB) ─────────────────────────────────────────

export async function saveVideoState(
  file: File | null,
  sizeMb?: string
): Promise<void> {
  if (!file) {
    await idbDelete('current_video');
    return;
  }
  await idbSet('current_video', {
    blob: file,
    name: file.name,
    type: file.type || 'video/mp4',
    sizeMb: sizeMb || (file.size / (1024 * 1024)).toFixed(2),
    lastModified: file.lastModified,
  });
}

export async function loadVideoState(): Promise<{
  file: File;
  previewUrl: string;
  sizeMb: string;
} | null> {
  const record = await idbGet<{
    blob: Blob;
    name: string;
    type: string;
    sizeMb: string;
    lastModified?: number;
  }>('current_video');

  if (!record || !record.blob) return null;

  try {
    const file = new File([record.blob], record.name || 'uploaded_video.mp4', {
      type: record.type || 'video/mp4',
      lastModified: record.lastModified || Date.now(),
    });
    const previewUrl = URL.createObjectURL(file);
    return {
      file,
      previewUrl,
      sizeMb: record.sizeMb || (file.size / (1024 * 1024)).toFixed(2),
    };
  } catch {
    return null;
  }
}

// ── Clear Actions ─────────────────────────────────────────────────────────────

export function clearPersistedLink() {
  try {
    localStorage.removeItem(STORAGE_KEYS.YT_URL);
  } catch {}
}

export async function clearPersistedVideo() {
  await idbDelete('current_video');
}

export async function clearPersistedImage() {
  try {
    localStorage.removeItem(STORAGE_KEYS.IMAGE);
  } catch {}
  await idbDelete('current_image');
}

export function clearPersistedText() {
  try {
    localStorage.removeItem(STORAGE_KEYS.TEXT);
  } catch {}
}

export async function clearAllPersistedState() {
  clearPersistedLink();
  clearPersistedText();
  await clearPersistedImage();
  await clearPersistedVideo();
  try {
    localStorage.removeItem(STORAGE_KEYS.ANALYSIS);
  } catch {}
}
