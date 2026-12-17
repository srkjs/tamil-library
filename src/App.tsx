import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Bookmark, CheckCircle2, Library, Search, Settings, X, ArrowUpRight, Shuffle } from 'lucide-react';
import type { Book, GitHubConfig, ReadingProgress } from './types';
import { getAllProgress, getCachedBookIds, getGitHubConfig, getSavedBookIds, saveGitHubConfig, toggleSavedBook } from './utils/storage';
import { AuthorShelf } from './components/AuthorShelf';
const PdfReader = lazy(() => import('./components/PdfReader').then(module => ({ default: module.PdfReader })));
import { SettingsModal } from './components/SettingsModal';
import './App.css';

type FilterTab = 'all' | 'saved' | 'cached';
export function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [search, setSearch] = useState('');
  const [author, setAuthor] = useState('all');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>(getAllProgress);
  const [savedIds, setSavedIds] = useState(() => new Set(getSavedBookIds()));
  const [cachedIds, setCachedIds] = useState<Set<string>>(new Set());
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [githubConfig, setGithubConfig] = useState<GitHubConfig>(getGitHubConfig);
  const [showSettings, setShowSettings] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('./catalog.json', { signal: controller.signal }).then(res => {
      if (!res.ok) throw new Error('Catalog unavailable');
      return res.json();
    }).then(data => { setBooks(data.books || []); setLoading(false); }).catch(error => {
      if (error.name !== 'AbortError') { setCatalogError(true); setLoading(false); }
    });
    getCachedBookIds().then(ids => setCachedIds(new Set(ids)));
    return () => controller.abort();
  }, []);
  const handleToggleSave = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); setSavedIds(new Set(toggleSavedBook(id)));
  };
  const handleCacheChange = useCallback((id: string, cached: boolean) => {
    setCachedIds(prev => { const next = new Set(prev); if (cached) next.add(id); else next.delete(id); return next; });
  }, []);
  const handleProgressChange = useCallback((id: string, page: number, total: number) => {
    setProgressMap(prev => ({ ...prev, [id]: { bookId: id, lastPage: page, totalPages: total, updatedAt: Date.now() } }));
  }, []);
  const closeReader = useCallback(() => setActiveBook(null), []);
  const authors = useMemo(() => [...new Set(books.map(b => b.author))], [books]);
  const filteredBooks = useMemo(() => books.filter(b =>
    (activeTab !== 'saved' || savedIds.has(b.id)) && (activeTab !== 'cached' || cachedIds.has(b.id)) &&
    (author === 'all' || b.author === author) && `${b.title} ${b.author}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  ), [books, activeTab, savedIds, cachedIds, author, search]);
  const continueReading = useMemo(() => books.filter(b => progressMap[b.id]?.lastPage > 0 && progressMap[b.id].lastPage < progressMap[b.id].totalPages)
    .sort((a,b) => progressMap[b.id].updatedAt - progressMap[a.id].updatedAt), [books, progressMap]);
  const groups = useMemo(() => authors.map(name => [name, filteredBooks.filter(b => b.author === name)] as const).filter(([, items]) => items.length), [authors, filteredBooks]);
  const heroBook = continueReading[0] || books[0];
  const shelfProps = { progressMap, savedIds, cachedIds, onOpenBook: setActiveBook, onToggleSave: handleToggleSave };
  return <div className="library-app">
    <a className="skip-link" href="#collection">Skip to books</a>
    <header className="library-header">
      <a href="#" className="wordmark" onClick={() => { setActiveTab('all'); setSearch(''); setAuthor('all'); }}><Library /><span>Noolagam<small>நூலகம் · A home for Tamil stories</small></span></a>
      <nav aria-label="Library views">
        <button aria-current={activeTab === 'all' ? 'page' : undefined} onClick={() => setActiveTab('all')}>Explore</button>
        <button aria-current={activeTab === 'saved' ? 'page' : undefined} onClick={() => setActiveTab('saved')}><Bookmark /> My shelf <span>{savedIds.size}</span></button>
        <button aria-current={activeTab === 'cached' ? 'page' : undefined} onClick={() => setActiveTab('cached')}><CheckCircle2 /> Offline <span>{cachedIds.size}</span></button>
      </nav>
      <button className="icon-button" aria-label="PDF source settings" onClick={() => setShowSettings(true)}><Settings /></button>
    </header>
    <main>
      {!search && activeTab === 'all' && author === 'all' && <section className="library-hero">
        <div className="hero-copy"><p className="eyebrow">A little quiet. A good book.</p><h1>Stories to return to.<br /><em>A shelf to call yours.</em></h1><p className="hero-description">Rediscover the voices you love. A collection of Tamil books, always within reach.</p>
          <div className="hero-actions"><button className="primary-button" disabled={!heroBook} onClick={() => heroBook && setActiveBook(heroBook)}><BookOpen />{continueReading.length ? 'Continue reading' : 'Start reading'}</button><a className="text-link" href="#collection">Explore the shelves <ArrowUpRight /></a></div>
          <p className="collection-note">{books.length || '…'} books <span>·</span> {authors.length || '…'} authors <span>·</span> Countless worlds</p>
        </div>
        <div className="hero-still-life" aria-label="Books from the collection"><div className="portrait-frame"><span className="portrait-title" lang="ta">ஒரு புத்தகம்.<br />ஓராயிரம் உலகம்.</span><span className="portrait-caption">A book. A thousand worlds.</span></div><div className="hero-books">{[books[2], books[0], books[5]].filter(Boolean).map((book, i) => <button key={book.id} className={`hero-volume volume-${i}`} onClick={() => setActiveBook(book)} aria-label={`Read ${book.title}`}><img src={book.coverUrl} alt={book.title} /></button>)}</div><div className="hero-ledge" /></div>
      </section>}
      <section className="collection-bar" id="collection"><div><p className="eyebrow">Your next chapter</p><h2>{activeTab === 'saved' ? 'My shelf' : activeTab === 'cached' ? 'Ready for offline reading' : 'The collection'}<span>{filteredBooks.length} books</span></h2></div>
        <div className="collection-tools"><label className="search-field"><Search /><input aria-label="Search books or authors" placeholder="Find a book or an author" value={search} onChange={e => setSearch(e.target.value)} />{search && <button aria-label="Clear search" onClick={() => setSearch('')}><X /></button>}</label><button className="icon-button" title="Open a random book" aria-label="Open a random book" disabled={!filteredBooks.length} onClick={() => setActiveBook(filteredBooks[Math.floor(Math.random() * filteredBooks.length)])}><Shuffle /></button></div>
      </section>
      <div className="author-filter" role="group" aria-label="Filter by author"><button aria-pressed={author === 'all'} onClick={() => setAuthor('all')}>All authors</button>{authors.map(name => <button key={name} aria-pressed={author === name} onClick={() => setAuthor(name)}>{name.replace(' Novel', '')}</button>)}</div>
      {loading ? <p className="empty-state" role="status">Arranging your shelves…</p> : catalogError ? <div className="empty-state" role="alert"><h3>The library couldn’t be loaded</h3><p>Check your connection and reload to try again.</p><button className="primary-button" onClick={() => window.location.reload()}>Try again</button></div> : <>
        {!search && activeTab === 'all' && author === 'all' && continueReading.length > 0 && <AuthorShelf title="Continue reading" subtitle="Right where you left off" books={continueReading} {...shelfProps} />}
        {groups.map(([name, items], i) => <AuthorShelf key={name} title={name.replace(' Novel', '')} subtitle={`Shelf ${String(i + 1).padStart(2, '0')}`} books={items} {...shelfProps} />)}
        {!groups.length && <div className="empty-state"><BookOpen /><h3>{search ? 'No books found' : activeTab === 'saved' ? 'Make this shelf your own' : 'Take a story with you'}</h3><p>{search ? 'Try a different title or author.' : activeTab === 'saved' ? 'Use the bookmark on any cover to save a book here.' : 'Open a book and choose Save offline to keep its PDF on this device.'}</p></div>}
      </>}
    </main>
    <footer className="library-footer"><span>Noolagam <span lang="ta">/ நூலகம்</span></span><p>A quiet corner for Tamil literature.</p><a href="https://github.com/srkjs/tamil-books" target="_blank" rel="noreferrer">The book collection <ArrowUpRight /></a></footer>
    {activeBook && <Suspense fallback={<div className="fixed inset-0 z-50 bg-[#f7f4ee] grid place-items-center" role="status">Opening reader…</div>}><PdfReader key={activeBook.id} book={activeBook} initialPage={progressMap[activeBook.id]?.lastPage || 1} githubConfig={githubConfig} isCached={cachedIds.has(activeBook.id)} onCacheChange={handleCacheChange} onProgressChange={handleProgressChange} onClose={closeReader} /></Suspense>}
    {showSettings && <SettingsModal config={githubConfig} onSave={next => { setGithubConfig(next); saveGitHubConfig(next); }} onClose={() => setShowSettings(false)} />}
  </div>;
}
export default App;
