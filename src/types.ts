export type ImageTypeDetected = 'croquis_sketch' | 'technical_flat' | 'garment_photo' | 'runway_shot';

export type TutorialCategory = 'assembly' | 'pattern' | 'draping' | 'construction';

export interface UploadedImage {
  id: string;
  name: string;
  dataUrl: string; // Base64 data URL
  mimeType: string;
  sizeKb: number;
}

export interface FoundationRecommendation {
  id: string;
  title: string;
  reason: string;
  recommendedMaterials: string;
  urgency: 'essential' | 'recommended' | 'optional';
  patternDraftingTip: string;
}

export interface GarmentComponent {
  id: string;
  name: string;
  category: 'bodice_neckline' | 'sleeves' | 'waist_fit' | 'skirt_silhouette' | 'closures' | 'hem_finishes' | 'drapes_pleats' | 'foundation';
  description: string;
  academicQuery: string;
  creatorQuery: string;
  fabricBehaviorAdvice: string;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'Couture Master';
  detectedSeamsOrDetails?: string[];
}

export interface CategoryQueryInfo {
  academic: string;
  creator: string;
  summary: string;
}

export interface GarmentAnalysis {
  garmentType: string;
  silhouette: string;
  imageTypeDetected: ImageTypeDetected;
  isSketch: boolean;
  sketchSafeguardNotes?: string;
  closureRecommendations: {
    recommendedType: string;
    placement: string;
    reasoning: string;
  };
  foundationRecommendations: FoundationRecommendation[];
  components: GarmentComponent[];
  categoriesQueries: {
    assembly: CategoryQueryInfo;
    pattern: CategoryQueryInfo;
    draping: CategoryQueryInfo;
    construction: CategoryQueryInfo;
  };
  styleTags: string[];
  recommendedFabrics: string[];
  estimatedDifficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Couture';
  summaryObservations: string;
}

export interface TutorialVideo {
  id: string;
  title: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  embedUrl?: string;
  category: TutorialCategory;
  queryUsed: string;
  duration?: string;
  durationSeconds?: number;
  channelSubscriberCount?: number;
  viewCount?: number;
  publishedAt?: string;
  keyTechniques?: string[];
  isBookmarked?: boolean;
  matchLevel?: 'exact' | 'partial';
  matchedFeatures?: string[];
  differentFeatures?: string[];
}

export interface BookmarkedVideo extends TutorialVideo {
  savedAt: string;
  projectId: string;
  designerNotes?: string;
}

export interface AtelierProject {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  images: UploadedImage[];
  fabricNotes: string;
  analysis: GarmentAnalysis | null;
  bookmarkedVideos: BookmarkedVideo[];
  tags: string[];
  textDescription?: string;
}

export interface SearchTutorialsResponse {
  videos: TutorialVideo[];
  source: 'youtube_api' | 'youtube_direct' | 'couture_curated';
  quotaShieldNotice?: string;
}
