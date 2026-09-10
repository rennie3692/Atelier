import React, { useState } from 'react';
import {
  ShieldAlert,
  Layers,
  Sparkles,
  Tag,
  Plus,
  X,
  Search,
  CheckCircle2,
  Sliders,
  HelpCircle,
  Scissors,
  Check,
  Edit3,
  Lightbulb,
  BookOpen,
  Eye,
} from 'lucide-react';
import { GarmentAnalysis, GarmentComponent, TutorialCategory } from '../types';

interface DeconstructionViewProps {
  analysis: GarmentAnalysis;
  onUpdateAnalysis: (updated: GarmentAnalysis) => void;
  onSearchQuery: (query: string, category: TutorialCategory, componentName?: string) => void;
  onOpenGlossary?: () => void;
}

export const DeconstructionView: React.FC<DeconstructionViewProps> = ({
  analysis,
  onUpdateAnalysis,
  onSearchQuery,
  onOpenGlossary,
}) => {
  const [newTagInput, setNewTagInput] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [activeQueryMode, setActiveQueryMode] = useState<'both' | 'academic' | 'creator'>('both');
  const [editingComponentId, setEditingComponentId] = useState<string | null>(null);
  const [beginnerMode, setBeginnerMode] = useState(true);

  // Tag Management
  const handleAddTag = () => {
    if (newTagInput.trim() && !analysis.styleTags.includes(newTagInput.trim())) {
      onUpdateAnalysis({
        ...analysis,
        styleTags: [...analysis.styleTags, newTagInput.trim()],
      });
      setNewTagInput('');
    }
    setIsAddingTag(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onUpdateAnalysis({
      ...analysis,
      styleTags: analysis.styleTags.filter((t) => t !== tagToRemove),
    });
  };

  // Component Query Editing
  const handleUpdateComponentQuery = (
    compId: string,
    field: 'academicQuery' | 'creatorQuery',
    value: string
  ) => {
    const updatedComps = analysis.components.map((c) => {
      if (c.id === compId) {
        return { ...c, [field]: value };
      }
      return c;
    });
    onUpdateAnalysis({
      ...analysis,
      components: updatedComps,
    });
  };

  // Helper for component category jewel palettes
  const getCategoryStyles = (category: string) => {
    switch (category) {
      case 'bodice_neckline':
        return {
          border: 'border-rose-200/90 hover:border-rose-400',
          bg: 'bg-gradient-to-b from-rose-50/30 to-white',
          badge: 'bg-rose-100 text-rose-800 border-rose-200',
          beginnerTip: 'Sew a muslin toile of the bodice first to check the bust apex and side seam alignment.',
        };
      case 'sleeves':
        return {
          border: 'border-purple-200/90 hover:border-purple-400',
          bg: 'bg-gradient-to-b from-purple-50/30 to-white',
          badge: 'bg-purple-100 text-purple-800 border-purple-200',
          beginnerTip: 'Run two rows of ease stitching along sleeve cap to ease into the armhole without puckers.',
        };
      case 'waist_fit':
        return {
          border: 'border-amber-200/90 hover:border-amber-400',
          bg: 'bg-gradient-to-b from-amber-50/30 to-white',
          badge: 'bg-amber-100 text-amber-800 border-amber-200',
          beginnerTip: 'An internal waist stay (Petersham ribbon) takes all weight off your zipper.',
        };
      case 'skirt_silhouette':
        return {
          border: 'border-emerald-200/90 hover:border-emerald-400',
          bg: 'bg-gradient-to-b from-emerald-50/30 to-white',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          beginnerTip: 'For circle or gathered skirts, let the dress hang 24h before hemming so fabric drops evenly.',
        };
      case 'closures':
        return {
          border: 'border-sky-200/90 hover:border-sky-400',
          bg: 'bg-gradient-to-b from-sky-50/30 to-white',
          badge: 'bg-sky-100 text-sky-800 border-sky-200',
          beginnerTip: 'Interface the zipper seam with 1-inch stay tape to stop stretching and wavy ripples.',
        };
      case 'hem_finishes':
        return {
          border: 'border-fuchsia-200/90 hover:border-fuchsia-400',
          bg: 'bg-gradient-to-b from-fuchsia-50/30 to-white',
          badge: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
          beginnerTip: 'Use a narrow rolled hem or horsehair braid depending on whether you want fluid drape or bounce.',
        };
      default:
        return {
          border: 'border-stone-200 hover:border-stone-400',
          bg: 'bg-white',
          badge: 'bg-stone-100 text-stone-800 border-stone-200',
          beginnerTip: 'Press every seam with steam on a tailor’s ham for professional couture lines.',
        };
    }
  };

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'Beginner':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
      case 'Intermediate':
        return 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
      case 'Advanced':
        return 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
      case 'Couture':
      case 'Couture Master':
        return 'bg-purple-100 text-purple-800 border-purple-300 font-bold';
      default:
        return 'bg-stone-100 text-stone-700 border-stone-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview & Metadata Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-5 sm:p-7 relative overflow-hidden">
        {/* Subtle decorative top accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-amber-500 to-violet-600" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-stone-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 text-[11px] font-tech font-bold uppercase rounded-md bg-stone-900 text-white shadow-2xs">
                {analysis.imageTypeDetected.replace('_', ' ')}
              </span>
              <span className={`px-2.5 py-0.5 text-[11px] font-tech uppercase rounded-md border shadow-2xs ${getDifficultyBadge(analysis.estimatedDifficulty)}`}>
                Difficulty: {analysis.estimatedDifficulty}
              </span>
              {beginnerMode && (
                <span className="px-2.5 py-0.5 text-[10px] font-tech uppercase rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold flex items-center gap-1">
                  <Lightbulb className="w-3 h-3 text-emerald-600" />
                  Beginner Tips Active
                </span>
              )}
            </div>
            <h3 className="font-couture text-2xl sm:text-3xl font-bold text-stone-900 mt-1.5 tracking-wide">
              {analysis.garmentType}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              <span className="font-semibold text-stone-800">Silhouette Architecture:</span> {analysis.silhouette}
            </p>
          </div>

          {/* Controls: Beginner Mode & Query Style */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {/* Beginner Mode Toggle */}
            <button
              type="button"
              onClick={() => setBeginnerMode(!beginnerMode)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition shadow-2xs ${
                beginnerMode
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Lightbulb className={`w-3.5 h-3.5 ${beginnerMode ? 'text-emerald-600 fill-emerald-500' : 'text-stone-400'}`} />
              <span>Beginner Tips: {beginnerMode ? 'ON' : 'OFF'}</span>
            </button>

            {/* Query Filter */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-tech text-stone-400">QUERIES:</span>
              <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveQueryMode('both')}
                  className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
                    activeQueryMode === 'both' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                  }`}
                >
                  Both
                </button>
                <button
                  type="button"
                  onClick={() => setActiveQueryMode('academic')}
                  className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
                    activeQueryMode === 'academic' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                  }`}
                >
                  Academic
                </button>
                <button
                  type="button"
                  onClick={() => setActiveQueryMode('creator')}
                  className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
                    activeQueryMode === 'creator' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                  }`}
                >
                  Creator
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Fashion Sketch Safeguard Alert */}
        {analysis.isSketch && analysis.sketchSafeguardNotes && (
          <div className="mt-4 p-4 bg-amber-50/80 border border-amber-200/90 rounded-xl flex items-start gap-3 shadow-2xs">
            <ShieldAlert className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 font-tech">
                  Fashion Sketch Safeguard Detected
                </h4>
                <span className="text-[10px] bg-amber-200/80 text-amber-900 px-2 py-0.2 rounded-md font-medium">
                  Stylization vs Physical Seams
                </span>
              </div>
              <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                {analysis.sketchSafeguardNotes}
              </p>
              {analysis.closureRecommendations && (
                <div className="mt-2 text-xs bg-white/80 p-2.5 rounded-lg border border-amber-200/70 text-amber-950">
                  <span className="font-semibold text-amber-900">Recommended Closure for Makers: </span>
                  <span>{analysis.closureRecommendations.recommendedType} — </span>
                  <span className="italic text-stone-600">{analysis.closureRecommendations.placement}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Hidden Foundation Detection Banner with Couture Luxe Styling */}
        {analysis.foundationRecommendations && analysis.foundationRecommendations.length > 0 && (
          <div className="mt-5 p-5 bg-gradient-to-r from-stone-950 via-rose-950 to-stone-950 text-stone-100 rounded-2xl border border-rose-900/40 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center text-stone-950 shadow-2xs">
                  <Layers className="w-3.5 h-3.5" />
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider font-tech text-amber-300">
                  Hidden Foundation Recommendations ({analysis.foundationRecommendations.length})
                </h4>
              </div>
              <span className="text-[11px] text-stone-300 font-tech">
                Crucial internal engineering for support
              </span>
            </div>

            <p className="text-xs text-stone-300 mb-3.5 leading-relaxed">
              Dresses in photos and sketches don't stay up by magic: they rely on internal corset boning, waist stays, and stay tapes so the exterior fabric floats effortlessly.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {analysis.foundationRecommendations.map((found) => (
                <div
                  key={found.id}
                  className="bg-stone-900/90 p-3.5 rounded-xl border border-stone-800 text-xs flex flex-col justify-between shadow-2xs hover:border-amber-500/40 transition"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-white text-xs tracking-wide">{found.title}</span>
                      <span
                        className={`text-[10px] font-tech uppercase px-2 py-0.5 rounded font-bold ${
                          found.urgency === 'essential'
                            ? 'bg-rose-900/80 text-rose-200 border border-rose-700'
                            : 'bg-amber-900/80 text-amber-200 border border-amber-700'
                        }`}
                      >
                        {found.urgency}
                      </span>
                    </div>
                    <p className="text-stone-300 text-[11px] leading-relaxed mb-2">{found.reason}</p>
                    <div className="text-[11px] text-stone-300 bg-black/40 p-2 rounded-lg border border-stone-800">
                      <span className="text-amber-300 font-medium">Recommended Materials: </span>
                      {found.recommendedMaterials}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSearchQuery(
                        `how to make ${found.title} couture sewing tutorial`,
                        'construction',
                        found.title
                      )
                    }
                    className="mt-3 text-[11px] text-amber-400 hover:text-amber-300 flex items-center justify-end gap-1 font-tech font-bold"
                  >
                    <span>Search Foundation Tutorial</span>
                    <span>→</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Editable Style Tags & Fabric Pills */}
        <div className="mt-5 pt-4 border-t border-stone-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700 font-tech">
              <Tag className="w-3.5 h-3.5 text-rose-600" />
              <span>Detected Style Tags & Keywords:</span>
            </div>
            <span className="text-[11px] text-stone-400">Click × to remove or + to add</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {analysis.styleTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs bg-stone-100 hover:bg-stone-200/80 text-stone-800 rounded-full border border-stone-200/90 shadow-2xs transition"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="p-0.5 text-stone-400 hover:text-stone-700 rounded-full transition"
                  title="Remove tag"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            {isAddingTag ? (
              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                  placeholder="New tag..."
                  autoFocus
                  className="px-2.5 py-1 text-xs bg-white border border-rose-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-600"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="p-1.5 bg-stone-900 text-white rounded-lg text-xs"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingTag(false)}
                  className="p-1.5 text-stone-500 text-xs"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingTag(true)}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs border border-dashed border-rose-300 hover:border-rose-500 text-rose-800 bg-rose-50/50 rounded-full transition font-medium"
              >
                <Plus className="w-3 h-3" />
                <span>Add Tag</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Technical Components Breakdown */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3.5 px-1">
          <div>
            <h3 className="font-couture text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
              <span>Technical Garment Components ({analysis.components.length})</span>
            </h3>
            <p className="text-xs text-stone-500">
              Pattern drafting & sewing queries generated for each piece
            </p>
          </div>
          {onOpenGlossary && (
            <button
              type="button"
              onClick={onOpenGlossary}
              className="text-xs font-semibold text-rose-700 hover:text-rose-900 flex items-center gap-1 self-start sm:self-auto"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Open Sewing Glossary & Cheat Sheet</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analysis.components.map((comp) => {
            const isEditing = editingComponentId === comp.id;
            const theme = getCategoryStyles(comp.category);

            return (
              <div
                key={comp.id}
                className={`rounded-2xl border ${theme.border} ${theme.bg} shadow-xs p-4 sm:p-5 flex flex-col justify-between transition-all duration-200`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className={`text-[10px] font-tech uppercase px-2 py-0.5 rounded-md border font-bold ${theme.badge}`}>
                        {comp.category.replace('_', ' ')}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold text-stone-900 mt-1.5 tracking-tight">
                        {comp.name}
                      </h4>
                    </div>
                    <span className={`text-[10px] font-tech uppercase px-2 py-0.5 rounded-md border ${getDifficultyBadge(comp.skillLevel)}`}>
                      {comp.skillLevel}
                    </span>
                  </div>

                  <p className="text-xs text-stone-700 leading-relaxed mb-2.5">
                    {comp.description}
                  </p>

                  {/* Fabric Behavior Tip */}
                  {comp.fabricBehaviorAdvice && (
                    <div className="text-[11px] text-stone-700 bg-stone-50/80 p-2.5 rounded-xl border border-stone-200/80 mb-2.5 leading-relaxed">
                      <span className="font-semibold text-stone-900">Fabric Behavior: </span>
                      {comp.fabricBehaviorAdvice}
                    </div>
                  )}

                  {/* Beginner Mode Helpful Tip */}
                  {beginnerMode && (
                    <div className="text-[11px] text-emerald-900 bg-emerald-50/90 p-2.5 rounded-xl border border-emerald-200/80 mb-3 flex items-start gap-2">
                      <Lightbulb className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Beginner Tip: </span>
                        <span>{theme.beginnerTip}</span>
                      </div>
                    </div>
                  )}

                  {/* Dual Queries Box */}
                  <div className="space-y-2 pt-2 border-t border-stone-100">
                    {/* Academic Query */}
                    {(activeQueryMode === 'both' || activeQueryMode === 'academic') && (
                      <div className="bg-white/80 p-2.5 rounded-xl border border-stone-200/90 shadow-2xs">
                        <div className="flex items-center justify-between text-[10px] font-tech text-stone-500 mb-0.5">
                          <span className="uppercase font-bold text-stone-700">
                            Academic Pattern Query:
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onSearchQuery(comp.academicQuery, 'pattern', comp.name)
                            }
                            className="text-stone-900 font-semibold hover:underline flex items-center gap-1"
                          >
                            <Search className="w-2.5 h-2.5" />
                            <span>Search</span>
                          </button>
                        </div>
                        {isEditing ? (
                          <input
                            type="text"
                            value={comp.academicQuery}
                            onChange={(e) =>
                              handleUpdateComponentQuery(comp.id, 'academicQuery', e.target.value)
                            }
                            className="w-full text-xs p-1.5 bg-white border border-stone-300 rounded-lg"
                          />
                        ) : (
                          <p className="text-xs text-stone-800 font-medium font-tech">
                            "{comp.academicQuery}"
                          </p>
                        )}
                      </div>
                    )}

                    {/* Creator Query */}
                    {(activeQueryMode === 'both' || activeQueryMode === 'creator') && (
                      <div className="bg-amber-50/50 p-2.5 rounded-xl border border-amber-200/70 shadow-2xs">
                        <div className="flex items-center justify-between text-[10px] font-tech text-amber-800 mb-0.5">
                          <span className="uppercase font-bold">Creator Sewing Query:</span>
                          <button
                            type="button"
                            onClick={() =>
                              onSearchQuery(comp.creatorQuery, 'construction', comp.name)
                            }
                            className="text-amber-900 font-semibold hover:underline flex items-center gap-1"
                          >
                            <Search className="w-2.5 h-2.5" />
                            <span>Search</span>
                          </button>
                        </div>
                        {isEditing ? (
                          <input
                            type="text"
                            value={comp.creatorQuery}
                            onChange={(e) =>
                              handleUpdateComponentQuery(comp.id, 'creatorQuery', e.target.value)
                            }
                            className="w-full text-xs p-1.5 bg-white border border-amber-300 rounded-lg"
                          />
                        ) : (
                          <p className="text-xs text-stone-800 font-medium font-tech">
                            "{comp.creatorQuery}"
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Component Controls */}
                <div className="mt-3.5 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setEditingComponentId(isEditing ? null : comp.id)}
                    className="text-stone-500 hover:text-stone-800 flex items-center gap-1 text-[11px]"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{isEditing ? 'Done Editing' : 'Edit Query'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSearchQuery(comp.academicQuery, 'pattern', comp.name)
                      }
                      className="px-2.5 py-1 text-[11px] font-medium bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-lg transition shadow-2xs"
                      title="Search Pattern Drafting"
                    >
                      Pattern
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSearchQuery(comp.creatorQuery, 'construction', comp.name)
                      }
                      className="px-2.5 py-1 text-[11px] font-medium bg-stone-900 hover:bg-stone-800 text-white rounded-lg transition shadow-2xs"
                      title="Search Construction"
                    >
                      Sewing
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
