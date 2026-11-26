import React, { useState } from 'react';
import {
  X,
  Bookmark,
  ExternalLink,
  Trash2,
  Edit2,
  Check,
  Play,
  Youtube,
  Clock,
  Filter,
} from 'lucide-react';
import { BookmarkedVideo, TutorialCategory } from '../types';

interface BookmarksDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  bookmarks: BookmarkedVideo[];
  onRemoveBookmark: (videoId: string) => void;
  onUpdateBookmarkNotes: (videoId: string, notes: string) => void;
}

export const BookmarksDrawer: React.FC<BookmarksDrawerProps> = ({
  isOpen,
  onClose,
  bookmarks,
  onRemoveBookmark,
  onUpdateBookmarkNotes,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState<string>('');

  if (!isOpen) return null;

  const filteredBookmarks = bookmarks.filter((b) => {
    if (selectedFilter === 'all') return true;
    return b.category === selectedFilter;
  });

  const handleStartEditNote = (b: BookmarkedVideo) => {
    setEditingNotesId(b.id);
    setNoteInput(b.designerNotes || '');
  };

  const handleSaveNote = (videoId: string) => {
    onUpdateBookmarkNotes(videoId, noteInput.trim());
    setEditingNotesId(null);
  };

  const categoryLabels: Record<string, string> = {
    all: 'All',
    assembly: 'Full tutorial',
    pattern: 'Pattern',
    draping: 'Shape fabric',
    construction: 'Sewing steps',
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-md bg-surface h-full border-l border-hairline flex flex-col z-10">
        {/* Drawer Header */}
        <div className="p-5 border-b border-hairline flex items-center justify-between bg-canvas">
          <div>
            <h3 className="font-couture text-2xl font-normal text-ink">
              Saved tutorials
            </h3>
            <p className="text-xs text-ink-muted font-tech mt-0.5">
              {bookmarks.length} saved {bookmarks.length === 1 ? 'video' : 'videos'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-subtle text-ink-secondary hover:text-ink transition-colors"
            aria-label="Close saved tutorials"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filters */}
        <div className="px-4 py-3 border-b border-hairline bg-surface flex items-center gap-1.5 overflow-x-auto text-xs">
          {['all', 'assembly', 'pattern', 'draping', 'construction'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedFilter === cat
                  ? 'bg-accent text-surface'
                  : 'text-ink-secondary hover:text-ink hover:bg-surface-subtle'
              }`}
            >
              {categoryLabels[cat]}
            </button>
          ))}
        </div>

        {/* Bookmarks List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {filteredBookmarks.length === 0 ? (
            <div className="text-center py-16 px-4 text-ink-muted">
              <Bookmark className="w-10 h-10 mx-auto mb-3 stroke-[1.5] text-hairline-strong" />
              <p className="text-sm font-semibold text-ink">No saved tutorials yet</p>
              <p className="text-xs text-ink-muted mt-1 max-w-xs mx-auto">
                Save tutorials from any search category to build your personal sewing playlist.
              </p>
            </div>
          ) : (
            filteredBookmarks.map((video) => (
              <div
                key={video.id}
                className="bg-surface rounded-xl border border-hairline overflow-hidden hover:border-hairline-strong transition-colors flex flex-col"
              >
                <div className="flex gap-3 p-3.5">
                  {/* Thumbnail */}
                  <div className="relative w-28 h-20 bg-surface-subtle rounded-lg overflow-hidden shrink-0">
                    {video.thumbnailUrl ? (
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-surface-subtle">
                        <Youtube className="w-6 h-6 text-ink-muted" />
                      </div>
                    )}
                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute inset-0 bg-ink/25 flex items-center justify-center hover:bg-ink/10 transition-colors"
                      title="Open on YouTube"
                    >
                      <Play className="w-5 h-5 text-surface fill-current" />
                    </a>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-xs text-ink-muted">
                        {categoryLabels[video.category] || video.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(video.id)}
                        className="text-ink-muted hover:text-red-700 transition-colors p-1"
                        title="Remove saved tutorial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <h4 className="text-xs font-semibold text-ink line-clamp-2 leading-snug">
                      {video.title}
                    </h4>
                    <p className="text-xs text-ink-muted mt-0.5 truncate">{video.channelTitle}</p>
                  </div>
                </div>

                {/* Designer Notes Section */}
                <div className="px-3.5 pb-3.5 pt-2.5 border-t border-hairline bg-canvas/70">
                  {editingNotesId === video.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Add personal notes, timestamps, or technique reminders..."
                        rows={2}
                        className="w-full text-xs p-2.5 bg-surface border border-hairline-strong rounded-lg text-ink focus:outline-none focus:border-accent"
                        autoFocus
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingNotesId(null)}
                          className="px-2.5 py-1 text-xs text-ink-secondary hover:text-ink"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveNote(video.id)}
                          className="px-3 py-1 text-xs bg-accent hover:bg-accent-hover text-surface rounded-md flex items-center gap-1 transition-colors"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save note</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {video.designerNotes || (
                          <span className="text-ink-muted">
                            No notes yet. Click edit to add reminders.
                          </span>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleStartEditNote(video)}
                        className="text-ink-muted hover:text-ink p-1 shrink-0 transition-colors"
                        title="Edit note"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="mt-2.5 pt-2.5 border-t border-hairline flex items-center justify-between text-xs">
                    <span className="text-ink-muted font-tech">
                      Saved {new Date(video.savedAt).toLocaleDateString()}
                    </span>
                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      <span>Open on YouTube</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-hairline bg-canvas flex items-center justify-between text-xs text-ink-muted">
          <span>Stored locally in browser</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-ink hover:bg-ink/90 text-surface rounded-lg text-xs font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

