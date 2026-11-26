/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  loadProjects,
  saveProjects,
  getActiveProjectId,
  setActiveProjectId,
  createNewProject,
  updateProjectInStorage,
  deleteProjectFromStorage,
  toggleBookmarkInStorage,
  exportProjectsJson,
  importProjectsJson,
} from './lib/storage';
import {
  AtelierProject,
  UploadedImage,
  GarmentAnalysis,
  TutorialCategory,
  TutorialVideo,
  BookmarkedVideo,
} from './types';
import { SampleDesign } from './lib/sampleDesigns';
import { Header } from './components/Header';
import { UploadSection } from './components/UploadSection';
import { TutorialSearchSection } from './components/TutorialSearchSection';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { AlertCircle } from 'lucide-react';

export default function App() {
  const [projects, setProjects] = useState<AtelierProject[]>([]);
  const [activeProject, setActiveProject] = useState<AtelierProject | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [textDescription, setTextDescription] = useState('');

  // Tutorial Search State
  const [activeCategory, setActiveCategory] = useState<TutorialCategory>('assembly');
  const [currentQuery, setCurrentQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<TutorialVideo[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Modals & Drawers
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const searchRequestRef = useRef<AbortController | null>(null);

  // Initialize Projects on Mount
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
      setProjects(loaded);
      setTextDescription('');
      return;
    }

    setProjects(loaded);
    const activeId = getActiveProjectId();
    const current = loaded.find((p) => p.id === activeId) || loaded[0];
    setActiveProject(current);
    setActiveProjectId(current.id);
    setTextDescription(current.textDescription || '');
  }, []);

  // Synchronize Active Project Changes to Storage
  const updateActiveProject = (updated: AtelierProject) => {
    setActiveProject(updated);
    updateProjectInStorage(updated);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  // Image Upload Handlers
  const handleImagesChange = (newImages: UploadedImage[]) => {
    if (!activeProject) return;
    const updated = { ...activeProject, images: newImages };
    updateActiveProject(updated);
  };

  const handleFabricNotesChange = (notes: string) => {
    if (!activeProject) return;
    const updated = { ...activeProject, fabricNotes: notes };
    updateActiveProject(updated);
  };

  // Multimodal Gemini AI Deconstruction
  const handleAnalyzeGarment = async () => {
    if (!activeProject) return;
    if (activeProject.images.length === 0 && !textDescription.trim()) return;

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/analyze-garment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: activeProject.images.map((img) => ({
            dataUrl: img.dataUrl,
            mimeType: img.mimeType,
          })),
          fabricNotes: activeProject.fabricNotes,
          textDescription: textDescription.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with ${response.status}`);
      }

      const analysisResult: GarmentAnalysis = await response.json();

      // Update project with analysis
      const updatedProject: AtelierProject = {
        ...activeProject,
        analysis: analysisResult,
        title: analysisResult.garmentType || activeProject.title,
        tags: analysisResult.styleTags || activeProject.tags,
        textDescription: textDescription.trim(),
      };

      updateActiveProject(updatedProject);

      // Run on-demand search for default category ('assembly')
      const initialCatQuery =
        analysisResult.categoriesQueries?.assembly?.creator ||
        `${analysisResult.garmentType} dress tutorial`;
      setActiveCategory('assembly');
      setCurrentQuery(initialCatQuery);
      executeSearch(initialCatQuery, 'assembly');
    } catch (err: any) {
      console.error('Error during garment analysis:', err);
      setErrorMessage(err.message || 'Failed to deconstruct garment. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Load Curated Sample Design
  const handleLoadSample = (sample: SampleDesign) => {
    if (!activeProject) return;

    const updated: AtelierProject = {
      ...activeProject,
      title: sample.name,
      images: [
        {
          id: 'img_' + sample.id,
          name: `${sample.id}.svg`,
          dataUrl: sample.thumbnailSvg,
          mimeType: 'image/svg+xml',
          sizeKb: 15,
        },
      ],
      fabricNotes: sample.fabricNotes,
      analysis: sample.analysis,
      tags: sample.analysis.styleTags,
    };

    updateActiveProject(updated);
    setErrorMessage(null);

    // Run on-demand tutorial search
    const query = sample.analysis.categoriesQueries.assembly.creator;
    setActiveCategory('assembly');
    setCurrentQuery(query);
    executeSearch(query, 'assembly');
  };

  // On-Demand Tutorial Search
  const executeSearch = async (query: string, category: TutorialCategory) => {
    searchRequestRef.current?.abort();
    const requestController = new AbortController();
    searchRequestRef.current = requestController;

    setIsSearching(true);
    setCurrentQuery(query);
    setActiveCategory(category);

    try {
      const res = await fetch('/api/search-tutorials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: requestController.signal,
        body: JSON.stringify({
          query,
          category,
          componentName: query,
        }),
      });

      if (!res.ok) {
        throw new Error('Search request failed');
      }

      const data = await res.json();
      setSearchResults(data.videos || []);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      console.error('Search error:', err);
      setSearchResults([]);
    } finally {
      if (searchRequestRef.current === requestController) {
        setIsSearching(false);
        searchRequestRef.current = null;
      }
    }
  };

  // Handle Query Click from Deconstruction View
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
      setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)));
    }
  };

  const handleUpdateBookmarkNotes = (videoId: string, notes: string) => {
    if (!activeProject) return;

    const updatedBookmarks = activeProject.bookmarkedVideos.map((b) => {
      if (b.id === videoId) {
        return { ...b, designerNotes: notes };
      }
      return b;
    });

    const updated = { ...activeProject, bookmarkedVideos: updatedBookmarks };
    updateActiveProject(updated);
  };

  const handleRemoveBookmark = (videoId: string) => {
    if (!activeProject) return;

    const updatedBookmarks = activeProject.bookmarkedVideos.filter((b) => b.id !== videoId);
    const updated = { ...activeProject, bookmarkedVideos: updatedBookmarks };
    updateActiveProject(updated);
  };

  // Project Management Actions
  const handleCreateNewProject = (title?: string) => {
    const newProj = createNewProject(title);
    setProjects(loadProjects());
    setActiveProject(newProj);
    setTextDescription('');
    setSearchResults([]);
    setErrorMessage(null);
  };

  const handleSelectProject = (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (target) {
      setActiveProjectId(id);
      setActiveProject(target);
      setTextDescription(target.textDescription || '');
      setSearchResults([]);
    }
  };

  const handleRenameProject = (id: string, newTitle: string) => {
    const target = projects.find((p) => p.id === id);
    if (target) {
      const updated = { ...target, title: newTitle };
      updateProjectInStorage(updated);
      setProjects(loadProjects());
      if (activeProject?.id === id) {
        setActiveProject(updated);
      }
    }
  };

  const handleDeleteProject = (id: string) => {
    const remaining = deleteProjectFromStorage(id);
    setProjects(remaining);
    if (activeProject?.id === id) {
      const nextProject = remaining[0] || null;
      setActiveProject(nextProject);
      setTextDescription(nextProject?.textDescription || '');
      setSearchResults([]);
      setErrorMessage(null);
      if (nextProject) {
        setActiveProjectId(nextProject.id);
      }
    }
  };

  const handleExportJson = () => {
    const jsonStr = exportProjectsJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atelier_projects_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (jsonStr: string) => {
    const imported = importProjectsJson(jsonStr);
    setProjects(imported);
    if (imported.length > 0) {
      setActiveProject(imported[0]);
    }
  };

  if (!activeProject) {
    return (
      <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-stone-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-couture text-stone-700">Loading Atelier Studio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-stone-900 flex flex-col selection:bg-stone-200">
      {/* Top Application Bar */}
      <Header
        bookmarksCount={activeProject.bookmarkedVideos?.length || 0}
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
        onOpenSearch={() => document.getElementById('garment-search')?.scrollIntoView({ behavior: 'smooth' })}
      />

      {/* Main Studio Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Error Alert Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-900 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Analysis Notice</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-600 hover:text-red-900 font-bold text-sm"
            >
              ✕
            </button>
          </div>
        )}

        {/* 1. Upload & Inspiration Section */}
        <UploadSection
          images={activeProject.images || []}
          fabricNotes={activeProject.fabricNotes || ''}
          textDescription={textDescription}
          isAnalyzing={isAnalyzing}
          onImagesChange={handleImagesChange}
          onFabricNotesChange={handleFabricNotesChange}
          onTextDescriptionChange={setTextDescription}
          onAnalyze={handleAnalyzeGarment}
          onLoadSample={handleLoadSample}
        />

        {/* Tutorial Search & Video Library */}
        {activeProject.analysis && (
          <div id="tutorial-search-section">
            <TutorialSearchSection
              analysis={activeProject.analysis}
              bookmarkedVideos={activeProject.bookmarkedVideos || []}
              activeCategory={activeCategory}
              currentQuery={currentQuery}
              searchResults={searchResults}
              isSearching={isSearching}
              onCategoryChange={(cat) => setActiveCategory(cat)}
              onExecuteSearch={executeSearch}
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
