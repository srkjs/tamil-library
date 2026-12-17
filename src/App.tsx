import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Library,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import type { Book, GitHubConfig, ReadingProgress } from './types';
import {
  getAllProgress,
  getCachedBookIds,
  getGitHubConfig,
  getSavedBookIds,
  saveGitHubConfig,
  toggleSavedBook,
} from './utils/storage';
import { AuthorShelf } from './components/AuthorShelf';
import { PdfReader } from './components/PdfReader';
import { SettingsModal } from './components/SettingsModal';

type FilterTab = 'all' | 'saved' | 'cached';

export function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>(() =>
    getAllProgress()
  );
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set(getSavedBookIds()));
  const [cachedIds, setCachedIds] = useState<Set<string>>(new Set());

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [githubConfig, setGithubConfig] = useState<GitHubConfig>(() => getGitHubConfig());
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    fetch('./catalog.json')
      .then((res) => res.json())
      .then((data) => {
        setBooks(data.books || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));

    getCachedBookIds().then((ids) => setCachedIds(new Set(ids)));
  }, []);

  const handleToggleSave = (bookId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = toggleSavedBook(bookId);
    setSavedIds(new Set(next));
  };

  const handleCacheChange = (bookId: string, cached: boolean) => {
    setCachedIds((prev) => {
      const next = new Set(prev);
      if (cached) next.add(bookId);
      else next.delete(bookId);
      return next;
    });
  };

  const handleProgressChange = (bookId: string, page: number, total: number) => {
    setProgressMap((prev) => ({
      ...prev,
      [bookId]: { bookId, lastPage: page, totalPages: total, updatedAt: Date.now() },
    }));
  };

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      if (activeTab === 'saved' && !savedIds.has(b.id)) return false;
      if (activeTab === 'cached' && !cachedIds.has(b.id)) return false;
      if (!q) return true;
      return b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q);
    });
  }, [books, search, activeTab, savedIds, cachedIds]);

  const continueReadingBooks = useMemo(() => {
    return books
      .filter((b) => progressMap[b.id] && progressMap[b.id].lastPage > 0)
      .sort((a, b) => progressMap[b.id].updatedAt - progressMap[a.id].updatedAt);
  }, [books, progressMap]);

  const authorGroups = useMemo(() => {
    const map = new Map<string, Book[]>();
    for (const book of filteredBooks) {
      const list = map.get(book.author) || [];
      list.push(book);
      map.set(book.author, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [filteredBooks]);

  const heroBook = continueReadingBooks[0] || books[0] || null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#fbf8f3]/90 backdrop-blur-md border-b border-[#1f1a17]/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#a3483b] text-white flex items-center justify-center shadow-sm">
              <Library className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif-editorial text-lg sm:text-xl font-bold leading-none text-[#1f1a17]">
                Noolagam
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-[#8c7f74] mt-0.5">
                Tamil Literary Shelf
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#8c7f74] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search books or authors..."
              className="w-full pl-9 pr-8 py-2 rounded-full bg-[#f4ede2] border border-[#1f1a17]/10 text-sm text-[#1f1a17] placeholder:text-[#8c7f74] focus:outline-none focus:ring-2 focus:ring-[#a3483b]/30"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8c7f74] hover:text-[#1f1a17]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Pills + Settings */}
          <div className="flex items-center gap-1.5">
            <div className="hidden md:flex items-center bg-[#f4ede2] p-1 rounded-full border border-[#1f1a17]/10">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  activeTab === 'all' ? 'bg-[#1f1a17] text-white' : 'text-[#5e534b] hover:text-[#1f1a17]'
                }`}
              >
                All ({books.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition flex items-center gap-1 ${
                  activeTab === 'saved' ? 'bg-[#1f1a17] text-white' : 'text-[#5e534b] hover:text-[#1f1a17]'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                My Shelf ({savedIds.size})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cached')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition flex items-center gap-1 ${
                  activeTab === 'cached' ? 'bg-[#1f1a17] text-white' : 'text-[#5e534b] hover:text-[#1f1a17]'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                Offline ({cachedIds.size})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              title="PDF Source Settings"
              className="p-2 rounded-full hover:bg-[#f4ede2] text-[#5e534b] transition"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-6 sm:py-8">
        {/* Hero Spotlight */}
        {heroBook && !search && activeTab === 'all' && (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-8 mb-10">
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#2b211a] via-[#3c2d23] to-[#1f1814] text-[#fbf8f3] p-6 sm:p-10 shadow-xl flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
              <div
                className="book-cover-frame w-36 sm:w-44 h-52 sm:h-64 rounded-r-md shrink-0 overflow-hidden"
                style={{ backgroundColor: heroBook.spineColor }}
              >
                <img
                  src={heroBook.coverUrl}
                  alt={heroBook.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#e8c68e] text-xs font-medium mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  {progressMap[heroBook.id] ? 'Continue Reading' : 'Featured on Your Shelf'}
                </div>
                <h2 className="font-serif-editorial text-2xl sm:text-4xl font-bold leading-tight mb-2">
                  {heroBook.title}
                </h2>
                <p className="text-sm sm:text-base text-[#d9c7b2] mb-5">
                  By <span className="font-semibold text-white">{heroBook.author}</span>
                  {progressMap[heroBook.id] && (
                    <span className="ml-2 text-xs opacity-80">
                      • Page {progressMap[heroBook.id].lastPage} of{' '}
                      {progressMap[heroBook.id].totalPages}
                    </span>
                  )}
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveBook(heroBook)}
                    className="px-6 py-2.5 rounded-full bg-[#a3483b] hover:bg-[#b85243] text-white font-medium text-sm flex items-center gap-2 shadow-lg transition"
                  >
                    <BookOpen className="w-4 h-4" />
                    {progressMap[heroBook.id] ? 'Resume Reading' : 'Read Now'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleToggleSave(heroBook.id, e)}
                    className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium text-sm flex items-center gap-2 transition"
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={savedIds.has(heroBook.id) ? 'currentColor' : 'none'}
                    />
                    {savedIds.has(heroBook.id) ? 'On My Shelf' : 'Add to My Shelf'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {loading ? (
          <div className="text-center py-20 text-[#8c7f74]">Loading your library...</div>
        ) : (
          <>
            {!search && activeTab === 'all' && continueReadingBooks.length > 0 && (
              <AuthorShelf
                title="Continue Reading"
                subtitle="Pick up right where you left off"
                books={continueReadingBooks}
                progressMap={progressMap}
                savedIds={savedIds}
                cachedIds={cachedIds}
                onOpenBook={setActiveBook}
                onToggleSave={handleToggleSave}
              />
            )}

            {authorGroups.length === 0 ? (
              <div className="text-center py-20 text-[#8c7f74]">
                No books match your current filter.
              </div>
            ) : (
              authorGroups.map(([author, authorBooks]) => (
                <AuthorShelf
                  key={author}
                  title={author}
                  books={authorBooks}
                  progressMap={progressMap}
                  savedIds={savedIds}
                  cachedIds={cachedIds}
                  onOpenBook={setActiveBook}
                  onToggleSave={handleToggleSave}
                />
              ))
            )}
          </>
        )}
      </main>

      {/* PDF Reader Modal */}
      {activeBook && (
        <PdfReader
          book={activeBook}
          initialPage={progressMap[activeBook.id]?.lastPage || 1}
          githubConfig={githubConfig}
          isCached={cachedIds.has(activeBook.id)}
          onCacheChange={handleCacheChange}
          onProgressChange={handleProgressChange}
          onClose={() => setActiveBook(null)}
        />
      )}

      {/* Source Settings Modal */}
      {showSettings && (
        <SettingsModal
          config={githubConfig}
          onSave={(next) => {
            setGithubConfig(next);
            saveGitHubConfig(next);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
