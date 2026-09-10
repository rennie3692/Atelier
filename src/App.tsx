/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
import { SAMPLE_DESIGNS, SampleDesign } from './lib/sampleDesigns';
import { Header } from './components/Header';
import { UploadSection } from './components/UploadSection';
import { DeconstructionView } from './components/DeconstructionView';
import { TutorialSearchSection } from './components/TutorialSearchSection';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { ProjectsModal } from './components/ProjectsModal';
import { BeginnerGuideBanner } from './components/BeginnerGuideBanner';
import { GlossaryModal } from './components/GlossaryModal';
import { AlertCircle, CheckCircle2, Scissors, Sparkles, BookOpen, Lightbulb } from 'lucide-react';

export default function App() {
  const [projects, setProjects] = useState<AtelierProject[]>([]);
  const [activeProject, setActiveProject] = useState<AtelierProject | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Tutorial Search State
  const [activeCategory, setActiveCategory] = useState<TutorialCategory>('assembly');
  const [currentQuery, setCurrentQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<TutorialVideo[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchSource, setSearchSource] = useState<string>('couture_curated');
  const [quotaShieldNotice, setQuotaShieldNotice] = useState<string>('');

  // Modals & Drawers
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);

  // Initialize Projects on Mount
  useEffect(() => {
    let loaded = loadProjects();

    if (loaded.length === 0) {
      // First time initialization: seed with first sample design (Couture Basque Strapless Gown)
      const defaultSample = SAMPLE_DESIGNS[0];
      const initialProject: AtelierProject = {
        id: 'proj_default_seed',
        title: 'Couture Basque Strapless Gown',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        images: [
          {
            id: 'img_sample_1',
            name: 'basque_gown_croquis.svg',
            dataUrl: defaultSample.thumbnailSvg,
            mimeType: 'image/svg+xml',
            sizeKb: 14,
          },
        ],
        fabricNotes: defaultSample.fabricNotes,
        analysis: defaultSample.analysis,
        bookmarkedVideos: [
          {
            id: 'kiana_corset_dress',
            title: 'Making a Dream Ballgown with a Boned Basque Bodice (Start to Finish)',
            channelTitle: 'Kiana Bonollo',
            description: 'Complete step by step process of drafting, cutting, boning, and sewing a voluminous basque waist evening dress.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=600&auto=format&fit=crop&q=80',
            videoUrl: 'https://www.youtube.com/results?search_query=how+to+sew+strapless+corset+dress+tutorial',
            category: 'assembly',
            queryUsed: 'making a couture ballgown dress from scratch full tutorial',
            duration: '28:14',
            keyTechniques: ['Boning insertion', 'Basque point alignment', 'Full skirt gathering', 'Zipper setting'],
            savedAt: new Date().toISOString(),
            projectId: 'proj_default_seed',
            designerNotes: 'Key inspiration for the internal corselette construction.',
          },
        ],
        tags: defaultSample.analysis.styleTags,
      };

      loaded = [initialProject];
      saveProjects(loaded);
      setActiveProjectId(initialProject.id);
      setActiveProject(initialProject);
      setProjects(loaded);

      // Trigger initial on-demand search query for this sample
      triggerInitialCategorySearch(initialProject, 'assembly');
      return;
    }

    setProjects(loaded);
    const activeId = getActiveProjectId();
    const current = loaded.find((p) => p.id === activeId) || loaded[0];
    setActiveProject(current);
    setActiveProjectId(current.id);

    if (current?.analysis) {
      triggerInitialCategorySearch(current, 'assembly');
    }
  }, []);

  const triggerInitialCategorySearch = (proj: AtelierProject, cat: TutorialCategory) => {
    if (!proj.analysis?.categoriesQueries) return;
    const catQuery = proj.analysis.categoriesQueries[cat]?.creator || `${proj.analysis.garmentType} tutorial`;
    setCurrentQuery(catQuery);
    executeSearch(catQuery, cat);
  };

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
    if (!activeProject || activeProject.images.length === 0) return;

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
    setIsSearching(true);
    setCurrentQuery(query);
    setActiveCategory(category);

    try {
      const res = await fetch('/api/search-tutorials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      setSearchSource(data.source || 'couture_curated');
      setQuotaShieldNotice(data.quotaShieldNotice || '');
    } catch (err: any) {
      console.error('Search error:', err);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle Query Click from Deconstruction View
  const handleComponentSearchQuery = (
    query: string,
    category: TutorialCategory,
    componentName?: string
  ) => {
    executeSearch(query, category);

    // Scroll smoothly to tutorial search section
    const el = document.getElementById('tutorial-search-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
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
    setSearchResults([]);
    setErrorMessage(null);
  };

  const handleSelectProject = (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (target) {
      setActiveProjectId(id);
      setActiveProject(target);
      if (target.analysis) {
        triggerInitialCategorySearch(target, 'assembly');
      } else {
        setSearchResults([]);
      }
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
      setActiveProject(remaining[0] || null);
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
        project={activeProject}
        projectsCount={projects.length}
        bookmarksCount={activeProject.bookmarkedVideos?.length || 0}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
        onNewDesign={() => handleCreateNewProject()}
        onRenameProject={(newTitle) => handleRenameProject(activeProject.id, newTitle)}
        onOpenGlossary={() => setIsGlossaryOpen(true)}
      />

      {/* Main Studio Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Beginner Guide & Onboarding Roadmap */}
        <BeginnerGuideBanner onOpenGlossary={() => setIsGlossaryOpen(true)} />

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
          isAnalyzing={isAnalyzing}
          onImagesChange={handleImagesChange}
          onFabricNotesChange={handleFabricNotesChange}
          onAnalyze={handleAnalyzeGarment}
          onLoadSample={handleLoadSample}
        />

        {/* 2. Technical Fashion Deconstruction View */}
        {activeProject.analysis ? (
          <DeconstructionView
            analysis={activeProject.analysis}
            onUpdateAnalysis={(updated) => {
              const updatedProj = { ...activeProject, analysis: updated };
              updateActiveProject(updatedProj);
            }}
            onSearchQuery={handleComponentSearchQuery}
            onOpenGlossary={() => setIsGlossaryOpen(true)}
          />
        ) : (
          <div className="my-8 p-8 sm:p-10 text-center bg-gradient-to-b from-stone-50/80 to-white rounded-2xl border border-stone-200/90 shadow-sm relative overflow-hidden">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-500 via-amber-500 to-violet-600 text-white flex items-center justify-center mx-auto mb-4 shadow-md shadow-rose-900/15">
              <Scissors className="w-7 h-7 -rotate-45" />
            </div>
            <h3 className="font-couture text-2xl sm:text-3xl font-bold text-stone-900 tracking-wide">
              Ready for Haute Couture Deconstruction
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 max-w-lg mx-auto mt-2 mb-5 leading-relaxed">
              Upload your inspiration photos or croquis sketches above, or tap one of the 1-click Atelier Archetypes to deconstruct the dress into technical fashion components, closures, foundations, and tailored video searches.
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-3 text-xs font-tech text-stone-700 bg-white px-4 py-2 rounded-xl border border-stone-200 shadow-2xs">
              <span className="flex items-center gap-1.5 text-rose-700 font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Multimodal Vision AI</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5 text-stone-600">
                <Lightbulb className="w-3.5 h-3.5 text-emerald-600" />
                <span>Beginner-Friendly Sewing Tips</span>
              </span>
              <span>•</span>
              <button
                type="button"
                onClick={() => setIsGlossaryOpen(true)}
                className="text-stone-900 font-semibold underline hover:text-rose-700"
              >
                Browse Glossary
              </button>
            </div>
          </div>
        )}

        {/* 3. Categorized Tutorial Search & Video Library */}
        {activeProject.analysis && (
          <div id="tutorial-search-section">
            <TutorialSearchSection
              analysis={activeProject.analysis}
              bookmarkedVideos={activeProject.bookmarkedVideos || []}
              activeCategory={activeCategory}
              currentQuery={currentQuery}
              searchResults={searchResults}
              isSearching={isSearching}
              searchSource={searchSource}
              quotaShieldNotice={quotaShieldNotice}
              onCategoryChange={(cat) => setActiveCategory(cat)}
              onExecuteSearch={executeSearch}
              onToggleBookmark={handleToggleBookmark}
            />
          </div>
        )}
      </main>

      {/* Studio Footer */}
      <footer className="border-t border-stone-200 bg-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 font-tech">
          <div className="flex items-center gap-2">
            <span className="font-couture text-base font-bold text-stone-800">ATELIER</span>
            <span>• Dress Tutorial Search Engine for Fashion Designers & Pattern Makers</span>
          </div>
          <div className="flex items-center gap-3">
            <span>Zero-DB Storage: localStorage (atelier_projects)</span>
            <span>•</span>
            <button
              onClick={() => setIsProjectsOpen(true)}
              className="text-stone-700 hover:text-stone-900 underline"
            >
              Manage Studio Projects
            </button>
          </div>
        </div>
      </footer>

      {/* Bookmarks Drawer */}
      <BookmarksDrawer
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        bookmarks={activeProject.bookmarkedVideos || []}
        onRemoveBookmark={handleRemoveBookmark}
        onUpdateBookmarkNotes={handleUpdateBookmarkNotes}
      />

      {/* Projects Management Modal */}
      <ProjectsModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        projects={projects}
        activeProjectId={activeProject.id}
        onSelectProject={handleSelectProject}
        onCreateProject={handleCreateNewProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />

      {/* Sewing & Couture Glossary Modal */}
      <GlossaryModal
        isOpen={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
        onSearchTerm={(query, category) => {
          setIsGlossaryOpen(false);
          handleComponentSearchQuery(query, category);
        }}
      />
    </div>
  );
}
