import React, { useEffect, useRef, useState } from 'react';
import { Camera, Clock, Image as ImageIcon, Search, Video, X } from 'lucide-react';
import { UploadedImage } from '../types';
import { compressImageFile } from '../lib/compression';
import {
  ClarificationOption,
  ClarificationQuestion,
  ClarificationSelection,
} from '../lib/clarification';

export interface EverydayWordSuggestion {
  label: string;
  query: string;
}

export const EVERYDAY_WORD_SUGGESTIONS: EverydayWordSuggestion[] = [
  { label: 'Puff sleeves', query: 'puff sleeve sewing tutorial' },
  { label: 'Gathered skirt', query: 'gathered skirt sewing tutorial' },
  { label: 'Wrap bodice', query: 'wrap bodice sewing tutorial' },
  { label: 'Ruched dress', query: 'ruched dress sewing tutorial' },
  { label: 'Sweetheart neckline', query: 'sweetheart neckline sewing tutorial' },
  { label: 'Bias cut slip', query: 'bias cut slip dress sewing tutorial' },
  { label: 'Invisible zipper', query: 'invisible zipper sewing tutorial' },
  { label: 'Pleated skirt', query: 'pleated skirt sewing tutorial' },
];

interface UploadSectionProps {
  images: UploadedImage[];
  searchQuery: string;
  recentSearches: string[];
  clarificationQuestions: ClarificationQuestion[];
  clarificationSelections: Record<string, ClarificationSelection>;
  clarifiedPreview: string;
  hasResultsVisible: boolean;
  isLoading: boolean;
  loadingLabel?: string;
  onImagesChange: (images: UploadedImage[]) => void;
  onSearchQueryChange: (query: string) => void;
  onSelectSuggestion: (query: string) => void;
  onToggleClarification: (question: ClarificationQuestion, option: ClarificationOption) => void;
  onDismissClarifications: () => void;
  onSearchSubmit: () => void;
  onSelectRecentSearch: (query: string) => void;
  onClearRecentSearches: () => void;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  images,
  searchQuery,
  recentSearches,
  clarificationQuestions,
  clarificationSelections,
  clarifiedPreview,
  hasResultsVisible,
  isLoading,
  loadingLabel,
  onImagesChange,
  onSearchQueryChange,
  onSelectSuggestion,
  onToggleClarification,
  onDismissClarifications,
  onSearchSubmit,
  onSelectRecentSearch,
  onClearRecentSearches,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (videoPreview) {
        URL.revokeObjectURL(videoPreview);
      }
    };
  }, [videoPreview]);

  const handleImages = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const remaining = 3 - images.length;
    if (remaining <= 0) {
      setError('You can attach up to three garment images.');
      return;
    }

    setIsProcessing(true);
    try {
      const accepted = Array.from(files)
        .filter((file) => file.type.startsWith('image/'))
        .slice(0, remaining);
      if (!accepted.length) throw new Error('Choose a JPG, PNG, or WebP image.');
      const processed = await Promise.all(accepted.map(compressImageFile));
      onImagesChange([...images, ...processed]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The image could not be uploaded.');
    } finally {
      setIsProcessing(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const extractVideoFrames = (video: HTMLVideoElement, duration: number): Promise<UploadedImage[]> =>
    new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Your browser cannot process this video.'));
        return;
      }

      const times = [0.1, 0.35, 0.65, 0.9]
        .map((ratio) => Math.max(0, Math.min(duration - 0.1, duration * ratio)))
        .filter((time, index, all) => all.indexOf(time) === index);
      const frames: UploadedImage[] = [];

      const capture = (index: number) => {
        if (index >= times.length || frames.length >= 3) {
          resolve(frames);
          return;
        }
        video.currentTime = times[index];
      };

      video.onseeked = () => {
        const maxWidth = 900;
        const scale = Math.min(1, maxWidth / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        frames.push({
          id: `frame_${Date.now()}_${frames.length}`,
          name: `video-frame-${frames.length + 1}.jpg`,
          dataUrl,
          mimeType: 'image/jpeg',
          sizeKb: Math.round((dataUrl.length * 3) / 4 / 1024),
        });
        capture(frames.length);
      };

      video.onerror = () => reject(new Error('This video format could not be opened.'));
      capture(0);
    });

  const handleVideo = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('video/')) {
      setError('Choose a supported video file.');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError('Choose a video smaller than 100 MB.');
      return;
    }

    setIsProcessing(true);
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
    }
    const url = URL.createObjectURL(file);
    setVideoPreview(url);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = url;

    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('This video format could not be opened.'));
      });
      if (!Number.isFinite(video.duration) || video.duration <= 0) {
        throw new Error('The video has no readable duration.');
      }
      const frames = await extractVideoFrames(video, video.duration);
      onImagesChange(frames);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The video could not be processed.');
    } finally {
      setIsProcessing(false);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (imageId: string) => {
    const remaining = images.filter((item) => item.id !== imageId);
    if (remaining.length === 0 && videoPreview) {
      URL.revokeObjectURL(videoPreview);
      setVideoPreview(null);
    }
    onImagesChange(remaining);
  };

  const handleSelectSuggestionClick = (phrase: string) => {
    setError(null);
    onSelectSuggestion(phrase);
    requestAnimationFrame(() => {
      const input = searchInputRef.current;
      if (input) {
        input.focus();
        input.setSelectionRange(phrase.length, phrase.length);
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSearch || isLoading || isProcessing) return;
    setError(null);
    onSearchSubmit();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = e.dataTransfer.files;
    if (!droppedFiles?.length) return;
    const firstFile = droppedFiles[0];
    if (firstFile.type.startsWith('video/')) {
      handleVideo(firstFile);
    } else {
      handleImages(droppedFiles);
    }
  };

  const canSearch = searchQuery.trim().length > 0 || images.length > 0;
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const selectedClarificationsList: ClarificationSelection[] = Object.values(clarificationSelections);

  return (
    <section
      id="garment-search"
      className={`max-w-3xl mx-auto transition-all ${
        hasResultsVisible ? 'pt-2 pb-2 sm:pt-3 sm:pb-3' : 'py-6 sm:py-12'
      }`}
    >
      <div className={`text-center ${hasResultsVisible ? 'mb-4 sm:mb-5' : 'mb-7 sm:mb-8'}`}>
        <h1
          className={`font-couture font-normal text-ink leading-[1.05] ${
            hasResultsVisible ? 'text-3xl sm:text-4xl' : 'text-5xl sm:text-6xl'
          }`}
        >
          Find a sewing tutorial
        </h1>
        {!hasResultsVisible && (
          <p className="mt-3 text-sm sm:text-base text-ink-secondary">
            Upload a garment photo, describe what you want to make, or combine both.
          </p>
        )}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDragging(false);
          }
        }}
        onDrop={handleDrop}
        className={`bg-surface border rounded-2xl p-4 sm:p-6 transition-colors ${
          isDragging ? 'border-accent bg-accent-soft/30' : 'border-hairline'
        }`}
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => handleImages(e.target.files)}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleImages(e.target.files)}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => handleVideo(e.target.files?.[0])}
        />

        {/* Single Universal Search Bar + Single Search Button */}
        <form onSubmit={handleSubmit}>
          <label htmlFor="universal-search-input" className="sr-only">
            Search sewing tutorials
          </label>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex items-center flex-1 rounded-xl border border-hairline-strong bg-canvas/50 focus-within:bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15 transition-colors px-3.5 py-2">
              <Search className="w-4 h-4 text-ink-muted shrink-0 mr-2.5" aria-hidden="true" />
              <input
                id="universal-search-input"
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Describe a garment, sleeve, neckline, or attach a photo..."
                className="flex-1 min-w-0 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none py-1.5"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchQueryChange('');
                    searchInputRef.current?.focus();
                  }}
                  className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors shrink-0"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="h-5 w-px bg-hairline mx-1.5 shrink-0" aria-hidden="true" />

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={images.length >= 3 || isProcessing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-secondary hover:text-ink hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  title={images.length >= 3 ? 'Maximum 3 photos attached' : 'Upload garment photo'}
                  aria-label="Upload garment photo"
                >
                  <ImageIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={images.length >= 3 || isProcessing}
                  className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Take garment photo"
                  aria-label="Take garment photo"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  disabled={isProcessing}
                  className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Upload short garment video"
                  aria-label="Upload short garment video"
                >
                  <Video className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={!canSearch || isLoading || isProcessing}
              className="px-6 py-3 rounded-xl bg-accent hover:bg-accent-hover text-surface text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors shrink-0 whitespace-nowrap"
            >
              {isLoading || isProcessing ? (
                <>
                  <span className="w-4 h-4 border-2 border-surface border-t-transparent rounded-full animate-spin" />
                  <span>{isProcessing ? 'Preparing...' : loadingLabel || 'Searching...'}</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </>
              )}
            </button>
          </div>

          {/* Attached Garment References */}
          {images.length > 0 && (
            <div className="mt-4 pt-4 border-t border-hairline">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <p className="text-xs font-medium text-ink-secondary">
                  Attached garment reference ({images.length}/3)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (videoPreview) {
                      URL.revokeObjectURL(videoPreview);
                      setVideoPreview(null);
                    }
                    onImagesChange([]);
                  }}
                  className="text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                >
                  Remove all
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {images.slice(0, 3).map((image, index) => (
                  <div
                    key={image.id}
                    className="relative aspect-[4/3] rounded-lg overflow-hidden border border-hairline bg-surface-subtle"
                  >
                    <img
                      src={image.dataUrl}
                      alt={`Garment reference ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(image.id)}
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-ink/80 hover:bg-ink text-surface transition-colors"
                      aria-label={`Remove garment reference ${index + 1}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inline Clarification Questions (feeds into the same search without auto-searching) */}
          {clarificationQuestions.length > 0 && (
            <div
              className="mt-4 rounded-xl bg-canvas border border-hairline p-4"
              aria-label="Clarify your search"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-medium text-ink">
                  Narrow this down before searching
                </p>
                <button
                  type="button"
                  onClick={onDismissClarifications}
                  className="text-xs text-ink-muted hover:text-ink transition-colors"
                >
                  Skip
                </button>
              </div>

              <div className="space-y-3">
                {clarificationQuestions.map((question) => {
                  const selected = clarificationSelections[question.id];
                  return (
                    <div key={question.id}>
                      <p className="text-xs text-ink-secondary mb-1.5">{question.prompt}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {question.options.map((option) => {
                          const isSelected = selected?.label === option.label;
                          return (
                            <button
                              key={option.label}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => onToggleClarification(question, option)}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                                isSelected
                                  ? 'bg-accent text-surface border-accent'
                                  : 'bg-surface hover:bg-surface-subtle border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong'
                              }`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedClarificationsList.length > 0 && (
                <p className="mt-3 pt-2.5 border-t border-hairline text-xs text-ink-secondary">
                  {images.length > 0 ? (
                    <>
                      Will search using your photo
                      {searchQuery.trim() ? ` + “${searchQuery.trim()}”` : ''} (
                      {selectedClarificationsList.map((s) => s.label).join(' · ')}) — click{' '}
                      <span className="font-semibold text-ink">Search</span> when ready.
                    </>
                  ) : (
                    <>
                      Ready to search: <span className="font-semibold text-ink">“{clarifiedPreview}”</span> — click{' '}
                      <span className="font-semibold text-ink">Search</span> when ready.
                    </>
                  )}
                </p>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800"
            >
              {error}
            </p>
          )}
        </form>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <div className="mt-4 pt-3.5 border-t border-hairline">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Recent Searches</span>
              </p>
              <button
                type="button"
                onClick={onClearRecentSearches}
                disabled={isLoading || isProcessing}
                className="text-xs text-ink-muted hover:text-ink disabled:opacity-40 transition-colors"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5" role="list" aria-label="Recent searches">
              {recentSearches.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="listitem"
                  disabled={isLoading || isProcessing}
                  onClick={() => onSelectRecentSearch(item)}
                  title={item}
                  className="max-w-[240px] truncate px-2.5 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-subtle hover:border-hairline-strong text-xs text-ink-secondary hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Everyday Words Clickable Suggestions */}
        <div className="mt-4 pt-3.5 border-t border-hairline">
          <p className="text-xs font-medium text-ink-muted mb-2">Everyday words</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Everyday words suggestions">
            {EVERYDAY_WORD_SUGGESTIONS.map((suggestion) => {
              const isSelected = normalizedQuery === suggestion.query.toLowerCase();
              return (
                <button
                  key={suggestion.label}
                  type="button"
                  onClick={() => handleSelectSuggestionClick(suggestion.query)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-accent-soft border-accent-border text-accent'
                      : 'bg-canvas hover:bg-surface-subtle border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong'
                  }`}
                >
                  {suggestion.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
