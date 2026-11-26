import React, { useState, useEffect } from 'react';
import {
  Search,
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
  RefreshCw,
} from 'lucide-react';
import {
  GarmentAnalysis,
  TutorialCategory,
  TutorialVideo,
  BookmarkedVideo,
} from '../types';

interface TutorialSearchSectionProps {
  analysis: GarmentAnalysis;
  bookmarkedVideos: BookmarkedVideo[];
  activeCategory: TutorialCategory;
  currentQuery: string;
  searchResults: TutorialVideo[];
  isSearching: boolean;
  onCategoryChange: (category: TutorialCategory) => void;
  onExecuteSearch: (query: string, category: TutorialCategory) => void;
  onToggleBookmark: (video: TutorialVideo) => void;
  onOpenVideoModal?: (video: TutorialVideo) => void;
}

const CATEGORY_TABS: {
  id: TutorialCategory;
  label: string;
  subtitle: string;
  icon: any;
  activeClass: string;
  inactiveClass: string;
  iconColor: string;
}[] = [
  {
    id: 'assembly',
    label: 'Full dress tutorial',
    subtitle: 'Follow each step',
    icon: Scissors,
    activeClass: 'bg-gradient-to-r from-rose-700 to-rose-900 text-white shadow-md shadow-rose-900/20 border-rose-800',
    inactiveClass: 'bg-rose-50/50 hover:bg-rose-100/70 text-stone-800 border-rose-200/80',
    iconColor: 'text-rose-500',
  },
  {
    id: 'pattern',
    label: 'Make a pattern',
    subtitle: 'Draw the pattern pieces',
    icon: Compass,
    activeClass: 'bg-gradient-to-r from-amber-600 to-amber-850 text-white shadow-md shadow-amber-900/20 border-amber-700',
    inactiveClass: 'bg-amber-50/50 hover:bg-amber-100/70 text-stone-800 border-amber-200/80',
    iconColor: 'text-amber-500',
  },
  {
    id: 'draping',
    label: 'Shape the fabric',
    subtitle: 'Pin fabric on a dress form',
    icon: Layers,
    activeClass: 'bg-gradient-to-r from-violet-700 to-violet-900 text-white shadow-md shadow-violet-900/20 border-violet-800',
    inactiveClass: 'bg-violet-50/50 hover:bg-violet-100/70 text-stone-800 border-violet-200/80',
    iconColor: 'text-violet-500',
  },
  {
    id: 'construction',
    label: 'Sewing steps',
    subtitle: 'Zippers, seams, and hems',
    icon: Sparkles,
    activeClass: 'bg-gradient-to-r from-emerald-700 to-emerald-900 text-white shadow-md shadow-emerald-900/20 border-emerald-800',
    inactiveClass: 'bg-emerald-50/50 hover:bg-emerald-100/70 text-stone-800 border-emerald-200/80',
    iconColor: 'text-emerald-500',
  },
];

