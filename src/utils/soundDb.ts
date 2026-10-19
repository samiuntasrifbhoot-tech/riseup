/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CustomSound } from '../types';

const DB_NAME = 'RiseUpSoundDB';
const DB_VERSION = 1;
const STORE_NAME = 'sounds';
const LOCAL_KEY = 'riseup_custom_sounds_v1';

// Synchronous in-memory cache of custom sounds
let memoryCache: CustomSound[] = [];
let dbPromise: Promise<IDBDatabase | null> | null = null;

// Initialize IndexedDB
function getDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = (e.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          console.warn('IndexedDB open error, falling back to localStorage');
          resolve(null);
        };
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

// Bootstrap memory cache from localStorage first, then IndexedDB
export function initSoundStore(): void {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      memoryCache = JSON.parse(raw);
    }
  } catch {
    memoryCache = [];
  }

  // Then hydrate asynchronously from IndexedDB
  getDB().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        if (req.result && Array.isArray(req.result) && req.result.length > 0) {
          // Merge unique
          const map = new Map<string, CustomSound>();
          memoryCache.forEach((s) => map.set(s.id, s));
          req.result.forEach((s: CustomSound) => map.set(s.id, s));
          memoryCache = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
          window.dispatchEvent(new CustomEvent('riseup_custom_sounds_updated'));
        }
      };
    } catch (e) {
      console.warn('Failed to load sounds from IndexedDB', e);
    }
  });
}

// Initialize on module load
initSoundStore();

export function getCustomSounds(): CustomSound[] {
  return [...memoryCache];
}

export function getCustomSoundById(id: string): CustomSound | undefined {
  return memoryCache.find((s) => s.id === id);
}

export function storeCustomSound(sound: CustomSound): void {
  // 1. Immediately update memory cache
  const filtered = memoryCache.filter((s) => s.id !== sound.id);
  memoryCache = [sound, ...filtered];

  // 2. Try writing to localStorage if small (< 1MB)
  try {
    if (!sound.size || sound.size < 1024 * 1024) {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(memoryCache.slice(0, 10)));
    }
  } catch {
    // If quota exceeded, that's fine because IndexedDB will hold it
  }

  // 3. Persist to IndexedDB
  getDB().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(sound);
    } catch (err) {
      console.warn('Failed to write sound to IndexedDB', err);
    }
  });

  // 4. Notify all components
  window.dispatchEvent(new CustomEvent('riseup_custom_sounds_updated', { detail: sound }));
}

export function removeCustomSound(id: string): void {
  memoryCache = memoryCache.filter((s) => s.id !== id);

  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(memoryCache));
  } catch {
    // ignore
  }

  getDB().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
    } catch (err) {
      console.warn('Failed to delete sound from IndexedDB', err);
    }
  });

  window.dispatchEvent(new CustomEvent('riseup_custom_sounds_updated', { detail: { id } }));
}
