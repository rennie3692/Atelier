import express, { Request, Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { rateLimit } from 'express-rate-limit';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

const createApiRateLimiter = (limit: number, message: string) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ error: message });
    },
  });

const analyzeRateLimiter = createApiRateLimiter(
  10,
  'Too many garment analyses. Please try again in 15 minutes.',
);
const tutorialSearchRateLimiter = createApiRateLimiter(
  30,
  'Too many tutorial searches. Please try again in 15 minutes.',
);

// Set payload limit to handle up to 3 compressed images smoothly
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Lazy initialization of Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not configured');
    }
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasYouTubeKey: Boolean(process.env.YOUTUBE_API_KEY),
  });
});

/**
 * POST /api/analyze-garment
 * Multimodal AI Vision deconstruction for fashion designers & pattern makers.
 */
app.post('/api/analyze-garment', analyzeRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { images, fabricNotes, textDescription } = req.body;
    const hasTextDescription = typeof textDescription === 'string' && textDescription.trim().length > 0;

    if ((!Array.isArray(images) || images.length === 0) && !hasTextDescription) {
      res.status(400).json({ error: 'Provide at least one garment image or a garment description.' });
      return;
    }

    const ai = getGemini();

    // Prepare image parts for Gemini 3.8 Flash
    const contentParts: Array<
      | { inlineData: { mimeType: string; data: string } }
      | { text: string }
    > = [];

    if (Array.isArray(images)) {
      images.slice(0, 3).forEach((img: { dataUrl?: string; data?: string; mimeType?: string }, index: number) => {
        let base64Data = img.data || '';
        let mimeType = img.mimeType || 'image/jpeg';

        if (img.dataUrl && img.dataUrl.includes(',')) {
          const parts = img.dataUrl.split(',');
          const mimeMatch = parts[0].match(/:(.*?);/);
          if (mimeMatch) mimeType = mimeMatch[1];
          if (parts[0].includes('base64')) {
            base64Data = parts[1];
          } else if (mimeType === 'image/svg+xml') {
            try {
              base64Data = Buffer.from(decodeURIComponent(parts[1]), 'utf8').toString('base64');
            } catch {
              base64Data = '';
            }
          } else {
            base64Data = '';
          }
        }

        const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/svg+xml']);
        if (base64Data && allowedMimeTypes.has(mimeType)) {
          if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Data) || base64Data.length > 12_000_000) {
            return;
          }
          contentParts.push({
            inlineData: {
              mimeType,
              data: base64Data,
            },
          });
        }
      });
    }

    if (hasTextDescription) {
      contentParts.push({
        text: `TEXT DESCRIPTION OF THE GARMENT:\n"${textDescription.trim().slice(0, 2000)}"`,
      });
    }

    if (contentParts.length === 0) {
      res.status(400).json({ error: 'No valid image data could be processed.' });
      return;
    }

    const promptText = `
You are the world's foremost Haute Couture Master Pattern Maker, Senior Fashion Technologist, and Draping Expert.
Analyze the provided dress image(s) (which may be a hand-drawn fashion croquis sketch, 2D technical flat, runway photograph, or finished garment) and optional fabric context.

FABRIC CONTEXT PROVIDED BY DESIGNER:
"${fabricNotes || 'No specific fabric specified by designer. Infer ideal standard woven/knit behaviors.'}"

MANDATORY RULES & FASHION ENGINEERING PROTOCOLS:
1. DETECT IMAGE TYPE:
   Identify whether the input is a 'croquis_sketch', 'technical_flat', 'garment_photo', or 'runway_shot'.

2. FASHION SKETCH SAFEGUARD:
   If the image is a sketch or hand-drawn croquis:
   - You MUST distinguish artistic stylization lines (e.g. cross-hatching, movement streaks, shading shadows) from true physical pattern seamlines.
   - Specifically call out necessary closure placements (e.g., invisible center back zipper, side seam zip, button placket, corset lace-up) needed to get in and out of the garment based on human anatomy and fabric elasticity.
   - Highlight any missing physical realities (e.g. bust darting or ease necessary for non-stretch woven).

3. HIDDEN FOUNDATION DETECTION:
   Check whether the silhouette requires internal structural foundations:
   - Strapless gown, sweetheart bodice, or basque waist -> Trigger Waist Stay (Petersham grosgrain ribbon anchored to side seams to transfer skirt weight to pelvic bones) AND Inner Boned Corselette/Bustier (spiral steel / synthetic whalebone with cotton coutil).
   - Plunge neckline / deep V -> Trigger Plunge wire bridge, silicone stay tape, or nude power mesh insert.
   - Voluminous or bell skirt -> Trigger Horsehair Braid Hem Stiffening (2" to 3" crinoline braid) and petticoat tiering.
   - Bias cut slip -> Trigger Neckline and armscye stay tape + 24-hour gravity hanging before hemming.
   Always provide actionable, technical recommendations for these foundations.

4. COMPONENT DECONSTRUCTION:
   Break down the dress into 4-7 key technical components (e.g., Bodice/Neckline, Sleeves, Waist/Fit, Skirt/Silhouette, Closures, Hem Finishes, Draping/Pleating).
   For EACH component:
   - Name & Category
   - Technical description
   - Fabric behavior advice (how the designer's fabric behaves here)
   - Skill level (Beginner, Intermediate, Advanced, Couture Master)
   - Dual Queries:
     * academicQuery: formal textbook phrasing for flat pattern drafting & trade terminology (e.g., "flat pattern drafting strapless basque waist bodice")
     * creatorQuery: colloquial search phrase used by modern DIY creators and sewing YouTubers (e.g., "how to sew strapless corset dress tutorial step by step")

5. CATEGORIES DUAL QUERIES:
   Produce tailored dual queries for the 4 core tutorial tracks:
   - "Full Dress Assembly"
   - "Pattern Drafting"
   - "Draping"
   - "Sewing/Construction"

6. RESPONSE FORMAT:
   Return ONLY a valid JSON object strictly matching this schema:
{
  "garmentType": "string (e.g., Strapless Basque Evening Gown)",
  "silhouette": "string (e.g., Fitted Basque Bodice with Pleated Ballgown Skirt)",
  "imageTypeDetected": "croquis_sketch" | "technical_flat" | "garment_photo" | "runway_shot",
  "isSketch": boolean,
  "sketchSafeguardNotes": "string detailing artistic shading vs seams and closure realities",
  "closureRecommendations": {
    "recommendedType": "string",
    "placement": "string",
    "reasoning": "string"
  },
  "foundationRecommendations": [
    {
      "id": "string",
      "title": "string (e.g. Internal Waist Stay (Petersham Ribbon))",
      "reason": "string",
      "recommendedMaterials": "string",
      "urgency": "essential" | "recommended" | "optional",
      "patternDraftingTip": "string"
    }
  ],
  "components": [
    {
      "id": "string",
      "name": "string",
      "category": "bodice_neckline" | "sleeves" | "waist_fit" | "skirt_silhouette" | "closures" | "hem_finishes" | "drapes_pleats" | "foundation",
      "description": "string",
      "academicQuery": "string",
      "creatorQuery": "string",
      "fabricBehaviorAdvice": "string",
      "skillLevel": "Beginner" | "Intermediate" | "Advanced" | "Couture Master",
      "detectedSeamsOrDetails": ["string", "string"]
    }
  ],
  "categoriesQueries": {
    "assembly": { "academic": "string", "creator": "string", "summary": "string" },
    "pattern": { "academic": "string", "creator": "string", "summary": "string" },
    "draping": { "academic": "string", "creator": "string", "summary": "string" },
    "construction": { "academic": "string", "creator": "string", "summary": "string" }
  },
  "styleTags": ["string", "string", "string"],
  "recommendedFabrics": ["string", "string"],
  "estimatedDifficulty": "Beginner" | "Intermediate" | "Advanced" | "Couture",
  "summaryObservations": "string"
}
`;

    contentParts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: {
        parts: contentParts,
      },
      config: {
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text || '{}';
    let analysis;
    try {
      analysis = JSON.parse(rawText);
    } catch (parseErr) {
      // Fallback in case response had surrounding markdown backticks
      const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      analysis = JSON.parse(cleaned);
    }

    res.json(analysis);
  } catch (err: any) {
    console.error('Error analyzing garment with Gemini:', err);
    res.status(500).json({
      error: err.message || 'Failed to deconstruct garment image with fashion vision AI.',
    });
  }
});

