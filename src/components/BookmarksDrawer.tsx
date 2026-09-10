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

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-amber-700" />
            <div>
              <h3 className="font-couture text-xl font-bold text-stone-900">
                Bookmarked Tutorials
              </h3>
              <p className="text-[11px] text-stone-500 font-tech">
                {bookmarks.length} SAVED VIDEO{bookmarks.length === 1 ? '' : 'S'} IN THIS PROJECT
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-stone-200 text-stone-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filters */}
        <div className="p-3 border-b border-stone-200 bg-white flex items-center gap-1.5 overflow-x-auto text-xs">
          <span className="text-[10px] font-tech text-stone-400 uppercase mr-1">Filter:</span>
          {['all', 'assembly', 'pattern', 'draping', 'construction'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedFilter(cat)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition whitespace-nowrap ${
                selectedFilter === cat
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {cat === 'all' ? 'All' : cat}
            </button>
          ))}
        </div>

        {/* Bookmarks List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {filteredBookmarks.length === 0 ? (
            <div className="text-center py-16 px-4 text-stone-400">
              <Bookmark className="w-12 h-12 mx-auto mb-3 stroke-1 text-stone-300" />
              <p className="text-sm font-semibold text-stone-700">No saved tutorials yet</p>
              <p className="text-xs text-stone-500 mt-1 max-w-xs mx-auto">
                Bookmark tutorials from any search category to build your personal project pattern making playlist.
              </p>
            </div>
          ) : (
            filteredBookmarks.map((video) => (
              <div
                key={video.id}
                className="bg-white rounded-lg border border-stone-200 overflow-hidden shadow-xs hover:border-stone-300 transition flex flex-col"
              >
                <div className="flex gap-3 p-3">
                  {/* Thumbnail */}
                  <div className="relative w-28 h-20 bg-stone-100 rounded overflow-hidden shrink-0">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute inset-0 bg-stone-950/30 flex items-center justify-center hover:bg-stone-950/10 transition"
                      title="Open in YouTube"
                    >
                      <Play className="w-5 h-5 text-white fill-current" />
                    </a>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-tech uppercase px-1.5 py-0.2 bg-stone-100 text-stone-700 rounded">
                        {video.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(video.id)}
                        className="text-stone-400 hover:text-red-600 transition p-1"
                        title="Remove bookmark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <h4 className="text-xs font-bold text-stone-900 line-clamp-2 leading-tight">
                      {video.title}
                    </h4>
                    <p className="text-[11px] text-stone-500 mt-0.5">{video.channelTitle}</p>
                  </div>
                </div>

                {/* Designer Notes Section */}
                <div className="px-3 pb-3 pt-1 border-t border-stone-100 bg-stone-50/50">
                  {editingNotesId === video.id ? (
                    <div className="space-y-1.5">
                      <textarea
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Add personal notes, timestamps, or technique reminders..."
                        rows={2}
                        className="w-full text-xs p-2 bg-white border border-stone-300 rounded focus:outline-none focus:ring-1 focus:ring-stone-800"
                        autoFocus
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingNotesId(null)}
                          className="px-2 py-0.5 text-xs text-stone-600 hover:text-stone-900"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveNote(video.id)}
                          className="px-2.5 py-0.5 text-xs bg-stone-900 text-white rounded hover:bg-stone-800 flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save Note</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] text-stone-600 italic leading-relaxed">
                        {video.designerNotes || (
                          <span className="text-stone-400 not-italic">
                            No notes added yet. Click edit to add pattern notes.
                          </span>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleStartEditNote(video)}
                        className="text-stone-400 hover:text-stone-700 p-0.5 shrink-0"
                        title="Edit note"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div className="mt-2 pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-stone-400 font-tech text-[10px]">
                      Saved {new Date(video.savedAt).toLocaleDateString()}
                    </span>
                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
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
        <div className="p-3 border-t border-stone-200 bg-stone-50 flex items-center justify-between text-xs text-stone-500">
          <span className="font-tech text-[11px]">Stored locally in browser</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-stone-900 text-white rounded text-xs hover:bg-stone-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
