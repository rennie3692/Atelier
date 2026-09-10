import React, { useRef, useState } from 'react';
import {
  Upload,
  Camera,
  X,
  FileText,
  Sparkles,
  Info,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Compass,
} from 'lucide-react';
import { UploadedImage } from '../types';
import { compressImageFile } from '../lib/compression';
import { SAMPLE_DESIGNS, SampleDesign } from '../lib/sampleDesigns';

interface UploadSectionProps {
  images: UploadedImage[];
  fabricNotes: string;
  isAnalyzing: boolean;
  onImagesChange: (images: UploadedImage[]) => void;
  onFabricNotesChange: (notes: string) => void;
  onAnalyze: () => void;
  onLoadSample: (sample: SampleDesign) => void;
}

const FABRIC_PRESETS = [
  'Silk charmeuse cut on true 45° bias',
  'Heavy silk duchess satin with inner horsehair braid',
  'Medium-weight crisp European washed linen (220 GSM)',
  'Silk chiffon sunray accordion pleats over crepe slip',
  'Heavy cotton velvet with boned bodice lining',
  'Structured scuba double-knit with 4-way stretch',
];

export const UploadSection: React.FC<UploadSectionProps> = ({
  images,
  fabricNotes,
  isAnalyzing,
  onImagesChange,
  onFabricNotesChange,
  onAnalyze,
  onLoadSample,
}) => {
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionMessage, setCompressionMessage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    // Maximum 3 images per design
    const remainingSlots = 3 - images.length;
    if (remainingSlots <= 0) {
      alert('Maximum 3 images per design reached. Remove an image to add another.');
      return;
    }

    const filesToProcess = Array.from(fileList).slice(0, remainingSlots);
    setIsCompressing(true);
    setCompressionMessage('Compressing photos client-side (max 1200px, <800KB)...');

    try {
      const processed: UploadedImage[] = [];
      for (const file of filesToProcess) {
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressImageFile(file);
        processed.push(compressed);
      }

      onImagesChange([...images, ...processed]);
      setCompressionMessage(null);
    } catch (err: any) {
      console.error('Error compressing files:', err);
      alert('Failed to process one or more images: ' + (err.message || 'Unknown error'));
      setCompressionMessage(null);
    } finally {
      setIsCompressing(false);
    }
  };

  const removeImage = (id: string) => {
    onImagesChange(images.filter((img) => img.id !== id));
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-stone-200 shadow-sm p-4 sm:p-6 mb-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-stone-100">
        <div>
          <h2 className="font-couture text-2xl font-bold text-stone-900 flex items-center gap-2">
            <span>Inspiration & Croquis Deconstruction</span>
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Upload 1 to 3 garment photos, runway captures, technical flats, or hand-drawn sketches.
          </p>
        </div>
        <div className="flex items-center gap-1.5 self-start sm:self-auto text-[11px] font-tech text-stone-500 bg-stone-50 px-2.5 py-1 rounded border border-stone-200">
          <span>Supported: 1–3 Images</span>
          <span className="text-stone-300">•</span>
          <span className="text-emerald-700 font-medium">Auto-Compressed</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Image Upload Area */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          {/* Hidden File Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          {/* Upload Dropzone */}
          {images.length < 3 ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-lg p-6 text-center transition ${
                dragActive
                  ? 'border-stone-900 bg-stone-50'
                  : 'border-stone-300 hover:border-stone-400 bg-stone-50/50'
              }`}
            >
              <div className="flex flex-col items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-600">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-stone-800">
                    Drag and drop inspiration photos or croquis sketches
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Front angle, back view, or technical flat details (PNG, JPG, HEIC)
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isCompressing || isAnalyzing}
                    className="px-3.5 py-1.5 text-xs font-medium bg-stone-900 text-white rounded-md hover:bg-stone-800 transition active:scale-95 disabled:opacity-50"
                  >
                    Browse Files ({images.length}/3)
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={isCompressing || isAnalyzing}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-stone-700 border border-stone-300 rounded-md hover:bg-stone-100 transition active:scale-95 disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5 text-stone-600" />
                    <span>Use Camera</span>
                  </button>
                </div>
              </div>

              {isCompressing && (
                <div className="absolute inset-0 bg-white/90 backdrop-blur-xs flex items-center justify-center rounded-lg">
                  <div className="flex items-center gap-2 text-xs font-tech text-stone-800">
                    <div className="w-4 h-4 border-2 border-stone-800 border-t-transparent rounded-full animate-spin" />
                    <span>{compressionMessage}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-600 flex items-center justify-between">
              <span className="font-tech">3/3 photos uploaded (Maximum reached)</span>
              <span className="text-[11px] text-stone-400">Remove one to upload another</span>
            </div>
          )}

          {/* Thumbnails Strip */}
          {images.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-tech text-stone-500 mb-2">
                <span>UPLOADED VIEWS ({images.length}/3):</span>
                <span>Max 1200px Client Canvas</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="relative group rounded-lg overflow-hidden border border-stone-200 bg-stone-100 aspect-3/4 flex items-center justify-center shadow-xs"
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1 left-1 bg-stone-900/80 text-white text-[10px] font-tech px-1.5 py-0.5 rounded backdrop-blur-xs">
                      View #{idx + 1}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="absolute top-1 right-1 p-1 bg-stone-900/80 hover:bg-red-600 text-white rounded-full opacity-90 sm:opacity-0 group-hover:opacity-100 transition shadow"
                      title="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute bottom-1 left-1 right-1 bg-stone-900/75 text-stone-200 text-[10px] font-tech px-1.5 py-0.5 rounded truncate backdrop-blur-xs">
                      {img.sizeKb} KB
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Fabric / Material Context & Action */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="fabric-notes-input"
                className="text-xs font-semibold uppercase tracking-wider text-stone-700 font-tech flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-stone-500" />
                <span>Fabric / Material Notes (Optional)</span>
              </label>
              <span className="text-[11px] text-stone-400">Refines search accuracy</span>
            </div>

            <textarea
              id="fabric-notes-input"
              rows={3}
              value={fabricNotes}
              onChange={(e) => onFabricNotesChange(e.target.value)}
              placeholder="e.g., Silk charmeuse bias cut, 4-way scuba knit, Heavy duchess satin, Stiff European washed linen..."
              className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-800 placeholder-stone-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-stone-800 transition resize-none"
            />

            {/* Quick Fabric Chips */}
            <div className="mt-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-tech text-stone-500">
                  POPULAR FABRICS & GRAIN:
                </span>
                <span className="text-[10px] text-amber-700 font-tech">Click to append</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FABRIC_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const updated = fabricNotes ? `${fabricNotes}, ${preset}` : preset;
                      onFabricNotesChange(updated);
                    }}
                    className="text-[11px] px-2.5 py-1 bg-white hover:bg-rose-50 text-stone-700 hover:text-rose-900 rounded-lg transition border border-stone-200 hover:border-rose-200 active:scale-95 shadow-2xs font-medium"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Primary Action Button */}
          <div className="pt-2">
            <button
              type="button"
              id="analyze-garment-btn"
              onClick={onAnalyze}
              disabled={images.length === 0 || isAnalyzing || isCompressing}
              className={`w-full py-3.5 px-5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99] cursor-pointer ${
                images.length === 0 || isAnalyzing || isCompressing
                  ? 'bg-stone-200 text-stone-400 cursor-not-allowed border border-stone-300/60'
                  : 'bg-gradient-to-r from-stone-900 via-rose-950 to-stone-900 hover:from-stone-800 hover:via-rose-900 hover:to-stone-800 text-white shadow-md shadow-rose-950/20 border border-stone-800'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Deconstructing Technical Components with Vision AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>
                    {images.length === 0
                      ? 'Select or Upload an Image to Deconstruct'
                      : `Deconstruct ${images.length} Image${images.length > 1 ? 's' : ''} & Find Tutorials`}
                  </span>
                </>
              )}
            </button>

            <p className="text-[11px] text-stone-500 text-center mt-2 flex items-center justify-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-rose-600" />
              <span>Detects silhouette, hidden foundations, closures & drafts both academic & creator search queries</span>
            </p>
          </div>
        </div>
      </div>

      {/* Curated Sample Designs Bar */}
      <div className="mt-8 pt-5 border-t border-stone-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-gradient-to-br from-amber-500 to-rose-600 flex items-center justify-center text-white">
              <Compass className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-800 font-tech">
              Or Try Instant Couture Archetypes:
            </span>
            <span className="px-2 py-0.5 text-[10px] font-tech font-bold uppercase rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              Instant 1-Click
            </span>
          </div>
          <span className="text-[11px] text-stone-500">
            Perfect for beginners & exploring without uploading photos
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {SAMPLE_DESIGNS.map((sample, idx) => {
            // Distinct jewel palette for each archetype
            const themes = [
              {
                border: 'border-rose-200 hover:border-rose-400',
                bg: 'bg-gradient-to-b from-rose-50/40 to-white',
                tagBg: 'bg-rose-100 text-rose-800',
                btnText: 'text-rose-700 group-hover:text-rose-900',
                level: 'Couture Master',
              },
              {
                border: 'border-sky-200 hover:border-sky-400',
                bg: 'bg-gradient-to-b from-sky-50/40 to-white',
                tagBg: 'bg-sky-100 text-sky-800',
                btnText: 'text-sky-700 group-hover:text-sky-900',
                level: 'Fluid Bias',
              },
              {
                border: 'border-emerald-200 hover:border-emerald-400',
                bg: 'bg-gradient-to-b from-emerald-50/40 to-white',
                tagBg: 'bg-emerald-100 text-emerald-800',
                btnText: 'text-emerald-700 group-hover:text-emerald-900',
                level: 'Great for Practice',
              },
              {
                border: 'border-purple-200 hover:border-purple-400',
                bg: 'bg-gradient-to-b from-purple-50/40 to-white',
                tagBg: 'bg-purple-100 text-purple-800',
                btnText: 'text-purple-700 group-hover:text-purple-900',
                level: 'Pleated Chiffon',
              },
            ];
            const theme = themes[idx % themes.length];

            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onLoadSample(sample)}
                className={`group text-left p-3 rounded-xl border ${theme.border} ${theme.bg} shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer`}
              >
                <div>
                  <div className="aspect-3/4 rounded-lg overflow-hidden mb-2.5 bg-white border border-stone-200/90 shadow-2xs relative">
                    <img
                      src={sample.thumbnailSvg}
                      alt={sample.name}
                      className="w-full h-full object-cover group-hover:scale-104 transition duration-300"
                    />
                    <span className={`absolute top-1.5 right-1.5 text-[9px] font-tech font-bold uppercase px-1.5 py-0.5 rounded shadow-2xs ${theme.tagBg}`}>
                      {theme.level}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-stone-900 line-clamp-1 group-hover:text-stone-950">
                    {sample.name}
                  </h4>
                  <p className="text-[10px] text-stone-500 line-clamp-2 mt-0.5 leading-snug">
                    {sample.subtitle}
                  </p>
                </div>
                <div className={`mt-2.5 pt-1.5 border-t border-stone-100 flex items-center justify-between text-[10px] font-tech font-bold ${theme.btnText}`}>
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>Load Archetype</span>
                  </span>
                  <span className="group-hover:translate-x-1 transition">→</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