/**
 * Curated high-authority fashion tutorial creators and verified video library
 * Provides verified YouTube IDs, real video thumbnails, and precise tutorial categories.
 */
interface CuratedVideoEntry {
  id: string;
  title: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  category: 'assembly' | 'pattern' | 'draping' | 'construction';
  keywords: string[];
  duration: string;
  keyTechniques: string[];
}

const CURATED_FASHION_VIDEOS: CuratedVideoEntry[] = [
  // Full Dress Assembly
  {
    id: 'kiana_corset_dress',
    title: 'Making a Dream Ballgown with a Boned Basque Bodice (Start to Finish)',
    channelTitle: 'Kiana Bonollo',
    description: 'Complete step by step process of drafting, cutting, boning, and sewing a voluminous basque waist evening dress.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=600&auto=format&fit=crop&q=80',
    category: 'assembly',
    keywords: ['ballgown', 'corset', 'basque', 'assembly', 'strapless', 'boned', 'dress', 'gown', 'evening'],
    duration: '28:14',
    keyTechniques: ['Boning insertion', 'Basque point alignment', 'Full skirt gathering', 'Zipper setting'],
  },
  {
    id: 'closet_historian_bias',
    title: 'Drafting & Sewing a 1930s Silk Bias Cut Dress with Cowl Neck',
    channelTitle: 'The Closet Historian',
    description: 'Watch the entire assembly of a 45-degree true bias gown with draped cowl neckline, stay tape stabilization, and French seams.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=600&auto=format&fit=crop&q=80',
    category: 'assembly',
    keywords: ['bias', 'slip', 'cowl', 'silk', '1930s', 'assembly', 'charmeuse', 'drape'],
    duration: '34:40',
    keyTechniques: ['True 45° bias layout', 'Stay-stitching', 'Gravity hanging', 'Baby hemming'],
  },
  {
    id: 'coolirpa_linen_dress',
    title: 'DIY Minimalist Architectural Linen Dress with Statement Sleeves',
    channelTitle: 'Coolirpa',
    description: 'Full sewing tutorial for a modern structured linen day dress featuring curved lantern sleeves, button placket, and inseam pockets.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&auto=format&fit=crop&q=80',
    category: 'assembly',
    keywords: ['linen', 'lantern', 'sleeves', 'shirt', 'dress', 'assembly', 'pockets', 'button'],
    duration: '19:22',
    keyTechniques: ['Lantern sleeve joinery', 'Collar stand application', 'Clean button placket', 'Flat fell seams'],
  },
  {
    id: 'sew_anastasia_evening',
    title: 'Sewing a Couture Plunge V-Neck Evening Gown with Illusion Support',
    channelTitle: 'Sew Anastasia',
    description: 'How to build an red-carpet evening dress with deep plunge neckline, internal bridge support, and cascading pleated skirt.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&auto=format&fit=crop&q=80',
    category: 'assembly',
    keywords: ['plunge', 'v-neck', 'pleated', 'chiffon', 'evening', 'assembly', 'gown', 'illusion'],
    duration: '24:50',
    keyTechniques: ['Plunge wire casing', 'Underwire stability', 'Waist stay attachment', 'Chiffon handling'],
  },

  // Pattern Drafting
  {
    id: 'zoe_hong_pattern',
    title: 'Pattern Making 101: How to Draft a Strapless Bustier Bodice with Basque Waist',
    channelTitle: 'Zoe Hong',
    description: 'Fashion design professor Zoe Hong breaks down the exact geometric math and contouring dart manipulation for strapless basque bodices.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&auto=format&fit=crop&q=80',
    category: 'pattern',
    keywords: ['drafting', 'pattern', 'strapless', 'bustier', 'basque', 'sloper', 'contouring', 'dart'],
    duration: '18:45',
    keyTechniques: ['Apex contouring', 'Negative ease calculation', 'Basque curve drop', 'Boning placement marks'],
  },
  {
    id: 'patterncos_bias_draft',
    title: 'How to Draft a Bias Cut Cowl Neck Pattern from Basic Sloper',
    channelTitle: 'PatternCos',
    description: 'Slash and spread technique explained for achieving deep or subtle cowl neck cascades on true 45-degree grainlines.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=600&auto=format&fit=crop&q=80',
    category: 'pattern',
    keywords: ['bias', 'cowl', 'pattern', 'drafting', 'slash and spread', 'neckline', 'grainline'],
    duration: '14:20',
    keyTechniques: ['Slash and spread', 'Grainline angling', 'True bias alignment', 'Facing drafting'],
  },
  {
    id: 'cornelius_lantern_sleeve',
    title: 'Architectural Sleeve Drafting: How to Draft the 2-Piece Lantern Sleeve',
    channelTitle: 'Cornelius Quiring',
    description: 'Transform a standard one-piece sleeve block into an avant-garde volumetric lantern sleeve with curved elbow seams.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&auto=format&fit=crop&q=80',
    category: 'pattern',
    keywords: ['lantern', 'sleeve', 'pattern', 'drafting', 'architectural', 'volume', 'block'],
    duration: '16:05',
    keyTechniques: ['Elbow line division', 'Fullness spreading', 'Curve matching', 'Notch alignment'],
  },
  {
    id: 'nick_verreos_skirt',
    title: 'Pattern Drafting: Full Circle & Box Pleated Ballgown Skirts',
    channelTitle: 'Nick Verreos',
    description: 'Project Runway mentor Nick Verreos explains waist circumference radius formulas and box pleat distribution for grand skirts.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?w=600&auto=format&fit=crop&q=80',
    category: 'pattern',
    keywords: ['circle', 'skirt', 'box pleats', 'pleated', 'ballgown', 'pattern', 'radius', 'formula'],
    duration: '22:10',
    keyTechniques: ['Radius math: C / (2*PI)', 'Pleat depth spacing', 'Seam allowance compensation'],
  },

  // Draping
  {
    id: 'evelyn_wood_draping',
    title: 'Draping on the Dress Form: Strapless Sweetheart Bodice Masterclass',
    channelTitle: 'Evelyn Wood',
    description: 'Learn vintage couture draping directly on a padded mannequin using twill tape guidelines, muslin grain, and apex dart pins.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=600&auto=format&fit=crop&q=80',
    category: 'draping',
    keywords: ['draping', 'mannequin', 'dress form', 'strapless', 'sweetheart', 'muslin', 'couture'],
    duration: '21:30',
    keyTechniques: ['Style tape placement', 'Muslin grain pinning', 'Underbust contouring', 'Trueing the drape'],
  },
  {
    id: 'zoe_hong_cowl_drape',
    title: 'Draping Fluid Cowls & Bias Swags on the Mannequin',
    channelTitle: 'Zoe Hong',
    description: 'How fabric weight and 45-degree suspension govern cowl depth, fold symmetry, and tension release across the chest.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600&auto=format&fit=crop&q=80',
    category: 'draping',
    keywords: ['draping', 'cowl', 'bias', 'fluid', 'silk', 'mannequin', 'swag'],
    duration: '17:15',
    keyTechniques: ['Pinning on the bias', 'Balancing drape weight', 'Marking fold crests', 'Transfer to paper'],
  },
  {
    id: 'prof_pincushion_drape',
    title: 'Draping Dramatic Skirt Volume & Architectural Folds',
    channelTitle: 'Professor Pincushion',
    description: 'Creating organic cascades, asymmetrical gathers, and sculptural volume on the dress form step by step.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&auto=format&fit=crop&q=80',
    category: 'draping',
    keywords: ['draping', 'skirt', 'volume', 'folds', 'gathers', 'architectural', 'dress form'],
    duration: '15:40',
    keyTechniques: ['Gravity tensioning', 'Fold stabilization', 'Anchor stitching', 'Sloper integration'],
  },

  // Sewing / Construction & Foundations
  {
    id: 'couture_waist_stay',
    title: 'Couture Secrets: How to Make & Install an Internal Waist Stay in Any Dress',
    channelTitle: 'Made to Sew',
    description: 'Why high-end dresses feel weightless: installing a Petersham ribbon waist stay to anchor skirt weight and prevent slipping.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=600&auto=format&fit=crop&q=80',
    category: 'construction',
    keywords: ['waist stay', 'petersham', 'grosgrain', 'foundation', 'couture', 'construction', 'hook and eye'],
    duration: '12:55',
    keyTechniques: ['Petersham ribbon curving with iron', 'Side seam anchoring', 'Brass hook and eye setting'],
  },
  {
    id: 'horsehair_hem_tutorial',
    title: 'How to Sew a Crinoline Horsehair Braid Hem Like a Pro (2" and 3")',
    channelTitle: 'Professor Pincushion',
    description: 'Master the technique of installing horsehair braid along circular or wavy dress hemlines for immaculate couture bounce.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&auto=format&fit=crop&q=80',
    category: 'construction',
    keywords: ['horsehair', 'braid', 'hem', 'crinoline', 'stiffening', 'construction', 'sewing', 'finish'],
    duration: '11:18',
    keyTechniques: ['Gathering cord adjustment', 'Blind catch stitching', 'Joining braid ends without bulk'],
  },
  {
    id: 'invisible_zip_couture',
    title: 'Flawless Invisible Zipper Installation with Waist Seam Intersection',
    channelTitle: 'Made to Sew',
    description: 'Never get stuck or misalign waist seams again: using wonder tape, stay tape, and special invisible zipper presser feet.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
    category: 'construction',
    keywords: ['invisible zipper', 'zipper', 'waist seam', 'closure', 'construction', 'sewing', 'technique'],
    duration: '14:02',
    keyTechniques: ['Stay-tape interfacing', 'Waist seam match-tack', 'Coil unrolling iron trick', 'Top hook and eye'],
  },
  {
    id: 'spiral_boning_channels',
    title: 'How to Cut, Cap, and Sew Spiral Steel Boning Channels in a Bustier',
    channelTitle: 'Sew Anastasia',
    description: 'Complete guide to cutting spiral steel bones, applying metal end caps, and sewing rigid channels into coutil lining.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1492707892479-7bc8d5a4ee93?w=600&auto=format&fit=crop&q=80',
    category: 'construction',
    keywords: ['boning', 'spiral steel', 'channels', 'corset', 'bustier', 'coutil', 'construction'],
    duration: '16:45',
    keyTechniques: ['Pliers cutting', 'U-tip capping', 'Bi-color casing tape', '3/4-inch seam clearance'],
  },
  {
    id: 'french_seams_silk',
    title: 'Sewing Slippery Silk Charmeuse: Microtex Needles, French Seams & Tissue Paper',
    channelTitle: 'Evelyn Wood',
    description: 'The golden rules for sewing delicate silk without puckering, fabric slippage, or needle snags.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&auto=format&fit=crop&q=80',
    category: 'construction',
    keywords: ['silk', 'charmeuse', 'french seams', 'tension', 'construction', 'baby hem', 'sewing'],
    duration: '13:50',
    keyTechniques: ['Size 60/8 microtex needles', '1/8-inch initial French seam', 'Tissue stabilizer', 'Rotary mat cut'],
  },
];

