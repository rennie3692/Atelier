import React, { useState } from 'react';
import { Scissors, Bookmark, FolderOpen, Plus, Sparkles, Check, Edit2, BookOpen } from 'lucide-react';
import { AtelierProject } from '../types';

interface HeaderProps {
  project: AtelierProject;
  projectsCount: number;
  bookmarksCount: number;
  onOpenProjects: () => void;
  onOpenBookmarks: () => void;
  onNewDesign: () => void;
  onRenameProject: (newTitle: string) => void;
  onOpenGlossary: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  project,
  projectsCount,
  bookmarksCount,
  onOpenProjects,
  onOpenBookmarks,
  onNewDesign,
  onRenameProject,
  onOpenGlossary,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(project.title);

  const handleSaveTitle = () => {
    if (titleInput.trim()) {
      onRenameProject(titleInput.trim());
    }
    setIsEditingTitle(false);
  };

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
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] uppercase font-tech tracking-wider font-bold rounded-full bg-gradient-to-r from-rose-50 to-amber-50 text-rose-800 border border-rose-200/80">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  Pattern Vision AI
                </span>
              </div>
              <p className="text-[11px] text-stone-500 hidden md:block">
                Technical Garment Deconstruction & Step-by-Step Tutorial Finder
              </p>
            </div>
          </div>

          {/* Active Project Info & Quick Rename */}
          <div className="hidden lg:flex items-center gap-2 max-w-sm">
            {isEditingTitle ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                  autoFocus
                  className="px-2.5 py-1 text-sm bg-white border border-rose-300 rounded-lg font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
                <button
                  onClick={handleSaveTitle}
                  className="p-1.5 rounded-lg bg-stone-900 text-white hover:bg-stone-800 transition"
                  title="Save title"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setTitleInput(project.title);
                  setIsEditingTitle(true);
                }}
                className="group flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/80 border border-stone-200/80 hover:border-rose-300 hover:bg-rose-50/40 text-left transition"
                title="Click to rename design"
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-xs text-stone-400 font-tech uppercase">Active:</span>
                <span className="text-sm font-semibold text-stone-800 truncate max-w-[160px]">
                  {project.title}
                </span>
                <Edit2 className="w-3 h-3 text-stone-400 group-hover:text-stone-700 opacity-0 group-hover:opacity-100 transition" />
              </button>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2">
            {/* Beginner Glossary Button */}
            <button
              onClick={onOpenGlossary}
              id="header-glossary-btn"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100/80 border border-rose-200/80 rounded-xl transition shadow-2xs active:scale-95"
              title="Open Beginner Sewing & Couture Glossary"
            >
              <BookOpen className="w-4 h-4 text-rose-600" />
              <span className="hidden sm:inline">Sewing Guide</span>
            </button>

            {/* New Design Button */}
            <button
              onClick={onNewDesign}
              id="header-new-design-btn"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium bg-stone-900 hover:bg-stone-800 text-stone-100 rounded-xl shadow-sm transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Design</span>
              <span className="sm:hidden">New</span>
            </button>

            {/* Saved Bookmarks Button */}
            <button
              onClick={onOpenBookmarks}
              id="header-bookmarks-btn"
              className="relative p-2 rounded-xl hover:bg-stone-100 text-stone-700 border border-stone-200 transition"
              title="View Bookmarked Tutorials"
            >
              <Bookmark className="w-4 h-4" />
              {bookmarksCount > 0 && (
                <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-gradient-to-r from-rose-600 to-amber-600 rounded-full shadow-xs">
                  {bookmarksCount}
                </span>
              )}
            </button>

            {/* Projects Library Button */}
            <button
              onClick={onOpenProjects}
              id="header-projects-btn"
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-stone-700 hover:bg-stone-100 border border-stone-200 rounded-xl transition"
              title="Manage Saved Studio Projects"
            >
              <FolderOpen className="w-4 h-4 text-stone-500" />
              <span className="hidden sm:inline">Projects</span>
              <span className="px-1.5 py-0.2 text-[11px] font-tech font-semibold bg-stone-200 text-stone-700 rounded-md">
                {projectsCount}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
