import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, Menu, Scissors, Search, X } from 'lucide-react';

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
    <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-md border-b border-hairline">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Brand Wordmark */}
          <a
            href="#garment-search"
            onClick={(e) => {
              e.preventDefault();
              onOpenSearch();
            }}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span className="w-8 h-8 rounded-lg bg-[#5F7D6D] text-surface flex items-center justify-center shrink-0 group-hover:bg-[#4F6B5C] transition-colors">
              <Scissors className="w-4 h-4 -rotate-45" aria-hidden="true" />
            </span>
            <span className="font-couture text-3xl text-ink tracking-tight group-hover:text-accent transition-colors">
              Atelier
            </span>
          </a>

          {/* Hamburger Navigation Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMenuOpen}
                aria-controls="header-menu"
                onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
                className="relative p-2.5 rounded-lg bg-surface hover:bg-surface-subtle text-ink border border-hairline transition-colors"
              >
                {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                {bookmarksCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-semibold font-tech text-surface bg-accent rounded-full">
                    {bookmarksCount}
                  </span>
                )}
              </button>

              {isMenuOpen && (
                <nav
                  id="header-menu"
                  aria-label="Main menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-hairline bg-surface p-1.5 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenSearch();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap"
                  >
                    <Search className="w-4 h-4 text-ink-secondary shrink-0" />
                    <span>Search tutorials</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenBookmarks();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap"
                  >
                    <Bookmark className="w-4 h-4 text-accent shrink-0" />
                    <span>Saved tutorials</span>
                    {bookmarksCount > 0 && (
                      <span className="ml-auto text-xs font-semibold font-tech text-accent">
                        {bookmarksCount}
                      </span>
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


