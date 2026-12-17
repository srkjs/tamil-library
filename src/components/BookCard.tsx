import React, { useState } from 'react';
import { Bookmark, CheckCircle2, BookOpen } from 'lucide-react';
import type { Book, ReadingProgress } from '../types';

interface BookCardProps {
  book: Book;
  progress?: ReadingProgress;
  isSaved: boolean;
  isCached: boolean;
  onOpen: (book: Book) => void;
  onToggleSave: (bookId: string, e: React.MouseEvent) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  progress,
  isSaved,
  isCached,
  onOpen,
  onToggleSave,
}) => {
  const [imgError, setImgError] = useState(false);

  const pct =
    progress && progress.totalPages > 0
      ? Math.min(100, Math.round((progress.lastPage / progress.totalPages) * 100))
      : 0;

  return (
    <div
      onClick={() => onOpen(book)}
      className="book-card group relative flex-shrink-0 w-[142px] sm:w-[158px] cursor-pointer select-none"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpen(book);
        }
      }}
    >
      <div
        className="book-cover-frame relative w-full h-[206px] sm:h-[228px] rounded-r-md rounded-l-[2px] overflow-hidden"
        style={{ backgroundColor: book.spineColor }}
      >
        {!imgError ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full p-3 flex flex-col justify-between text-white/95">
            <span className="text-[10px] uppercase tracking-widest opacity-75">
              {book.author}
            </span>
            <span className="font-serif-editorial text-sm font-semibold leading-snug line-clamp-4">
              {book.title}
            </span>
            <BookOpen className="w-4 h-4 opacity-60 self-end" />
          </div>
        )}

        {/* Top action badges */}
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
          {isCached && (
            <span
              title="Cached for offline reading"
              className="bg-emerald-900/85 text-emerald-100 p-1 rounded-full backdrop-blur-sm shadow"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          )}
          <button
            type="button"
            onClick={(e) => onToggleSave(book.id, e)}
            title={isSaved ? 'Remove from My Shelf' : 'Add to My Shelf'}
            className={`book-save p-1.5 rounded-full backdrop-blur-sm shadow transition-opacity ${
              isSaved
                ? 'bg-[#a3483b] text-white opacity-100'
                : 'bg-black/55 text-white opacity-0 group-hover:opacity-100'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Hover read overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2.5">
          <span className="text-white text-xs font-medium flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            {progress ? `Resume p.${progress.lastPage}` : 'Read Book'}
          </span>
        </div>

        {/* Reading progress bar */}
        {pct > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/35 z-10">
            <div
              className="h-full bg-[#c28e42]"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      {/* Title & Author below book */}
      <div className="mt-2 px-0.5">
        <h3 className="text-[13px] font-medium text-[#1f1a17] leading-tight line-clamp-2">
          {book.title}
        </h3>
        <p className="text-[11px] text-[#8c7f74] mt-0.5 truncate">{book.author}</p>
      </div>
    </div>
  );
};
