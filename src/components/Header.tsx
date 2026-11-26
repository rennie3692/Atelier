import React from 'react';
import { Scissors, Bookmark, Search } from 'lucide-react';

interface HeaderProps {
  bookmarksCount: number;
  onOpenBookmarks: () => void;
  onOpenSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  bookmarksCount,
  onOpenBookmarks,
  onOpenSearch,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-stone-200/90 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Logo & Brand Identity */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 via-amber-500 to-violet-700 text-white flex items-center justify-center shadow-sm shadow-rose-900/10">
              <Scissors className="w-5 h-5 -rotate-45" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-couture text-2xl sm:text-3xl font-bold tracking-wider bg-gradient-to-r from-stone-900 via-rose-950 to-stone-800 bg-clip-text text-transparent">
                  ATELIER
                </span>
              </div>
              <p className="text-[11px] text-stone-500 hidden md:block">Find sewing tutorials for the garments you want to make.</p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSearch}
              className="flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-stone-700 hover:bg-stone-100 border border-stone-200 rounded-xl transition"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
            <button
              onClick={onOpenBookmarks}
              className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-stone-100 text-stone-700 border border-stone-200 transition"
            >
              <Bookmark className="w-4 h-4" />
              <span className="hidden sm:inline">Saved</span>
              {bookmarksCount > 0 && (
                <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-stone-900 rounded-full">
                  {bookmarksCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
