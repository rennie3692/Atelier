import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  Layers,
  Scissors,
  Compass,
  Play,
  Clock,
  Youtube,
  Share2,
  Link2,
  FileText,
  Check,
  Users,
  ArrowUpDown,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import {
  GarmentAnalysis,
  TutorialCategory,
  TutorialVideo,
  BookmarkedVideo,
} from '../types';
import {
  DEFAULT_TUTORIAL_FILTERS,
  DurationFilter,
  PopularityFilter,
  TutorialSortOption,
  filterAndSortTutorials,
  formatCompactCount,
  getChannelPopularityScore,
  parseDurationToSeconds,
} from '../lib/tutorialFilters';

interface TutorialSearchSectionProps {
  analysis: GarmentAnalysis | null;
  projectTitle?: string;
  bookmarkedVideos: BookmarkedVideo[];
  activeCategory: TutorialCategory;
  activeQuery: string;
  searchResults: TutorialVideo[];
  isSearching: boolean;
  onCategoryChange: (category: TutorialCategory, nextQuery?: string) => void;
  onSelectQueryStyle: (query: string) => void;
  onToggleBookmark: (video: TutorialVideo) => void;
}

const DURATION_FILTER_OPTIONS: { id: DurationFilter; label: string }[] = [
  { id: 'all', label: 'Any length' },
  { id: 'short', label: 'Under 10 min' },
  { id: 'medium', label: '10–25 min' },
  { id: 'long', label: '25+ min' },
];

const POPULARITY_FILTER_OPTIONS: { id: PopularityFilter; label: string }[] = [
  { id: 'all', label: 'All channels' },
  { id: 'popular', label: '10K+ subs' },
  { id: 'established', label: '100K+ subs' },
];

const SORT_OPTIONS: { id: TutorialSortOption; label: string; description: string }[] = [
  { id: 'relevance', label: 'Best match', description: 'Closest match to your search' },
  { id: 'duration_asc', label: 'Duration: Shortest first', description: 'Quickest tutorials first' },
  { id: 'duration_desc', label: 'Duration: Longest first', description: 'In-depth tutorials first' },
  {
    id: 'popularity',
    label: 'Popularity: Top channels',
    description: 'By channel subscribers & views',
  },
];

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy when clipboard API is blocked in iframes
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

const CATEGORY_TABS: {
  id: TutorialCategory;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'assembly',
    label: 'Full tutorial',
    subtitle: 'Follow each step',
    icon: Scissors,
  },
  {
    id: 'pattern',
    label: 'Make a pattern',
    subtitle: 'Draw the pattern pieces',
    icon: Compass,
  },
  {
    id: 'draping',
    label: 'Shape the fabric',
    subtitle: 'Pin fabric on a dress form',
    icon: Layers,
  },
  {
    id: 'construction',
    label: 'Sewing steps',
    subtitle: 'Zippers, seams, and hems',
    icon: Sparkles,
  },
];