export const TutorialSearchSection: React.FC<TutorialSearchSectionProps> = ({
  analysis,
  bookmarkedVideos,
  activeCategory,
  currentQuery,
  searchResults,
  isSearching,
  onCategoryChange,
  onExecuteSearch,
  onToggleBookmark,
  onOpenVideoModal,
}) => {
  const [queryInput, setQueryInput] = useState(currentQuery);
  const [queryStyle, setQueryStyle] = useState<'creator' | 'academic'>('creator');

  // Sync query input when category changes or query prop changes
  useEffect(() => {
    setQueryInput(currentQuery);
  }, [currentQuery]);

  const activeCategoryInfo = analysis.categoriesQueries?.[activeCategory];

  const handleTabSwitch = (cat: TutorialCategory) => {
    onCategoryChange(cat);
    const catData = analysis.categoriesQueries?.[cat];
    if (catData) {
      const newQuery = queryStyle === 'creator' ? catData.creator : catData.academic;
      setQueryInput(newQuery);
      // Execute on-demand search for this category
      onExecuteSearch(newQuery, cat);
    }
  };

  const handleQueryStyleSwitch = (style: 'creator' | 'academic') => {
    setQueryStyle(style);
    if (activeCategoryInfo) {
      const q = style === 'creator' ? activeCategoryInfo.creator : activeCategoryInfo.academic;
      setQueryInput(q);
      onExecuteSearch(q, activeCategory);
    }
  };

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryInput.trim()) {
      onExecuteSearch(queryInput.trim(), activeCategory);
    }
  };

  const isVideoBookmarked = (id: string) => {
    return bookmarkedVideos.some((b) => b.id === id);
  };

  return (
    <section className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-5 sm:p-7 my-8 relative overflow-hidden">
      {/* Decorative colored top line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-amber-500 via-violet-500 to-emerald-500" />

      {/* Tutorial search heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-xs">
              <Youtube className="w-4 h-4 fill-current" />
            </div>
            <h3 className="font-couture text-2xl sm:text-3xl font-bold text-stone-900 tracking-wide">
              More sewing tutorials
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Find videos for the parts and techniques you want to sew.
          </p>
        </div>

      </div>

      {/* Tutorial types */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-5">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabSwitch(tab.id)}
              className={`flex flex-col text-left p-3 rounded-xl border transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                isActive
                  ? `${tab.activeClass} shadow-md`
                  : `${tab.inactiveClass} shadow-2xs`
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : tab.iconColor}`} />
                  <span className="font-bold text-xs sm:text-sm tracking-tight">{tab.label}</span>
                </div>
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                )}
              </div>
              <span className={`text-[11px] leading-snug line-clamp-1 ${isActive ? 'text-white/80' : 'text-stone-500'}`}>
                {tab.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search wording and query */}
      {activeCategoryInfo && (
        <div className="mt-4 p-3.5 bg-stone-50 rounded-lg border border-stone-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <p className="text-xs text-stone-600 italic">
              {activeCategoryInfo.summary}
            </p>
            {/* Choose simple or technical search wording */}
            <div className="inline-flex rounded-md border border-stone-300 bg-white p-0.5 shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => handleQueryStyleSwitch('creator')}
                className={`px-2.5 py-1 text-xs rounded font-medium transition ${
                  queryStyle === 'creator'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Everyday words
              </button>
              <button
                type="button"
                onClick={() => handleQueryStyleSwitch('academic')}
                className={`px-2.5 py-1 text-xs rounded font-medium transition ${
                  queryStyle === 'academic'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Sewing terms
              </button>
            </div>
          </div>

          {/* Search Query Form */}
          <form onSubmit={handleManualSearch} className="flex gap-2 mt-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Change the search words"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-800"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-medium rounded-lg transition active:scale-95 flex items-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              {isSearching ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </>
              )}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Search refinements">
            {[
              'Similar neckline',
              'Only the skirt',
              'Gathered top',
              'Easier for beginners',
              'More similar videos',
            ].map((refinement) => (
              <button
                key={refinement}
                type="button"
                onClick={() => {
                  const refined = `${currentQuery} ${refinement.toLowerCase()} sewing tutorial`;
                  setQueryInput(refined);
                  onExecuteSearch(refined, activeCategory);
                }}
                className="px-2.5 py-1.5 rounded-full border border-stone-300 bg-white text-xs text-stone-700 hover:border-stone-500"
              >
                {refinement}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Video Results Section */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-700 font-tech">
              Tutorials:
            </span>
            <span className="text-xs text-stone-500 font-tech">
              ({searchResults.length})
            </span>
          </div>
        </div>

        {isSearching ? (
          <div className="py-12 text-center bg-stone-50 rounded-xl border border-stone-200">
            <div className="w-8 h-8 border-2 border-stone-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium text-stone-800">
              Finding tutorials for "{queryInput}"...
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Looking for videos that show similar sewing steps
            </p>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="py-12 text-center bg-stone-50 rounded-xl border border-dashed border-stone-300 p-6">
            <Youtube className="w-10 h-10 text-stone-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-stone-800">
              Find videos about {CATEGORY_TABS.find((t) => t.id === activeCategory)?.label.toLowerCase()}
            </p>
            <p className="text-xs text-stone-500 max-w-md mx-auto mt-1 mb-4">
              Search now, or choose another type of sewing video above.
            </p>
            <button
              type="button"
              onClick={() => onExecuteSearch(queryInput || 'dress sewing tutorial', activeCategory)}
              className="px-4 py-2 bg-stone-900 text-white rounded-md text-xs font-medium hover:bg-stone-800 transition"
            >
              Search now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {searchResults.map((video) => {
              const bookmarked = isVideoBookmarked(video.id);

              return (
                <div
                  key={video.id}
                  className="group bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md hover:border-stone-300 transition flex flex-col justify-between"
                >
                  <div>
                    {/* Thumbnail Container */}
                    <div className="relative aspect-video bg-stone-100 overflow-hidden">
                      {video.thumbnailUrl ? (
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-103 transition duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-stone-100">
                          <Youtube className="w-10 h-10 text-red-600" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-stone-950/20 group-hover:bg-stone-950/10 transition" />

                      {/* Play Overlay Button */}
                      <a
                        href={video.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0 flex items-center justify-center opacity-90 sm:opacity-0 group-hover:opacity-100 transition"
                        title="Watch on YouTube (Opens in new tab / app)"
                      >
                        <div className="w-11 h-11 rounded-full bg-red-600/95 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </a>

                      {/* Duration Badge */}
                      {video.duration && (
                        <div className="absolute bottom-1.5 right-1.5 bg-stone-950/80 text-white text-[10px] font-tech px-1.5 py-0.5 rounded backdrop-blur-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{video.duration}</span>
                        </div>
                      )}

                      {/* Category Badge */}
                      <div className="absolute top-1.5 left-1.5 bg-stone-900/80 text-white text-[10px] font-tech px-2 py-0.5 rounded backdrop-blur-xs uppercase font-medium">
                        {{
                          assembly: 'Full dress',
                          pattern: 'Pattern',
                          draping: 'Shape fabric',
                          construction: 'Sewing steps',
                        }[video.category]}
                      </div>

                      {/* Bookmark Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onToggleBookmark(video);
                        }}
                        className={`absolute top-1.5 right-1.5 p-1.5 rounded-md backdrop-blur-xs transition shadow-sm ${
                          bookmarked
                            ? 'bg-amber-600 text-white'
                            : 'bg-stone-900/70 text-stone-200 hover:text-white hover:bg-stone-900'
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
                    <div className="p-3.5">
                      <h4 className="text-sm font-bold text-stone-900 line-clamp-2 leading-snug group-hover:text-amber-800 transition">
                        {video.title}
                      </h4>
                      <p className="text-xs text-stone-500 font-medium mt-1">
                        {video.channelTitle}
                      </p>
                      {video.matchLevel === 'partial' && (
                        <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] text-amber-900">
                          Similar, not exact{video.matchedFeatures?.length ? ` · Similar details: ${video.matchedFeatures.join(', ')}` : ''}
                          {video.differentFeatures?.length ? ` · May differ: ${video.differentFeatures.join('; ')}` : ''}
                        </p>
                      )}
                      <p className="text-xs text-stone-600 line-clamp-2 mt-1.5 leading-relaxed">
                        {video.description}
                      </p>

                      {/* Key Techniques Tags */}
                      {video.keyTechniques && video.keyTechniques.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2.5">
                          {video.keyTechniques.slice(0, 3).map((tech) => (
                            <span
                              key={tech}
                              className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-tech"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="p-3 pt-0 border-t border-stone-100 flex items-center justify-between gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(video)}
                      className={`text-xs flex items-center gap-1 font-medium transition ${
                        bookmarked ? 'text-amber-700' : 'text-stone-500 hover:text-stone-800'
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
                          <span>Bookmark</span>
                        </>
                      )}
                    </button>

                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-stone-900 hover:text-red-700 px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 transition"
                    >
                      <span>Watch on YouTube</span>
                      <ExternalLink className="w-3 h-3" />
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
