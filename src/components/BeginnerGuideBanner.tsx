import React, { useState } from 'react';
import {
  Sparkles,
  HelpCircle,
  Scissors,
  Layers,
  Play,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  CheckCircle2,
  Compass,
} from 'lucide-react';

interface BeginnerGuideBannerProps {
  onOpenGlossary: () => void;
}

export const BeginnerGuideBanner: React.FC<BeginnerGuideBannerProps> = ({
  onOpenGlossary,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="mb-6 rounded-2xl overflow-hidden border border-rose-200/80 bg-gradient-to-r from-rose-50/90 via-amber-50/50 to-violet-50/90 shadow-sm transition-all">
      {/* Top Banner Header */}
      <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 via-amber-500 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-couture text-lg sm:text-xl font-bold text-stone-900 tracking-wide">
                Beginner's Guide to Dress Deconstruction
              </h3>
              <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-tech uppercase font-bold rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                New to Sewing?
              </span>
            </div>
            <p className="text-xs text-stone-600">
              Turn any dress design into clear pattern pieces, hidden inner corsets, and matched video tutorials.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGlossary}
            className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-900 text-xs font-semibold rounded-xl border border-rose-200 shadow-2xs transition flex items-center gap-1.5 shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-rose-600" />
            <span className="hidden md:inline">Sewing Glossary & Terms</span>
            <span className="md:hidden">Glossary</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 text-stone-500 hover:text-stone-800 rounded-lg hover:bg-black/5 transition"
            aria-label={isExpanded ? 'Collapse guide' : 'Expand guide'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 3 Step Visual Roadmap (Collapsible) */}
      {isExpanded && (
        <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-rose-100/80">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-2">
            {/* Step 1 */}
            <div className="bg-white/85 rounded-xl p-3.5 border border-rose-100/90 shadow-2xs relative">
              <div className="flex items-center justify-between mb-2">
                <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-800 font-tech font-bold text-xs flex items-center justify-center">
                  1
                </span>
                <span className="text-[10px] font-tech uppercase text-rose-600 font-semibold tracking-wider">
                  Inspiration
                </span>
              </div>
              <h4 className="text-xs font-bold text-stone-900 mb-1 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-rose-600" />
                <span>Upload Photo or Pick Archetype</span>
              </h4>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Add up to 3 dress angles, or click any of the 4 instant couture sample dresses below to test the pattern engine immediately.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white/85 rounded-xl p-3.5 border border-amber-100/90 shadow-2xs relative">
              <div className="flex items-center justify-between mb-2">
                <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 font-tech font-bold text-xs flex items-center justify-center">
                  2
                </span>
                <span className="text-[10px] font-tech uppercase text-amber-700 font-semibold tracking-wider">
                  Deconstruction
                </span>
              </div>
              <h4 className="text-xs font-bold text-stone-900 mb-1 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-600" />
                <span>Examine Hidden Inner Structure</span>
              </h4>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Discover the secret boning, waist stays, and stay-stitching lines needed so the dress holds its shape without falling down.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white/85 rounded-xl p-3.5 border border-violet-100/90 shadow-2xs relative">
              <div className="flex items-center justify-between mb-2">
                <span className="w-6 h-6 rounded-full bg-violet-100 text-violet-800 font-tech font-bold text-xs flex items-center justify-center">
                  3
                </span>
                <span className="text-[10px] font-tech uppercase text-violet-700 font-semibold tracking-wider">
                  Tutorials
                </span>
              </div>
              <h4 className="text-xs font-bold text-stone-900 mb-1 flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-violet-600" />
                <span>Watch Matched Step-by-Step Video</span>
              </h4>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Click any part (e.g. bodice, sleeves, invisible zipper) to see real video tutorials from expert makers and save your favorites.
              </p>
            </div>
          </div>

          {/* Quick Beginner Pro-Tip */}
          <div className="mt-3.5 p-2.5 rounded-xl bg-white/70 border border-stone-200/70 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-stone-700">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Golden Rule for Beginners:</strong> Always sew a quick mockup in cheap cotton (muslin/toile) to test the fit before cutting expensive silk or velvet!
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenGlossary}
              className="text-rose-700 hover:text-rose-900 font-semibold text-xs underline shrink-0"
            >
              Learn more in Glossary
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
