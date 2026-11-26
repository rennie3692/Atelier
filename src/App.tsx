/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  loadProjects,
  saveProjects,
  getActiveProjectId,
  setActiveProjectId,
  updateProjectInStorage,
  toggleBookmarkInStorage,
  loadRecentSearches,
  addRecentSearch,
  clearRecentSearches,
} from './lib/storage';
import {
  ClarificationOption,
  ClarificationQuestion,
  ClarificationSelection,
  buildClarifiedQuery,
  getClarificationQuestions,
  getClarifiedCategory,
} from './lib/clarification';
import {
  AtelierProject,
  UploadedImage,
  GarmentAnalysis,
  TutorialCategory,
  TutorialVideo,
  BookmarkedVideo,
} from './types';
import { Header } from './components/Header';
import { UploadSection } from './components/UploadSection';
import { TutorialSearchSection } from './components/TutorialSearchSection';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { AlertCircle } from 'lucide-react';

export default function App() {
  const [activeProject, setActiveProject] = useState<AtelierProject | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Unified Single Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<TutorialCategory>('assembly');
  const [activeQuery, setActiveQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<TutorialVideo[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  // Inline Clarification State (feeds into the same single search without auto-searching)
  const [clarificationSelections, setClarificationSelections] = useState<
    Record<string, ClarificationSelection>
  >({});
  const [clarificationsDismissed, setClarificationsDismissed] = useState(false);

  // Modals & Drawers
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const searchRequestRef = useRef<AbortController | null>(null);
  const analyzeRequestRef = useRef<AbortController | null>(null);
  const isAnalyzingRef = useRef<boolean>(false);
  const analyzedImagesKeyRef = useRef<string>('');

  // Abort any in-flight requests on unmount
  useEffect(() => {
    return () => {
      searchRequestRef.current?.abort();
      analyzeRequestRef.current?.abort();
    };
  }, []);

  // Initialize Active Project on Mount
  useEffect(() => {
    let loaded = loadProjects();

    if (loaded.length === 0) {
      const initialProject: AtelierProject = {
        id: 'proj_' + Date.now().toString(36),
        title: 'Untitled garment',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        images: [],
        fabricNotes: '',
        analysis: null,
        bookmarkedVideos: [],
        tags: [],
        textDescription: '',
      };

      loaded = [initialProject];
      saveProjects(loaded);
      setActiveProjectId(initialProject.id);
      setActiveProject(initialProject);
      setSearchQuery('');
      return;
    }

    const activeId = getActiveProjectId();
    const current = loaded.find((p) => p.id === activeId) || loaded[0];
    // Preserve saved bookmarks while starting each fresh page load with a clean search state
    // so an old uploaded dress photo or prior analysis never hijacks a new search.
    const cleanStart: AtelierProject = {
      ...current,
      images: [],
      analysis: null,
      textDescription: '',
    };
    setActiveProject(cleanStart);
    setActiveProjectId(cleanStart.id);
    setSearchQuery('');
    analyzedImagesKeyRef.current = '';
  }, []);

  const hasAttachedImages = (activeProject?.images?.length || 0) > 0;

  const clarificationQuestions = useMemo(() => {
    if (clarificationsDismissed) return [];
    return getClarificationQuestions(searchQuery, hasAttachedImages);
  }, [clarificationsDismissed, searchQuery, hasAttachedImages]);

  // Keep selections aligned with currently visible clarification questions
  useEffect(() => {
    const validIds = new Set(clarificationQuestions.map((q) => q.id));
    setClarificationSelections((prev) => {
      const entries = Object.entries(prev).filter(([id]) => validIds.has(id));
      if (entries.length === Object.keys(prev).length) return prev;
      return Object.fromEntries(entries);
    });
  }, [clarificationQuestions]);

  const clarifiedPreview = useMemo(
    () => buildClarifiedQuery(searchQuery, clarificationSelections),
    [searchQuery, clarificationSelections],
  );

  // Synchronize Active Project Changes to Storage
  const updateActiveProject = (updated: AtelierProject) => {
    setActiveProject(updated);
    updateProjectInStorage(updated);
  };

  // Search Input Handler (never triggers search automatically)
  const handleSearchQueryChange = (nextQuery: string) => {
    setSearchQuery(nextQuery);
    setClarificationsDismissed(false);
  };

  // Everyday Words Suggestion Click (populates input for editing, never auto-searches)
  const handleSelectSuggestion = (phrase: string) => {
    setSearchQuery(phrase);
    setClarificationSelections({});
    setClarificationsDismissed(true);
  };

  // Clarification Answer Click (refines context only — never triggers a separate search)
  const handleToggleClarification = (
    question: ClarificationQuestion,
    option: ClarificationOption,
  ) => {
    setClarificationSelections((prev) => {
      const existing = prev[question.id];
      if (existing?.label === option.label) {
        const next = { ...prev };
        delete next[question.id];
        return next;
      }
      return {
        ...prev,
        [question.id]: {
          questionId: question.id,
          questionPrompt: question.prompt,
          label: option.label,
          queryPhrase: option.queryPhrase,
          category: option.category,
        },
      };
    });
    // Ensure clicking Search re-analyzes attached image with updated clarifications
    analyzedImagesKeyRef.current = '';
  };

  // Image Upload Handler
  const handleImagesChange = (newImages: UploadedImage[]) => {
    if (!activeProject) return;
    const nextKey = newImages.map((img) => img.id).join(',');
    if (nextKey !== analyzedImagesKeyRef.current) {
      analyzedImagesKeyRef.current = '';
    }
    setErrorMessage(null);
    setClarificationsDismissed(false);
    if (newImages.length === 0) {
      setClarificationSelections({});
    }
    const updated: AtelierProject = {
      ...activeProject,
      images: newImages,
      analysis: newImages.length === 0 ? null : activeProject.analysis,
    };
    updateActiveProject(updated);
  };

  // On-Demand Tutorial Search
  const executeSearch = async (query: string, category: TutorialCategory) => {
    const cleanQuery = query.trim().replace(/\s+/g, ' ');
    if (!cleanQuery) return;

    searchRequestRef.current?.abort();
    const requestController = new AbortController();
    searchRequestRef.current = requestController;
    const timeoutId = window.setTimeout(() => requestController.abort(), 20_000);

    setErrorMessage(null);
    setSearchResults([]);
    setIsSearching(true);
    setHasSearched(true);
    setActiveQuery(cleanQuery);
    setActiveCategory(category);
    setRecentSearches(addRecentSearch(cleanQuery));

    try {
      const res = await fetch('/api/search-tutorials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: requestController.signal,
        body: JSON.stringify({
          query: cleanQuery,
          category,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Tutorial search failed (${res.status}).`);
      }

      const data = await res.json();
      setSearchResults(Array.isArray(data.videos) ? data.videos : []);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (searchRequestRef.current === requestController) {
          setErrorMessage('Tutorial search timed out. Please try again.');
          setSearchResults([]);
        }
        return;
      }
      console.error('Search error:', err);
      setErrorMessage(
        err instanceof Error && err.message !== 'Load failed' && err.message !== 'Failed to fetch'
          ? err.message
          : 'Could not load sewing tutorials right now. Please try again.',
      );
      setSearchResults([]);
    } finally {
      window.clearTimeout(timeoutId);
      if (searchRequestRef.current === requestController) {
        setIsSearching(false);
        searchRequestRef.current = null;
      }
    }
  };

  // Unified Search Submission (images + description + clarification answers all feed into ONE search)
  const handleUnifiedSearch = async () => {
    if (!activeProject) return;
    if (isAnalyzingRef.current) return;

    const trimmedQuery = searchQuery.trim().replace(/\s+/g, ' ');
    const images = activeProject.images || [];
    const currentImagesKey = images.map((img) => img.id).join(',');
    const hasUnanalyzedImages = images.length > 0 && currentImagesKey !== analyzedImagesKeyRef.current;
    const clarificationValues: ClarificationSelection[] = Object.values(clarificationSelections);
    const isNewTextQuery =
      Boolean(trimmedQuery) && trimmedQuery.toLowerCase() !== activeQuery.trim().toLowerCase();
    const defaultCategory: TutorialCategory = isNewTextQuery ? 'assembly' : activeCategory;
    const targetCategory = getClarifiedCategory(clarificationSelections, defaultCategory);

    if (!trimmedQuery && images.length === 0) return;

    setErrorMessage(null);

    // 1. Garment image/video attached and needs vision analysis (or image-only search)
    if (hasUnanalyzedImages || (images.length > 0 && !trimmedQuery)) {
      if (hasUnanalyzedImages || !activeProject.analysis) {
        isAnalyzingRef.current = true;
        setIsAnalyzing(true);

        const controller = new AbortController();
        analyzeRequestRef.current = controller;
        let didTimeout = false;
        const timeoutId = window.setTimeout(() => {
          didTimeout = true;
          controller.abort();
        }, 55_000);

        try {
          const response = await fetch('/api/analyze-garment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              images: images.map((img) => ({
                dataUrl: img.dataUrl,
                mimeType: img.mimeType,
              })),
              fabricNotes: trimmedQuery,
              textDescription: trimmedQuery,
              clarifications: clarificationValues.map((c) => ({
                question: c.questionPrompt,
                answer: c.label,
              })),
            }),
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            if (response.status === 413) {
              throw new Error('The uploaded photo is too large. Try a smaller image or fewer photos.');
            }
            if (response.status === 504) {
              throw new Error(
                errorData.error || 'Garment image analysis timed out. Your photo is still attached—try again.',
              );
            }
            throw new Error(
              errorData.error || `Garment image analysis failed (HTTP ${response.status}). Please try again.`,
            );
          }

          const analysisResult: GarmentAnalysis = await response.json();
          analyzedImagesKeyRef.current = currentImagesKey;

          const categoryQuery =
            analysisResult.categoriesQueries?.[targetCategory]?.creator?.trim() ||
            analysisResult.categoriesQueries?.[targetCategory]?.academic?.trim() ||
            analysisResult.categoriesQueries?.assembly?.creator?.trim() ||
            analysisResult.categoriesQueries?.assembly?.academic?.trim() ||
            analysisResult.garmentType?.trim() ||
            '';

          const derivedQuery = trimmedQuery
            ? buildClarifiedQuery(trimmedQuery, clarificationSelections) || trimmedQuery
            : categoryQuery;

          const updatedProject: AtelierProject = {
            ...activeProject,
            analysis: analysisResult,
            title: analysisResult.garmentType || activeProject.title,
            tags: analysisResult.styleTags || activeProject.tags,
            textDescription: derivedQuery,
            fabricNotes: trimmedQuery || activeProject.fabricNotes,
          };

          updateActiveProject(updatedProject);
          setSearchQuery(derivedQuery);
          setClarificationSelections({});
          setClarificationsDismissed(true);
          setHasSearched(true);

          if (derivedQuery) {
            await executeSearch(derivedQuery, targetCategory);
          }
        } catch (err: unknown) {
          console.error('Error during garment analysis:', err);
          if (didTimeout) {
            setErrorMessage(
              'Garment image analysis timed out before completing. Your photo is still attached—click Search to try again.',
            );
          } else if (err instanceof DOMException && err.name === 'AbortError') {
            setErrorMessage(
              'Garment image analysis was cancelled. Your photo is still attached—click Search to try again.',
            );
          } else if (
            err instanceof TypeError ||
            (err instanceof Error &&
              /load failed|failed to fetch|networkerror|network request failed/i.test(err.message))
          ) {
            setErrorMessage(
              'The connection was interrupted while analyzing your garment photo. Your photo is still attached—click Search to try again.',
            );
          } else {
            setErrorMessage(
              err instanceof Error
                ? err.message
                : 'Garment image analysis could not be completed. Please try again.',
            );
          }
        } finally {
          window.clearTimeout(timeoutId);
          analyzeRequestRef.current = null;
          isAnalyzingRef.current = false;
          setIsAnalyzing(false);
        }
        return;
      }

      // Already analyzed attached image with empty text input: search using existing analysis query
      const existingAnalysisQuery =
        activeProject.analysis.categoriesQueries?.[targetCategory]?.creator?.trim() ||
        activeProject.analysis.categoriesQueries?.[targetCategory]?.academic?.trim() ||
        activeProject.analysis.garmentType?.trim() ||
        '';
      if (existingAnalysisQuery) {
        setSearchQuery(existingAnalysisQuery);
        setClarificationsDismissed(true);
        await executeSearch(existingAnalysisQuery, targetCategory);
      }
      return;
    }

    // 2. Direct text search (combining description + any clarification answers into one query)
    // Always clear any prior photo analysis so old garment results can never hijack this search.
    const finalQuery = buildClarifiedQuery(trimmedQuery, clarificationSelections) || trimmedQuery;
    setSearchQuery(finalQuery);
    setClarificationSelections({});
    setClarificationsDismissed(true);

    if (activeProject.analysis !== null || activeProject.textDescription !== finalQuery) {
      updateActiveProject({
        ...activeProject,
        textDescription: finalQuery,
        analysis: null,
      });
    }

    await executeSearch(finalQuery, targetCategory);
  };

  const isQueryFromAnalysis = (query: string, analysis: GarmentAnalysis | null): boolean => {
    if (!analysis) return false;
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;
    const knownQueries = [
      analysis.garmentType,
      ...Object.values(analysis.categoriesQueries || {}).flatMap((cat) => [
        cat?.creator,
        cat?.academic,
      ]),
    ]
      .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
      .map((q) => q.trim().toLowerCase());
    return knownQueries.includes(normalized);
  };

  const handleCategoryChange = (category: TutorialCategory, analysisTabQuery?: string) => {
    setActiveCategory(category);
    const typedQuery = searchQuery.trim();
    const shouldUseAnalysisQuery =
      Boolean(analysisTabQuery?.trim()) &&
      isQueryFromAnalysis(typedQuery, activeProject?.analysis ?? null);

    const queryToUse = shouldUseAnalysisQuery
      ? analysisTabQuery!.trim()
      : typedQuery || activeQuery.trim();
    if (!queryToUse) return;
    if (shouldUseAnalysisQuery) {
      setSearchQuery(queryToUse);
    }
    executeSearch(queryToUse, category);
  };

  const handleSelectQueryStyle = (nextQuery: string) => {
    const clean = nextQuery.trim();
    if (!clean) return;
    setSearchQuery(clean);
    executeSearch(clean, activeCategory);
  };

  const handleSelectRecentSearch = (query: string) => {
    if (isAnalyzingRef.current) return;
    const clean = query.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    setErrorMessage(null);
    setSearchQuery(clean);
    setClarificationSelections({});
    setClarificationsDismissed(true);
    if (activeProject && (activeProject.analysis !== null || activeProject.textDescription !== clean)) {
      updateActiveProject({
        ...activeProject,
        textDescription: clean,
        analysis: null,
      });
    }
    executeSearch(clean, 'assembly');
  };

  const handleClearRecentSearches = () => {
    clearRecentSearches();
    setRecentSearches([]);
  };

  // Bookmark Management
  const handleToggleBookmark = (video: TutorialVideo) => {
    if (!activeProject) return;

    const bookmarkedItem: BookmarkedVideo = {
      ...video,
      savedAt: new Date().toISOString(),
      projectId: activeProject.id,
      designerNotes: '',
    };

    const { project } = toggleBookmarkInStorage(activeProject.id, bookmarkedItem);
    if (project) {
      setActiveProject({ ...project });
    }
  };

  const handleUpdateBookmarkNotes = (videoId: string, notes: string) => {
    if (!activeProject) return;

    const updatedBookmarks = activeProject.bookmarkedVideos.map((b) =>
      b.id === videoId ? { ...b, designerNotes: notes } : b
    );

    updateActiveProject({ ...activeProject, bookmarkedVideos: updatedBookmarks });
  };

  const handleRemoveBookmark = (videoId: string) => {
    if (!activeProject) return;

    const updatedBookmarks = activeProject.bookmarkedVideos.filter((b) => b.id !== videoId);
    updateActiveProject({ ...activeProject, bookmarkedVideos: updatedBookmarks });
  };

  const handleOpenSearch = () => {
    document.getElementById('garment-search')?.scrollIntoView({ behavior: 'smooth' });
    const input = document.getElementById('universal-search-input') as HTMLInputElement | null;
    input?.focus();
  };

  if (!activeProject) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-9 h-9 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-base font-couture text-ink">Loading Atelier...</p>
        </div>
      </div>
    );
  }

  const showResultsSection = hasSearched || isSearching || searchResults.length > 0;

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col selection:bg-accent-soft selection:text-accent">
      {/* Top Application Bar */}
      <Header
        bookmarksCount={activeProject.bookmarkedVideos?.length || 0}
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
        onOpenSearch={handleOpenSearch}
      />

      {/* Main Studio Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Error Alert Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-4 bg-surface border border-red-300 rounded-xl flex items-start gap-3 text-red-900 text-xs sm:text-sm max-w-3xl mx-auto"
          >
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Unable to complete search</p>
              <p className="mt-0.5 text-red-800">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-red-700 hover:text-red-950 font-semibold text-sm px-1"
              aria-label="Dismiss notice"
            >
              ✕
            </button>
          </div>
        )}

        {/* Single Universal Search & Garment Upload Section */}
        <UploadSection
          images={activeProject.images || []}
          searchQuery={searchQuery}
          recentSearches={recentSearches}
          clarificationQuestions={clarificationQuestions}
          clarificationSelections={clarificationSelections}
          clarifiedPreview={clarifiedPreview}
          hasResultsVisible={showResultsSection}
          isLoading={isAnalyzing || isSearching}
          loadingLabel={isAnalyzing ? 'Analyzing garment...' : 'Searching...'}
          onImagesChange={handleImagesChange}
          onSearchQueryChange={handleSearchQueryChange}
          onSelectSuggestion={handleSelectSuggestion}
          onToggleClarification={handleToggleClarification}
          onDismissClarifications={() => {
            setClarificationSelections({});
            setClarificationsDismissed(true);
          }}
          onSearchSubmit={handleUnifiedSearch}
          onSelectRecentSearch={handleSelectRecentSearch}
          onClearRecentSearches={handleClearRecentSearches}
        />

        {/* Tutorial Results directly below the search bar */}
        {showResultsSection && (
          <div id="tutorial-search-section">
            <TutorialSearchSection
              analysis={activeProject.analysis}
              projectTitle={activeProject.title}
              bookmarkedVideos={activeProject.bookmarkedVideos || []}
              activeCategory={activeCategory}
              activeQuery={activeQuery}
              searchResults={searchResults}
              isSearching={isSearching}
              onCategoryChange={handleCategoryChange}
              onSelectQueryStyle={handleSelectQueryStyle}
              onToggleBookmark={handleToggleBookmark}
            />
          </div>
        )}
      </main>

      {/* Bookmarks Drawer */}
      <BookmarksDrawer
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        bookmarks={activeProject.bookmarkedVideos || []}
        onRemoveBookmark={handleRemoveBookmark}
        onUpdateBookmarkNotes={handleUpdateBookmarkNotes}
      />
    </div>
  );
}