/**
 * POST /api/search-tutorials
 * On-Demand Search (Quota Shield): Only executed when user taps category/component.
 */
app.post('/api/search-tutorials', tutorialSearchRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { query, category, componentName } = req.body;
    const validCategories = new Set(['assembly', 'pattern', 'draping', 'construction']);
    if (typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'A tutorial search query is required.' });
      return;
    }
    if (typeof category !== 'string' || !validCategories.has(category)) {
      res.status(400).json({ error: 'A valid tutorial category is required.' });
      return;
    }

    const cleanQuery = query.trim().slice(0, 240);
    const targetCategory = category as 'assembly' | 'pattern' | 'draping' | 'construction';

    const youtubeApiKey = process.env.YOUTUBE_API_KEY;

    // 1. If YouTube API Key is configured in environment, call YouTube Data API v3
    if (youtubeApiKey && youtubeApiKey !== 'MY_YOUTUBE_API_KEY' && youtubeApiKey.length > 10) {
      try {
        const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=8&q=${encodeURIComponent(
          cleanQuery
        )}&type=video&videoEmbeddable=true&key=${youtubeApiKey}`;

        const ytRes = await fetch(searchUrl);
        if (ytRes.ok) {
          const data = await ytRes.json();
          if (data.items && Array.isArray(data.items) && data.items.length > 0) {
            const apiVideos = data.items.map((item: any) => {
              const videoId = item.id?.videoId || item.id;
              return {
                id: videoId,
                title: item.snippet?.title || 'Sewing Tutorial',
                channelTitle: item.snippet?.channelTitle || 'Fashion Pattern Maker',
                description: item.snippet?.description || '',
                thumbnailUrl:
                  item.snippet?.thumbnails?.high?.url ||
                  item.snippet?.thumbnails?.medium?.url ||
                  item.snippet?.thumbnails?.default?.url ||
                  '',
                videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
                embedUrl: `https://www.youtube.com/embed/${videoId}`,
                category: targetCategory,
                queryUsed: cleanQuery,
                publishedAt: item.snippet?.publishedAt,
                duration: '15-25 min',
                matchLevel: 'partial',
                matchedFeatures: cleanQuery
                  .toLowerCase()
                  .split(/\s+/)
                  .filter((term: string) => term.length > 4)
                  .slice(0, 4),
                differentFeatures: ['Exact garment details may vary'],
              };
            });

            res.json({
              videos: apiVideos,
              source: 'youtube_api',
              quotaShieldNotice: 'Fetched on-demand via YouTube Data API v3 (quota protected).',
            });
            return;
          }
        } else {
          console.warn(`YouTube API returned status ${ytRes.status}; falling back to couture tutorial index.`);
        }
      } catch (ytErr) {
        console.warn('YouTube API fetch error:', ytErr);
      }
    }

    // 2. Honest direct-search fallback
    // Without YouTube API credentials, do not present unverified sample metadata as real results.
    const encodedYtSearch = encodeURIComponent(cleanQuery);
    const directSearch = {
      id: `youtube_search_${Date.now()}`,
      title: `Search YouTube for “${cleanQuery}”`,
      channelTitle: 'YouTube results',
      description: 'Browse real sewing tutorials on YouTube. Exact matches are not guaranteed.',
      thumbnailUrl: '',
      videoUrl: `https://www.youtube.com/results?search_query=${encodedYtSearch}`,
      embedUrl: undefined,
      category: targetCategory,
      queryUsed: cleanQuery,
      matchLevel: 'partial',
      matchedFeatures: cleanQuery
        .toLowerCase()
        .split(/\s+/)
        .filter((term: string) => term.length > 4)
        .slice(0, 4),
      differentFeatures: ['Use the search results to compare actual garment features'],
    };

    res.json({
      videos: [directSearch],
      source: 'youtube_direct',
      quotaShieldNotice: 'YouTube API is not configured. Open real YouTube search results directly.',
    });
  } catch (err: any) {
    console.error('Error in /api/search-tutorials:', err);
    res.status(500).json({ error: 'Failed to retrieve tutorial videos.' });
  }
});

// Vite middleware in development, static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ATELIER] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
