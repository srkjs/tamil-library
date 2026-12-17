import type { Book, Bookmark, GitHubConfig, ReadingProgress } from '../types';

const DB_NAME = 'noolagam-pdf-cache';
const STORE_NAME = 'pdfs';
const DB_VERSION = 1;

const PROGRESS_KEY = 'noolagam_progress_v1';
const BOOKMARKS_KEY = 'noolagam_bookmarks_v1';
const SAVED_BOOKS_KEY = 'noolagam_saved_books_v1';
const GITHUB_CONFIG_KEY = 'noolagam_github_config_v1';

export const DEFAULT_GITHUB_CONFIG: GitHubConfig = {
  mode: 'github',
  owner: 'srkjs',
  repo: 'tamil-books',
  branch: 'main',
  basePath: '',
};

export function getGitHubConfig(): GitHubConfig {
  try {
    const raw = localStorage.getItem(GITHUB_CONFIG_KEY);
    if (!raw) return DEFAULT_GITHUB_CONFIG;
    return { ...DEFAULT_GITHUB_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_GITHUB_CONFIG;
  }
}

export function saveGitHubConfig(config: GitHubConfig): void {
  localStorage.setItem(GITHUB_CONFIG_KEY, JSON.stringify(config));
}

export function getPdfUrl(book: Book, config: GitHubConfig): string {
  const encodedPath = book.relativePath
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');

  if (config.mode === 'local') {
    return `./tamil-books/${encodedPath}`;
  }

  const base = config.basePath ? `${config.basePath.replace(/^\/|\/$/g, '')}/` : '';
  // The collection uses Git LFS: raw.githubusercontent.com returns pointer text.
  return `https://media.githubusercontent.com/media/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/${encodeURIComponent(config.branch)}/${base}${encodedPath}`;
}

// --- IndexedDB for PDF Binary Caching ---
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getCachedPdf(bookId: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(bookId);
      req.onsuccess = () => resolve((req.result as ArrayBuffer) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveCachedPdf(bookId: string, data: ArrayBuffer): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(data, bookId);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('Cache write aborted')); };
  });
}

export async function removeCachedPdf(bookId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(bookId);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('Cache removal aborted')); };
  });
}

export async function getCachedBookIds(): Promise<string[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve((req.result as string[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

// --- Reading Progress ---
export function getAllProgress(): Record<string, ReadingProgress> {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveReadingProgress(bookId: string, lastPage: number, totalPages: number): void {
  const all = getAllProgress();
  all[bookId] = { bookId, lastPage, totalPages, updatedAt: Date.now() };
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
}

// --- Page Bookmarks ---
export function getBookmarks(bookId?: string): Bookmark[] {
  try {
    const all: Bookmark[] = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
    return bookId ? all.filter((b) => b.bookId === bookId) : all;
  } catch {
    return [];
  }
}

export function addBookmark(bookId: string, page: number, note: string): Bookmark {
  const all = getBookmarks();
  const item: Bookmark = {
    id: `${bookId}-${page}-${Date.now()}`,
    bookId,
    page,
    note: note.trim() || `Page ${page}`,
    createdAt: Date.now(),
  };
  all.unshift(item);
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(all));
  return item;
}

export function deleteBookmark(bookmarkId: string): void {
  const all = getBookmarks().filter((b) => b.id !== bookmarkId);
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(all));
}

// --- Saved / My Shelf Books ---
export function getSavedBookIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SAVED_BOOKS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function toggleSavedBook(bookId: string): string[] {
  const current = new Set(getSavedBookIds());
  if (current.has(bookId)) {
    current.delete(bookId);
  } else {
    current.add(bookId);
  }
  const next = Array.from(current);
  localStorage.setItem(SAVED_BOOKS_KEY, JSON.stringify(next));
  return next;
}
