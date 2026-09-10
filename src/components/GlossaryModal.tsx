import React, { useState } from 'react';
import {
  X,
  Search,
  BookOpen,
  Sparkles,
  Layers,
  Scissors,
  Compass,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { GLOSSARY_TERMS, GlossaryTerm } from '../data/glossaryData';
import { TutorialCategory } from '../types';

interface GlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSearchTerm?: (query: string, category: TutorialCategory) => void;
}

export const GlossaryModal: React.FC<GlossaryModalProps> = ({
  isOpen,
  onClose,
  onSearchTerm,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');

  if (!isOpen) return null;

  const filteredTerms = GLOSSARY_TERMS.filter((item) => {
    const matchesSearch =
      item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.plainEnglish.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.beginnerTip.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesDiff =
      selectedDifficulty === 'all' || item.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    return matchesSearch && matchesCat && matchesDiff;
  });

  const getCategoryBadgeColor = (cat: string) => {
    switch (cat) {
      case 'foundations':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'pattern':
        return 'bg-violet-100 text-violet-900 border-violet-300';
      case 'sewing':
        return 'bg-rose-100 text-rose-900 border-rose-300';
      case 'fabrics':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      default:
        return 'bg-stone-100 text-stone-800 border-stone-300';
    }
  };

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'Beginner':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Intermediate':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Advanced':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-stone-50 text-stone-700 border-stone-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative bg-white w-full max-w-4xl rounded-2xl border border-stone-200 shadow-2xl z-10 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header with colorful couture gradient */}
        <div className="px-6 py-5 bg-gradient-to-r from-rose-900 via-stone-900 to-violet-950 text-white flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-stone-950 flex items-center justify-center shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-couture text-2xl font-bold tracking-wide">
                  Sewing & Couture Cheat Sheet
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-tech font-bold uppercase rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                  Beginner Friendly
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-0.5">
                Clear plain-English explanations of technical garment construction terms and secret techniques
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-4 sm:p-5 bg-stone-50/90 border-b border-stone-200 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search terms (e.g. bias, boning, stay stitching, french seams)..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Difficulty Selector */}
            <div className="flex items-center gap-1.5 self-start sm:self-auto">
              <span className="text-xs font-tech text-stone-500 uppercase">Level:</span>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="text-xs py-2 px-3 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              >
                <option value="all">All Levels</option>
                <option value="beginner">Beginner Friendly</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced Couture</option>
              </select>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {[
              { id: 'all', label: 'All Topics' },
              { id: 'foundations', label: 'Foundations & Structure' },
              { id: 'pattern', label: 'Pattern & Cutting' },
              { id: 'sewing', label: 'Sewing & Finishes' },
              { id: 'fabrics', label: 'Couture Fabrics' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition ${
                  selectedCategory === cat.id
                    ? 'bg-rose-900 text-white shadow-xs'
                    : 'bg-white text-stone-600 hover:bg-stone-200/70 border border-stone-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Terms Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#FCFCFA]">
          {filteredTerms.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-10 h-10 text-stone-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-stone-700">No terms matching your filter</p>
              <p className="text-xs text-stone-400 mt-1">Try clearing your search query or choosing another category.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedDifficulty('all');
                }}
                className="mt-3 px-3 py-1.5 text-xs bg-stone-900 text-white rounded-lg"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTerms.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-stone-200/90 shadow-xs hover:shadow-md hover:border-rose-200 transition p-4 flex flex-col justify-between"
                >
                  <div>
                    {/* Top Row: Category & Difficulty */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[10px] font-tech font-bold uppercase px-2 py-0.5 rounded-md border ${getCategoryBadgeColor(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>
                      <span
                        className={`text-[10px] font-tech font-semibold px-2 py-0.5 rounded border ${getDifficultyBadge(
                          item.difficulty
                        )}`}
                      >
                        {item.difficulty}
                      </span>
                    </div>

                    {/* Term Name */}
                    <h3 className="font-couture text-lg font-bold text-stone-900 mb-1">
                      {item.term}
                    </h3>

                    {/* Plain English Translation */}
                    <div className="text-xs text-stone-700 mb-2.5 leading-relaxed bg-stone-50/70 p-2.5 rounded-lg border border-stone-100">
                      <span className="font-semibold text-stone-900">In Plain English: </span>
                      {item.plainEnglish}
                    </div>

                    {/* Why it matters */}
                    <p className="text-[11px] text-stone-600 mb-2 leading-relaxed">
                      <span className="font-medium text-stone-800">Why it matters: </span>
                      {item.whyItMatters}
                    </p>

                    {/* Beginner Tip Callout */}
                    <div className="text-[11px] bg-amber-50/80 border border-amber-200/70 text-amber-900 p-2.5 rounded-lg flex items-start gap-2 mb-3">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Beginner Tip: </span>
                        <span>{item.beginnerTip}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Link to search tutorial */}
                  {onSearchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        const cat: TutorialCategory =
                          item.category === 'pattern' ? 'pattern' : 'construction';
                        onSearchTerm(`how to do ${item.term} tutorial step by step`, cat);
                      }}
                      className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs font-semibold text-rose-700 hover:text-rose-900 transition group"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>Find Video Tutorials</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-stone-100 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Curated by couture pattern makers for dressmakers of all experience levels</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg font-medium text-xs transition"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
