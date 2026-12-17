import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Book, ReadingProgress } from '../types';
import { BookCard } from './BookCard';

interface AuthorShelfProps {
  title: string;
  subtitle?: string;
  books: Book[];
  progressMap: Record<string, ReadingProgress>;
  savedIds: Set<string>;
  cachedIds: Set<string>;
  onOpenBook: (book: Book) => void;
  onToggleSave: (bookId: string, e: React.MouseEvent) => void;
}

export const AuthorShelf: React.FC<AuthorShelfProps> = ({
  title,
  subtitle,
  books,
  progressMap,
  savedIds,
  cachedIds,
  onOpenBook,
  onToggleSave,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (books.length === 0) return null;

  const scrollBy = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const amount = Math.max(320, scrollRef.current.clientWidth * 0.75);
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -amount : amount,
      behavior: 'smooth',
    });
  };

  return (
    <section className="author-shelf">
      <div className="shelf-heading">
        <div className="flex items-baseline gap-3">
          <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#1f1a17]">
            {title}
          </h2>
          <span className="shelf-meta">
            {books.length} {books.length === 1 ? 'book' : 'books'}
          </span>
          {subtitle && (
            <span className="hidden md:inline text-xs text-[#8c7f74]">{subtitle}</span>
          )}
        </div>

        <div className="shelf-controls">
          <button
            type="button"
            onClick={() => scrollBy('left')}
            aria-label={`Scroll ${title} left`}
            className="p-1.5 rounded-full border border-[#1f1a17]/10 bg-white/80 hover:bg-white text-[#1f1a17] shadow-sm transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy('right')}
            aria-label={`Scroll ${title} right`}
            className="p-1.5 rounded-full border border-[#1f1a17]/10 bg-white/80 hover:bg-white text-[#1f1a17] shadow-sm transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="shelf-frame">
        <div
          ref={scrollRef}
          className="shelf-scroll flex gap-4 sm:gap-5 overflow-x-auto pb-3 pt-2"
        >
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              progress={progressMap[book.id]}
              isSaved={savedIds.has(book.id)}
              isCached={cachedIds.has(book.id)}
              onOpen={onOpenBook}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
        <div className="wooden-ledge w-full" />
      </div>
    </section>
  );
};
