import React, { useEffect, useRef, useState } from 'react';
import { Scissors, Bookmark, Search, Menu, X } from 'lucide-react';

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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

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

          <div className="flex items-center gap-2">
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMenuOpen}
                aria-controls="header-menu"
                onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
                className="relative p-2 rounded-xl hover:bg-stone-100 text-stone-700 border border-stone-200 transition"
              >
                {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                {bookmarksCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-stone-900 rounded-full">
                    {bookmarksCount}
                  </span>
                )}
              </button>
              {isMenuOpen && (
                <nav
                  id="header-menu"
                  aria-label="Main menu"
                  className="absolute right-0 mt-2 w-52 rounded-xl border border-stone-200 bg-white p-2 shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenSearch();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-100"
                  >
                    <Search className="w-4 h-4" />
                    Search tutorials
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenBookmarks();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-100"
                  >
                    <Bookmark className="w-4 h-4" />
                    Saved tutorials
                    {bookmarksCount > 0 && (
                      <span className="ml-auto text-xs text-stone-500">{bookmarksCount}</span>
                    )}
                  </button>
                </nav>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