export const TutorialSearchSection: React.FC<TutorialSearchSectionProps> = ({
  analysis,
  projectTitle,
  bookmarkedVideos,
  activeCategory,
  activeQuery,
  searchResults,
  isSearching,
  onCategoryChange,
  onSelectQueryStyle,
  onToggleBookmark,
}) => {
  const [queryStyle, setQueryStyle] = useState<'creator' | 'academic'>('creator');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>(DEFAULT_TUTORIAL_FILTERS.duration);
  const [popularityFilter, setPopularityFilter] = useState<PopularityFilter>(
    DEFAULT_TUTORIAL_FILTERS.popularity,
  );
  const [sortBy, setSortBy] = useState<TutorialSortOption>(DEFAULT_TUTORIAL_FILTERS.sortBy);
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const [openShareVideoId, setOpenShareVideoId] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<{ videoId: string; label: string } | null>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  // Reset restrictive filters when starting a new search query so fresh results are never hidden
  useEffect(() => {
    setDurationFilter(DEFAULT_TUTORIAL_FILTERS.duration);
    setPopularityFilter(DEFAULT_TUTORIAL_FILTERS.popularity);
  }, [activeQuery]);

  const filteredResults = useMemo(
    () =>
      filterAndSortTutorials(searchResults, {
        duration: durationFilter,
        popularity: popularityFilter,
        sortBy,
      }),
    [searchResults, durationFilter, popularityFilter, sortBy],
  );

  const hasActiveFilters =
    durationFilter !== 'all' || popularityFilter !== 'all' || sortBy !== 'relevance';

  const activeSortOption = useMemo(
    () => SORT_OPTIONS.find((option) => option.id === sortBy) || SORT_OPTIONS[0],
    [sortBy],
  );

  const hasMetadata = useMemo(
    () =>
      searchResults.some(
        (video) =>
          parseDurationToSeconds(video) !== null ||
          getChannelPopularityScore(video) !== null ||
          typeof video.viewCount === 'number',
      ),
    [searchResults],
  );

  const handleResetFilters = () => {
    setDurationFilter(DEFAULT_TUTORIAL_FILTERS.duration);
    setPopularityFilter(DEFAULT_TUTORIAL_FILTERS.popularity);
    setSortBy(DEFAULT_TUTORIAL_FILTERS.sortBy);
    setIsSortMenuOpen(false);
  };

  useEffect(() => {
    if (!isSortMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !sortMenuRef.current?.contains(event.target)) {
        setIsSortMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsSortMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSortMenuOpen]);

  useEffect(() => {
    if (!openShareVideoId) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !shareMenuRef.current?.contains(event.target)) {
        setOpenShareVideoId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenShareVideoId(null);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openShareVideoId]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showShareFeedback = (videoId: string, label: string) => {
    setShareFeedback({ videoId, label });
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setShareFeedback((current) => (current?.videoId === videoId ? null : current));
    }, 2200);
  };

  const buildProjectOverview = (video: TutorialVideo): { title: string; text: string } => {
    const subject =
      analysis?.garmentType?.trim() ||
      activeQuery.trim() ||
      (projectTitle && projectTitle !== 'Untitled garment' ? projectTitle.trim() : 'Sewing project');

    const lines: string[] = [`Atelier Sewing Project — ${subject}`];
    if (analysis?.silhouette) {
      lines.push(`Silhouette: ${analysis.silhouette}`);
    }
    if (analysis?.components && analysis.components.length > 0) {
      lines.push(`Key details: ${analysis.components.slice(0, 4).map((c) => c.name).join(', ')}`);
    } else if (activeQuery.trim() && activeQuery.trim().toLowerCase() !== subject.toLowerCase()) {
      lines.push(`Search: ${activeQuery.trim()}`);
    }
    lines.push(`Tutorial: ${video.title} (${video.channelTitle})`);
    lines.push(video.videoUrl);

    return {
      title: `Atelier — ${subject}`,
      text: lines.join('\n'),
    };
  };

  const handleCopyTutorialLink = async (video: TutorialVideo) => {
    const copied = await copyTextToClipboard(video.videoUrl);
    setOpenShareVideoId(null);
    showShareFeedback(video.id, copied ? 'Link copied' : 'Copy failed');
  };

  const handleShareProjectOverview = async (video: TutorialVideo) => {
    const overview = buildProjectOverview(video);
    setOpenShareVideoId(null);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: overview.title,
          text: overview.text,
          url: video.videoUrl,
        });
        showShareFeedback(video.id, 'Shared');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall back to copying overview text when Web Share is blocked (e.g., iframe context)
      }
    }

    const copied = await copyTextToClipboard(overview.text);
    showShareFeedback(video.id, copied ? 'Overview copied' : 'Copy failed');
  };

  const activeCategoryInfo = analysis?.categoriesQueries?.[activeCategory];

  const handleTabSwitch = (cat: TutorialCategory) => {
    const catData = analysis?.categoriesQueries?.[cat];
    if (catData) {
      const nextQuery = (queryStyle === 'creator' ? catData.creator : catData.academic)?.trim();
      onCategoryChange(cat, nextQuery || undefined);
      return;
    }
    onCategoryChange(cat);
  };

  const handleQueryStyleSwitch = (style: 'creator' | 'academic') => {
    setQueryStyle(style);
    if (!activeCategoryInfo) return;
    const nextQuery = (style === 'creator' ? activeCategoryInfo.creator : activeCategoryInfo.academic)?.trim();
    if (nextQuery) {
      onSelectQueryStyle(nextQuery);
    }
  };

  const isVideoBookmarked = (id: string) => {
    return bookmarkedVideos.some((b) => b.id === id);
  };

  return (
    <section className="bg-surface rounded-2xl border border-hairline p-5 sm:p-7 mt-3 mb-8">
      {/* Tutorial results heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-hairline">
        <div>
          <h2 className="font-couture text-2xl sm:text-3xl font-normal text-ink leading-tight">
            Sewing tutorials
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-1">
            {activeQuery
              ? `Showing tutorial matches for “${activeQuery}”.`
              : 'Browse videos for the garment and techniques you want to sew.'}
          </p>
        </div>
      </div>

      {/* Tutorial types */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-6">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabSwitch(tab.id)}
              className={`flex flex-col text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-accent text-surface border-accent'
                  : 'bg-canvas hover:bg-surface-subtle text-ink border-hairline'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-surface' : 'text-accent'}`} />
                <span className="font-semibold text-xs sm:text-sm tracking-tight whitespace-nowrap">
                  {tab.label}
                </span>
              </div>
              <span
                className={`text-xs leading-snug line-clamp-1 ${
                  isActive ? 'text-surface/80' : 'text-ink-muted'
                }`}
              >
                {tab.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Optional analysis summary & wording toggle (synced with universal search bar) */}
      {activeCategoryInfo && (
        <div className="mt-5 p-4 bg-canvas rounded-xl border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-ink-secondary">{activeCategoryInfo.summary}</p>
          <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleQueryStyleSwitch('creator')}
              className={`px-3 py-1.5 text-xs rounded-md font-medium transition-colors whitespace-nowrap ${
                queryStyle === 'creator'
                  ? 'bg-accent text-surface'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Simple phrasing
            </button>
            <button
              type="button"
              onClick={() => handleQueryStyleSwitch('academic')}
              className={`px-3 py-1.5 text-xs rounded-md font-medium transition-colors whitespace-nowrap ${
                queryStyle === 'academic'
                  ? 'bg-ink text-surface'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Sewing terms
            </button>
          </div>
        </div>
      )}

      {/* Video Results Section */}
      <div className="mt-7">
        {/* Results Header & Sort Control */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
          <div className="flex items-center flex-wrap gap-2 text-xs text-ink-muted font-tech">
            <span className="font-semibold text-ink">Tutorials</span>
            <span aria-hidden="true">·</span>
            <span>
              {hasActiveFilters && !isSearching
                ? `${filteredResults.length} of ${searchResults.length} results`
                : `${searchResults.length} ${searchResults.length === 1 ? 'result' : 'results'}`}
            </span>
            {hasActiveFilters && !isSearching && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 ml-1 text-accent hover:text-accent-hover font-sans font-medium transition-colors"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {!isSearching && searchResults.length > 0 && (
            <div className="relative self-start sm:self-auto" ref={sortMenuRef}>
              <button
                type="button"
                id="tutorial-sort-trigger"
                aria-haspopup="listbox"
                aria-expanded={isSortMenuOpen}
                aria-controls="tutorial-sort-listbox"
                onClick={() => setIsSortMenuOpen((open) => !open)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  sortBy !== 'relevance'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-hairline bg-canvas hover:bg-surface-subtle hover:border-hairline-strong text-ink'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="text-ink-muted font-normal">Sort:</span>
                <span>{activeSortOption.label}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-ink-muted transition-transform ${
                    isSortMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isSortMenuOpen && (
                <div
                  id="tutorial-sort-listbox"
                  role="listbox"
                  aria-labelledby="tutorial-sort-trigger"
                  className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-60 rounded-xl border border-hairline bg-surface p-1.5 shadow-sm z-30"
                >
                  {SORT_OPTIONS.map((option) => {
                    const isSelected = sortBy === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSortBy(option.id);
                          setIsSortMenuOpen(false);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? 'bg-accent-soft text-accent'
                            : 'text-ink hover:bg-surface-subtle'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium leading-snug">{option.label}</p>
                          <p
                            className={`text-[11px] leading-snug mt-0.5 ${
                              isSelected ? 'text-accent/80' : 'text-ink-muted'
                            }`}
                          >
                            {option.description}
                          </p>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Duration & Channel Popularity Filters */}
        {!isSearching && searchResults.length > 0 && (
          <div
            className="mb-5 rounded-xl bg-canvas border border-hairline px-3.5 py-3 flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-5"
            aria-label="Filter tutorial results"
          >
            {/* Video Duration Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted mr-1 whitespace-nowrap">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Length</span>
              </span>
              {DURATION_FILTER_OPTIONS.map((option) => {
                const isActive = durationFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setDurationFilter(option.id)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-accent text-surface border-accent'
                        : 'bg-surface hover:bg-surface-subtle border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block h-5 w-px bg-hairline shrink-0" aria-hidden="true" />

            {/* Channel Popularity Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted mr-1 whitespace-nowrap">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Channel</span>
              </span>
              {POPULARITY_FILTER_OPTIONS.map((option) => {
                const isActive = popularityFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setPopularityFilter(option.id)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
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
        )}

        {isSearching ? (
          <div className="py-12 text-center bg-canvas rounded-xl border border-hairline">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium text-ink">
              {activeQuery ? `Finding tutorials for “${activeQuery}”...` : 'Finding tutorials...'}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              Looking for videos that show similar sewing steps
            </p>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="py-10 text-center bg-canvas rounded-xl border border-dashed border-hairline-strong px-6">
            <Youtube className="w-8 h-8 text-ink-muted mx-auto mb-2" />
            <p className="text-sm font-semibold text-ink">No results found</p>
            <p className="text-xs text-ink-muted max-w-md mx-auto mt-1">
              Try adjusting your description or attaching a garment photo in the search bar above.
            </p>
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="py-10 text-center bg-canvas rounded-xl border border-dashed border-hairline-strong px-6">
            <p className="text-sm font-semibold text-ink">No tutorials match these filters</p>
            <p className="text-xs text-ink-muted max-w-md mx-auto mt-1">
              {hasMetadata
                ? 'Try choosing a broader length or channel popularity range.'
                : 'Duration and channel subscriber counts are only available for individual YouTube video results.'}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-hairline-strong bg-surface hover:bg-surface-subtle text-xs font-medium text-ink transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredResults.map((video) => {
              const bookmarked = isVideoBookmarked(video.id);
              const categoryLabel = {
                assembly: 'Full tutorial',
                pattern: 'Pattern',
                draping: 'Shape fabric',
                construction: 'Sewing steps',
              }[video.category];
              const subCount = getChannelPopularityScore(video);
              const popularityText =
                subCount !== null
                  ? `${formatCompactCount(subCount)} subscribers`
                  : typeof video.viewCount === 'number' && Number.isFinite(video.viewCount)
                    ? `${formatCompactCount(video.viewCount)} views`
                    : null;

              return (
                <div
                  key={video.id}
                  className="group bg-surface rounded-xl border border-hairline hover:border-hairline-strong transition-colors flex flex-col justify-between"
                >
                  <div>
                    {/* Thumbnail Container */}
                    <div className="relative aspect-video bg-surface-subtle overflow-hidden rounded-t-xl">
                      {video.thumbnailUrl ? (
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-surface-subtle">
                          <Youtube className="w-9 h-9 text-ink-muted" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/40 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                      {/* Play Overlay Button */}
                      <a
                        href={video.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0 flex items-center justify-center opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Watch on YouTube"
                      >
                        <div className="w-11 h-11 rounded-full bg-ink/90 text-surface flex items-center justify-center">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </a>

                      {/* Bookmark Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onToggleBookmark(video);
                        }}
                        className={`absolute top-2 right-2 p-2 rounded-lg transition-colors ${
                          bookmarked
                            ? 'bg-accent text-surface'
                            : 'bg-surface/90 text-ink hover:bg-surface'
                        }`}
                        title={bookmarked ? 'Remove saved tutorial' : 'Save tutorial'}
                      >
                        {bookmarked ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Metadata Content */}
                    <div className="p-4">
                      <div className="flex items-center gap-1.5 text-xs text-ink-muted font-tech mb-1.5">
                        <span>{categoryLabel}</span>
                        {video.duration && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {video.duration}
                            </span>
                          </>
                        )}
                      </div>

                      <h4 className="text-sm font-semibold text-ink line-clamp-2 leading-snug group-hover:text-accent transition-colors">
                        {video.title}
                      </h4>
                      <p className="text-xs text-ink-muted mt-1 flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
                        <span>{video.channelTitle}</span>
                        {popularityText && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-tech">
                              <Users className="w-3 h-3" aria-hidden="true" />
                              {popularityText}
                            </span>
                          </>
                        )}
                      </p>

                      {video.matchLevel === 'partial' && (
                        <p className="mt-2.5 rounded-lg bg-accent-soft border border-accent-border px-2.5 py-2 text-xs text-accent leading-relaxed">
                          Similar, not exact
                          {video.matchedFeatures?.length
                            ? ` · Similar details: ${video.matchedFeatures.join(', ')}`
                            : ''}
                          {video.differentFeatures?.length
                            ? ` · May differ: ${video.differentFeatures.join('; ')}`
                            : ''}
                        </p>
                      )}

                      <p className="text-xs text-ink-secondary line-clamp-2 mt-2 leading-relaxed">
                        {video.description}
                      </p>

                      {video.keyTechniques && video.keyTechniques.length > 0 && (
                        <p className="mt-2.5 text-xs text-ink-muted line-clamp-1">
                          {video.keyTechniques.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="px-4 py-3 border-t border-hairline flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(video)}
                        className={`text-xs flex items-center gap-1.5 font-medium transition-colors whitespace-nowrap ${
                          bookmarked ? 'text-accent' : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {bookmarked ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </>
                        )}
                      </button>

                      {/* Social Share Menu */}
                      <div
                        className="relative"
                        ref={openShareVideoId === video.id ? shareMenuRef : undefined}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenShareVideoId((current) =>
                              current === video.id ? null : video.id,
                            )
                          }
                          aria-expanded={openShareVideoId === video.id}
                          aria-haspopup="menu"
                          className={`text-xs flex items-center gap-1.5 font-medium transition-colors whitespace-nowrap ${
                            shareFeedback?.videoId === video.id
                              ? 'text-accent'
                              : 'text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {shareFeedback?.videoId === video.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{shareFeedback.label}</span>
                            </>
                          ) : (
                            <>
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Share</span>
                            </>
                          )}
                        </button>

                        {openShareVideoId === video.id && (
                          <div
                            role="menu"
                            aria-label="Share tutorial options"
                            className="absolute bottom-full left-0 mb-2 w-52 rounded-xl border border-hairline bg-surface p-1.5 shadow-sm z-20"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleCopyTutorialLink(video)}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap"
                            >
                              <Link2 className="w-3.5 h-3.5 text-ink-secondary shrink-0" />
                              <span>Copy tutorial link</span>
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleShareProjectOverview(video)}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap"
                            >
                              <FileText className="w-3.5 h-3.5 text-accent shrink-0" />
                              <span>Share project overview</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-accent transition-colors whitespace-nowrap"
                    >
                      <span>Watch on YouTube</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
