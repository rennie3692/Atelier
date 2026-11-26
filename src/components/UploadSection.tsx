import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Search, Upload, Video, X } from 'lucide-react';
import { UploadedImage } from '../types';
import { compressImageFile } from '../lib/compression';
import { SampleDesign } from '../lib/sampleDesigns';

interface UploadSectionProps {
  images: UploadedImage[];
  fabricNotes: string;
  textDescription: string;
  isAnalyzing: boolean;
  onImagesChange: (images: UploadedImage[]) => void;
  onFabricNotesChange: (notes: string) => void;
  onTextDescriptionChange: (text: string) => void;
  onAnalyze: () => void;
  onLoadSample: (sample: SampleDesign) => void;
}

type SearchMode = 'photo' | 'video' | 'text';

export const UploadSection: React.FC<UploadSectionProps> = ({
  images,
  fabricNotes,
  textDescription,
  isAnalyzing,
  onImagesChange,
  onFabricNotesChange,
  onTextDescriptionChange,
  onAnalyze,
}) => {
  const [mode, setMode] = useState<SearchMode>('photo');
  const [isProcessing, setIsProcessing] = useState(false);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleImages = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const remaining = 3 - images.length;
    if (remaining <= 0) {
      setError('You can add up to three images.');
      return;
    }

    setIsProcessing(true);
    try {
      const accepted = Array.from(files).filter((file) => file.type.startsWith('image/')).slice(0, remaining);
      if (!accepted.length) throw new Error('Choose a JPG, PNG, or WebP image.');
      const processed = await Promise.all(accepted.map(compressImageFile));
      onImagesChange([...images, ...processed]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The image could not be uploaded.');
    } finally {
      setIsProcessing(false);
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
      if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('The video has no readable duration.');
      const frames = await extractVideoFrames(video, video.duration);
      onImagesChange(frames);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The video could not be processed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const canSearch = mode === 'text'
    ? textDescription.trim().length > 0
    : images.length > 0;

  return (
    <section id="garment-search" className="max-w-3xl mx-auto py-10 sm:py-14">
      <div className="text-center mb-7">
        <h1 className="font-couture text-4xl sm:text-5xl font-bold text-stone-900">Find a sewing tutorial</h1>
        <p className="mt-2 text-sm sm:text-base text-stone-600">Use a photo, a short video, or describe the garment.</p>
      </div>

      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-4 sm:p-6">
        <div className="grid grid-cols-3 gap-2 mb-5" role="tablist" aria-label="Search method">
          {([
            ['photo', ImageIcon, 'Photo'],
            ['video', Video, 'Video'],
            ['text', Search, 'Description'],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold border transition ${
                mode === id ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {mode !== 'text' && (
          <div>
            <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => handleImages(e.target.files)} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleImages(e.target.files)} />
            <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => handleVideo(e.target.files?.[0])} />

            {mode === 'photo' ? (
              images.length < 3 ? (
                <div className="border-2 border-dashed border-stone-300 rounded-xl p-6 text-center">
                  <Upload className="w-7 h-7 mx-auto text-stone-500" />
                  <p className="mt-2 text-sm font-semibold text-stone-800">Add 1–3 photos of the garment</p>
                  <p className="text-xs text-stone-500 mt-1">Different angles and close-up details work best.</p>
                  <div className="flex justify-center gap-2 mt-4">
                    <button type="button" onClick={() => imageInputRef.current?.click()} className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm">Choose photos</button>
                    <button type="button" onClick={() => cameraInputRef.current?.click()} className="px-3 py-2 border border-stone-300 rounded-lg text-sm flex items-center gap-1.5">
                      <Camera className="w-4 h-4" /> Camera
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-center text-sm text-stone-600 border border-stone-200 rounded-xl py-3">3 of 3 photos added</p>
              )
            ) : (
              <div className="border-2 border-dashed border-stone-300 rounded-xl p-5 text-center">
                {videoPreview ? (
                  <video src={videoPreview} controls muted className="w-full max-h-64 rounded-lg bg-stone-100 mb-3" />
                ) : (
                  <Video className="w-8 h-8 mx-auto text-stone-500" />
                )}
                <button type="button" onClick={() => videoInputRef.current?.click()} className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm">
                  {videoPreview ? 'Replace video' : 'Choose video'}
                </button>
                <p className="text-xs text-stone-500 mt-2">MP4, WebM, or MOV up to 100 MB. A few representative frames will be used.</p>
              </div>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-3">
                {images.slice(0, 3).map((image, index) => (
                  <div key={image.id} className="relative aspect-[4/3] rounded-lg overflow-hidden border border-stone-200 bg-stone-100">
                    <img src={image.dataUrl} alt={`Garment reference ${index + 1}`} className="w-full h-full object-cover" />
                    <button type="button" onClick={() => onImagesChange(images.filter((item) => item.id !== image.id))} className="absolute top-1 right-1 p-1.5 rounded-full bg-stone-950/75 text-white" aria-label={`Remove garment reference ${index + 1}`}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'text' && (
          <div>
            <label htmlFor="garment-description" className="block text-sm font-semibold text-stone-800 mb-2">Describe the garment</label>
            <textarea
              id="garment-description"
              value={textDescription}
              onChange={(e) => onTextDescriptionChange(e.target.value)}
              rows={5}
              placeholder="For example: a sleeveless ruched maxi dress with a fitted bodice and a high side slit"
              className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/15"
            />
          </div>
        )}

        {mode === 'photo' && (
          <div className="mt-4">
            <label htmlFor="fabric-notes" className="block text-xs font-semibold text-stone-600 mb-1.5">Fabric or construction notes (optional)</label>
            <input id="fabric-notes" value={fabricNotes} onChange={(e) => onFabricNotesChange(e.target.value)} placeholder="For example: stretch jersey, pleated chiffon, cotton" className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
        )}

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">{error}</p>}

        <button
          type="button"
          onClick={onAnalyze}
          disabled={!canSearch || isAnalyzing || isProcessing}
          className="mt-5 w-full py-3.5 rounded-xl bg-stone-900 text-white text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isAnalyzing || isProcessing ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {isProcessing ? 'Preparing reference...' : 'Finding construction details...'}
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              Find sewing tutorials
            </>
          )}
        </button>
      </div>
    </section>
  );
};
