import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ArrowLeft,
  Bookmark as BookmarkIcon,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  Trash2,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import type { Book, Bookmark, GitHubConfig, ReaderTheme } from '../types';
import {
  addBookmark,
  deleteBookmark,
  getBookmarks,
  getCachedPdf,
  getPdfUrl,
  removeCachedPdf,
  saveCachedPdf,
  saveReadingProgress,
} from '../utils/storage';

pdfjsLib.GlobalWorkerOptions.workerSrc = './pdf.worker.min.mjs';

interface PdfReaderProps {
  book: Book;
  initialPage?: number;
  githubConfig: GitHubConfig;
  isCached: boolean;
  onCacheChange: (bookId: string, cached: boolean) => void;
  onProgressChange: (bookId: string, page: number, total: number) => void;
  onClose: () => void;
}

export const PdfReader: React.FC<PdfReaderProps> = ({
  book,
  initialPage = 1,
  githubConfig,
  isCached,
  onCacheChange,
  onProgressChange,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const rawBytesRef = useRef<ArrayBuffer | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageNum, setPageNum] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(0);
  const [pageInput, setPageInput] = useState(String(initialPage));
  const [scale, setScale] = useState(1.25);
  const [theme, setTheme] = useState<ReaderTheme>('paper');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => getBookmarks(book.id));
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [noteInput, setNoteInput] = useState('');

  // Load PDF from IndexedDB cache or network
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function loadPdf() {
      try {
        let buffer = await getCachedPdf(book.id);
        if (!buffer) {
          const url = getPdfUrl(book, githubConfig);
          const res = await fetch(url);
          if (!res.ok) {
            throw new Error(`Failed to fetch PDF (${res.status} ${res.statusText})`);
          }
          buffer = await res.arrayBuffer();
        }

        if (cancelled) return;
        rawBytesRef.current = buffer;

        const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
        const doc = await loadingTask.promise;
        if (cancelled) {
          doc.destroy();
          return;
        }

        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        const startPage = Math.min(Math.max(1, initialPage), doc.numPages);
        setPageNum(startPage);
        setPageInput(String(startPage));
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load PDF');
          setLoading(false);
        }
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
      if (pdfDocRef.current) {
        pdfDocRef.current.destroy();
        pdfDocRef.current = null;
      }
    };
  }, [book, githubConfig, initialPage]);

  // Render current page
  const renderPage = useCallback(async (num: number, currentScale: number) => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas) return;

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
    }

    try {
      const page = await doc.getPage(num);
      const viewport = page.getViewport({ scale: currentScale });
      const dpr = window.devicePixelRatio || 1;

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const task = page.render({ canvasContext: ctx, viewport, canvas });
      renderTaskRef.current = task;
      await task.promise;

      saveReadingProgress(book.id, num, doc.numPages);
      onProgressChange(book.id, num, doc.numPages);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'RenderingCancelledException') {
        return;
      }
    }
  }, [book.id, onProgressChange]);

  useEffect(() => {
    if (!loading && !error && totalPages > 0) {
      renderPage(pageNum, scale);
      setPageInput(String(pageNum));
    }
  }, [loading, error, pageNum, scale, totalPages, renderPage]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setPageNum((p) => Math.min(totalPages, p + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setPageNum((p) => Math.max(1, p - 1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalPages, onClose]);

  const handleToggleCache = async () => {
    if (isCached) {
      await removeCachedPdf(book.id);
      onCacheChange(book.id, false);
    } else if (rawBytesRef.current) {
      await saveCachedPdf(book.id, rawBytesRef.current);
      onCacheChange(book.id, true);
    }
  };

  const handleAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addBookmark(book.id, pageNum, noteInput);
    setBookmarks((prev) => [created, ...prev]);
    setNoteInput('');
  };

  const handleDeleteBookmark = (id: string) => {
    deleteBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const themeBg =
    theme === 'night'
      ? 'bg-[#141210] text-[#e8dfd5]'
      : theme === 'sepia'
      ? 'bg-[#f4ecd8] text-[#2b2118]'
      : 'bg-[#ebe6de] text-[#1f1a17]';

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-50 flex flex-col ${themeBg} transition-colors`}
    >
      {/* Top Reader Toolbar */}
      <header className="h-14 px-3 sm:px-5 border-b border-black/10 bg-black/5 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-black/10 transition flex items-center gap-1.5 text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Shelf</span>
          </button>
          <div className="min-w-0">
            <h2 className="font-serif-editorial text-sm sm:text-base font-bold truncate">
              {book.title}
            </h2>
            <p className="text-[11px] opacity-70 truncate">{book.author}</p>
          </div>
        </div>

        {/* Center Page Controls */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-lg hover:bg-black/10 disabled:opacity-30"
            title="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (!isNaN(parsed) && parsed >= 1 && parsed <= totalPages) {
                setPageNum(parsed);
              } else {
                setPageInput(String(pageNum));
              }
            }}
            className="flex items-center gap-1 text-xs sm:text-sm"
          >
            <input
              type="text"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-11 text-center py-1 rounded bg-white/70 text-[#1f1a17] border border-black/15 font-medium"
            />
            <span className="opacity-70">/ {totalPages || '—'}</span>
          </form>
          <button
            type="button"
            disabled={pageNum >= totalPages}
            onClick={() => setPageNum((p) => Math.min(totalPages, p + 1))}
            className="p-1.5 rounded-lg hover:bg-black/10 disabled:opacity-30"
            title="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Tools */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            className="p-2 rounded-lg hover:bg-black/10 hidden sm:inline-flex"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.5, +(s + 0.15).toFixed(2)))}
            className="p-2 rounded-lg hover:bg-black/10 hidden sm:inline-flex"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setTheme((t) => (t === 'paper' ? 'sepia' : t === 'sepia' ? 'night' : 'paper'))
            }
            className="p-2 rounded-lg hover:bg-black/10"
            title={`Theme: ${theme}`}
          >
            {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleToggleCache}
            disabled={loading || !!error}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              isCached
                ? 'bg-emerald-700 text-white'
                : 'bg-black/10 hover:bg-black/20'
            }`}
            title={isCached ? 'Saved offline (click to remove)' : 'Save PDF offline'}
          >
            {isCached ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <DownloadCloud className="w-3.5 h-3.5" />
            )}
            <span className="hidden md:inline">{isCached ? 'Cached' : 'Save Offline'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBookmarks((v) => !v)}
            className={`p-2 rounded-lg transition relative ${
              showBookmarks ? 'bg-[#a3483b] text-white' : 'hover:bg-black/10'
            }`}
            title="Bookmarks"
          >
            <BookmarkIcon className="w-4 h-4" />
            {bookmarks.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#c28e42] text-white text-[10px] flex items-center justify-center font-bold">
                {bookmarks.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-lg hover:bg-black/10 hidden sm:inline-flex"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Reader Area */}
      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 overflow-auto flex justify-center p-4 sm:p-8">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 opacity-75">
              <Loader2 className="w-8 h-8 animate-spin text-[#a3483b]" />
              <p className="text-sm font-medium">Opening book...</p>
            </div>
          )}

          {error && (
            <div className="max-w-md my-auto p-6 rounded-xl bg-white text-[#1f1a17] shadow-lg border border-red-200 text-center">
              <p className="font-semibold text-red-700 mb-2">Could not load PDF</p>
              <p className="text-sm text-[#5e534b] mb-4">{error}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#1f1a17] text-white text-sm font-medium"
              >
                Back to Library
              </button>
            </div>
          )}

          {!loading && !error && (
            <div className="my-auto">
              <canvas
                ref={canvasRef}
                className={`shadow-2xl rounded-sm ${
                  theme === 'night' ? 'invert-[0.88] hue-rotate-180' : ''
                }`}
              />
            </div>
          )}
        </div>

        {/* Bookmarks Slide-over Drawer */}
        {showBookmarks && (
          <aside className="w-72 sm:w-80 border-l border-black/10 bg-[#fbf8f3] text-[#1f1a17] p-4 flex flex-col shrink-0 shadow-xl">
            <h3 className="font-serif-editorial text-lg font-bold mb-3">Bookmarks</h3>
            <form onSubmit={handleAddBookmark} className="mb-4 space-y-2">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={`Note for page ${pageNum}...`}
                className="w-full px-3 py-2 rounded-lg border border-[#1f1a17]/15 bg-white text-sm"
              />
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-lg bg-[#a3483b] hover:bg-[#8a3a2f] text-white text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <BookmarkPlus className="w-4 h-4" />
                Bookmark Page {pageNum}
              </button>
            </form>

            <div className="flex-1 overflow-y-auto space-y-2">
              {bookmarks.length === 0 ? (
                <p className="text-xs text-[#8c7f74] text-center py-6">
                  No bookmarks yet. Save a page above to jump back anytime.
                </p>
              ) : (
                bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="p-2.5 rounded-lg bg-white border border-[#1f1a17]/10 flex items-start justify-between gap-2 group"
                  >
                    <button
                      type="button"
                      onClick={() => setPageNum(bm.page)}
                      className="text-left flex-1 min-w-0"
                    >
                      <span className="text-xs font-bold text-[#a3483b]">
                        Page {bm.page}
                      </span>
                      <p className="text-xs text-[#5e534b] truncate mt-0.5">{bm.note}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBookmark(bm.id)}
                      className="p-1 text-[#8c7f74] hover:text-red-600 opacity-0 group-hover:opacity-100 transition"
                      title="Delete bookmark"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
