import express, { Request, Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { rateLimit } from 'express-rate-limit';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Cloud Run and reverse proxies forward client IPs via X-Forwarded-For
app.set('trust proxy', 1);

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
  20,
  'Too many garment analyses in a short period. Please wait a few minutes and try again.',
);
const tutorialSearchRateLimiter = createApiRateLimiter(
  30,
  'Too many tutorial searches. Please try again in 15 minutes.',
);

// Set payload limit to handle up to 3 compressed images smoothly
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

const GEMINI_VISION_MODELS = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const;
const GEMINI_ATTEMPT_TIMEOUT_MS = 18_000;
const GEMINI_TOTAL_TIMEOUT_MS = 40_000;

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
        timeout: GEMINI_ATTEMPT_TIMEOUT_MS,
        retryOptions: {
          attempts: 2,
          initialDelay: 0.5,
          maxDelay: 1.5,
        },
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

const categoryQuerySchema = {
  type: Type.OBJECT,
  properties: {
    academic: { type: Type.STRING },
    creator: { type: Type.STRING },
    summary: { type: Type.STRING },
  },
  required: ['academic', 'creator', 'summary'],
};

const garmentAnalysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    garmentType: { type: Type.STRING },
    silhouette: { type: Type.STRING },
    imageTypeDetected: {
      type: Type.STRING,
      enum: ['croquis_sketch', 'technical_flat', 'garment_photo', 'runway_shot'],
    },
    isSketch: { type: Type.BOOLEAN },
    sketchSafeguardNotes: { type: Type.STRING },
    closureRecommendations: {
      type: Type.OBJECT,
      properties: {
        recommendedType: { type: Type.STRING },
        placement: { type: Type.STRING },
        reasoning: { type: Type.STRING },
      },
      required: ['recommendedType', 'placement', 'reasoning'],
    },
    foundationRecommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          reason: { type: Type.STRING },
          recommendedMaterials: { type: Type.STRING },
          urgency: { type: Type.STRING, enum: ['essential', 'recommended', 'optional'] },
          patternDraftingTip: { type: Type.STRING },
        },
        required: ['id', 'title', 'reason', 'recommendedMaterials', 'urgency', 'patternDraftingTip'],
      },
    },
    components: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [
              'bodice_neckline',
              'sleeves',
              'waist_fit',
              'skirt_silhouette',
              'closures',
              'hem_finishes',
              'drapes_pleats',
              'foundation',
            ],
          },
          description: { type: Type.STRING },
          academicQuery: { type: Type.STRING },
          creatorQuery: { type: Type.STRING },
          fabricBehaviorAdvice: { type: Type.STRING },
          skillLevel: {
            type: Type.STRING,
            enum: ['Beginner', 'Intermediate', 'Advanced', 'Couture Master'],
          },
          detectedSeamsOrDetails: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'id',
          'name',
          'category',
          'description',
          'academicQuery',
          'creatorQuery',
          'fabricBehaviorAdvice',
          'skillLevel',
          'detectedSeamsOrDetails',
        ],
      },
    },
    categoriesQueries: {
      type: Type.OBJECT,
      properties: {
        assembly: categoryQuerySchema,
        pattern: categoryQuerySchema,
        draping: categoryQuerySchema,
        construction: categoryQuerySchema,
      },
      required: ['assembly', 'pattern', 'draping', 'construction'],
    },
    styleTags: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendedFabrics: { type: Type.ARRAY, items: { type: Type.STRING } },
    estimatedDifficulty: {
      type: Type.STRING,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Couture'],
    },
    summaryObservations: { type: Type.STRING },
  },
  required: [
    'garmentType',
    'silhouette',
    'imageTypeDetected',
    'isSketch',
    'closureRecommendations',
    'foundationRecommendations',
    'components',
    'categoriesQueries',
    'styleTags',
    'recommendedFabrics',
    'estimatedDifficulty',
    'summaryObservations',
  ],
};

function isRetryableModelError(err: any): boolean {
  const status = Number(err?.status || err?.code) || 0;
  const msg = typeof err?.message === 'string' ? err.message : '';
  return (
    status === 503 ||
    status === 500 ||
    status === 502 ||
    status === 504 ||
    status === 404 ||
    err?.name === 'AbortError' ||
    /UNAVAILABLE|DEADLINE_EXCEEDED|INTERNAL|NOT_FOUND|timeout|high demand/i.test(msg)
  );
}

function getValidYouTubeApiKey(): string | null {
  const key = (process.env.YOUTUBE_API_KEY || '').trim();
  if (!key || key === 'MY_YOUTUBE_API_KEY' || key === 'YOUR_YOUTUBE_API_KEY' || key.length < 15) {
    return null;
  }
  return key;
}

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasYouTubeKey: Boolean(getValidYouTubeApiKey()),
  });
});

/**
 * POST /api/analyze-garment
 * Multimodal AI Vision deconstruction for fashion designers & pattern makers.
 */
app.post('/api/analyze-garment', analyzeRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const startedAt = Date.now();
  const routeController = new AbortController();
  const totalTimeoutId = setTimeout(
    () => routeController.abort(new Error('GEMINI_TIMEOUT')),
    GEMINI_TOTAL_TIMEOUT_MS,
  );

  const handleClientClose = () => {
    if (!res.writableEnded) {
      routeController.abort(new Error('CLIENT_DISCONNECTED'));
    }
  };
  req.on('close', handleClientClose);

  try {
    const { images, fabricNotes, textDescription, clarifications } = req.body ?? {};
    const hasTextDescription = typeof textDescription === 'string' && textDescription.trim().length > 0;
    const hasImagesArray = Array.isArray(images) && images.length > 0;
    const clarificationList: Array<{ question: string; answer: string }> = Array.isArray(clarifications)
      ? clarifications
          .filter(
            (item: any) =>
              item &&
              typeof item.question === 'string' &&
              typeof item.answer === 'string' &&
              item.answer.trim().length > 0,
          )
          .slice(0, 6)
          .map((item: { question: string; answer: string }) => ({
            question: item.question.trim().slice(0, 140),
            answer: item.answer.trim().slice(0, 140),
          }))
      : [];

    if (!hasImagesArray && !hasTextDescription) {
      res.status(400).json({ error: 'Provide at least one garment image or a garment description.' });
      return;
    }

    const ai = getGemini();

    const contentParts: Array<
      | { inlineData: { mimeType: string; data: string } }
      | { text: string }
    > = [];

    const allowedMimeTypes = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/heic',
      'image/heif',
    ]);
    let validImageCount = 0;

    if (hasImagesArray) {
      images.slice(0, 3).forEach((img: { dataUrl?: string; data?: string; mimeType?: string }) => {
        let base64Data = typeof img?.data === 'string' ? img.data : '';
        let mimeType = typeof img?.mimeType === 'string' ? img.mimeType.toLowerCase() : 'image/jpeg';

        if (typeof img?.dataUrl === 'string' && img.dataUrl.includes(',')) {
          const commaIndex = img.dataUrl.indexOf(',');
          const header = img.dataUrl.slice(0, commaIndex);
          const payload = img.dataUrl.slice(commaIndex + 1);
          const mimeMatch = header.match(/data:([^;]+);/i);
          if (mimeMatch) mimeType = mimeMatch[1].toLowerCase();
          if (header.toLowerCase().includes('base64')) {
            base64Data = payload;
          } else {
            base64Data = '';
          }
        }

        if (mimeType === 'image/jpg') {
          mimeType = 'image/jpeg';
        }

        const sanitizedBase64 = base64Data.replace(/\s+/g, '');
        if (
          sanitizedBase64 &&
          allowedMimeTypes.has(mimeType) &&
          sanitizedBase64.length <= 12_000_000 &&
          /^[A-Za-z0-9+/]*={0,2}$/.test(sanitizedBase64)
        ) {
          contentParts.push({
            inlineData: {
              mimeType,
              data: sanitizedBase64,
            },
          });
          validImageCount += 1;
        }
      });
    }

    if (hasImagesArray && validImageCount === 0 && !hasTextDescription) {
      res.status(400).json({
        error: 'The uploaded image format could not be read. Please use a JPG, PNG, or WebP photo.',
      });
      return;
    }

    if (hasTextDescription) {
      contentParts.push({
        text: `USER NOTES / DESCRIPTION:\n"${textDescription.trim().slice(0, 2000)}"`,
      });
    }

    const clarificationBlock =
      clarificationList.length > 0
        ? `\nUSER CLARIFICATIONS (PRIORITIZE THESE IN YOUR SEARCH QUERIES):\n${clarificationList
            .map((c) => `- ${c.question}: ${c.answer}`)
            .join('\n')}\n`
        : '';

    const promptText = `You are a master pattern maker and sewing technologist.
Analyze the provided garment photo(s) and/or description accurately.

FABRIC OR USER CONTEXT:
"${typeof fabricNotes === 'string' && fabricNotes.trim() ? fabricNotes.trim().slice(0, 500) : 'Infer from the visible garment.'}"
${clarificationBlock}
INSTRUCTIONS:
1. Identify the exact garment visible (do NOT assume it is a dress if it is a top, skirt, blouse, jacket, pants, etc.).
2. Break the garment into 3-5 key construction components (bodice/neckline, sleeves, waist/fit, skirt/lower silhouette, closures, hems, or pleats/gathers).
3. For each of the 4 tutorial categories (assembly, pattern, draping, construction), generate concise, accurate YouTube search phrases tailored specifically to the garment visible and any user clarifications (for example, if the user asked to focus on sleeves, focus the queries on that exact sleeve construction):
   - creator: natural everyday YouTube search phrase (e.g., "puff sleeve linen blouse sewing tutorial", "gathered midi skirt sewing tutorial")
   - academic: formal pattern drafting / technical sewing search phrase
   - summary: one short plain-language sentence explaining what to look for.
4. Keep descriptions concise and practical.`;

    contentParts.push({ text: promptText });

    let responseText = '';
    let usedModel = '';
    let lastError: unknown = null;

    for (const model of GEMINI_VISION_MODELS) {
      if (routeController.signal.aborted) break;

      const attemptController = new AbortController();
      const attemptTimeout = setTimeout(
        () => attemptController.abort(new Error('GEMINI_ATTEMPT_TIMEOUT')),
        GEMINI_ATTEMPT_TIMEOUT_MS,
      );
      const onRouteAbort = () => attemptController.abort(routeController.signal.reason);
      routeController.signal.addEventListener('abort', onRouteAbort, { once: true });

      const attemptStart = Date.now();
      try {
        console.log(
          `[ATELIER] /api/analyze-garment attempt: model=${model}, images=${validImageCount}, hasText=${hasTextDescription}`,
        );

        const response = await ai.models.generateContent({
          model,
          contents: {
            parts: contentParts,
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: garmentAnalysisResponseSchema,
            thinkingConfig:
              model === 'gemini-4-hydrogen'
                ? { thinkingLevel: ThinkingLevel.LOW }
                : { thinkingLevel: ThinkingLevel.MINIMAL },
            abortSignal: attemptController.signal,
          },
        });

        const text = (response.text || '').trim();
        if (!text) {
          throw new Error('The vision model returned an empty response.');
        }

        responseText = text;
        usedModel = model;
        console.log(
          `[ATELIER] /api/analyze-garment model=${model} responded in ${Date.now() - attemptStart}ms`,
        );
        break;
      } catch (modelErr: any) {
        lastError = modelErr;
        const modelStatus = Number(modelErr?.status || modelErr?.code) || 500;
        console.warn(
          `[ATELIER] /api/analyze-garment model=${model} failed in ${Date.now() - attemptStart}ms (status=${modelStatus}):`,
          modelErr?.message || String(modelErr),
        );

        // Fail fast on non-retryable client/auth/quota errors
        if (!isRetryableModelError(modelErr)) {
          throw modelErr;
        }
      } finally {
        clearTimeout(attemptTimeout);
        routeController.signal.removeEventListener('abort', onRouteAbort);
      }
    }

    if (!responseText) {
      throw lastError || new Error('Garment image analysis could not be completed.');
    }

    let analysis;
    try {
      analysis = JSON.parse(responseText);
    } catch {
      const cleaned = responseText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      analysis = JSON.parse(cleaned);
    }

    console.log(
      `[ATELIER] /api/analyze-garment success via ${usedModel} in ${Date.now() - startedAt}ms: garmentType="${analysis.garmentType || 'unknown'}"`,
    );

    res.json(analysis);
  } catch (err: any) {
    const elapsedMs = Date.now() - startedAt;
    const rawMessage = typeof err?.message === 'string' ? err.message : String(err || 'Unknown error');
    const statusCode = Number(err?.status || err?.code) || 500;

    console.error(
      `[ATELIER] /api/analyze-garment failed in ${elapsedMs}ms (status=${statusCode}):`,
      rawMessage,
    );

    if (res.writableEnded) return;

    if (
      routeController.signal.aborted &&
      (routeController.signal.reason as Error | undefined)?.message === 'CLIENT_DISCONNECTED'
    ) {
      return;
    }

    if (
      statusCode === 503 ||
      rawMessage.includes('UNAVAILABLE') ||
      rawMessage.toLowerCase().includes('high demand')
    ) {
      res.status(503).json({
        error: 'Gemini vision is temporarily busy due to high demand. Your photo is still attached—please try again in a moment.',
      });
      return;
    }

    if (
      err?.name === 'AbortError' ||
      rawMessage.includes('GEMINI_TIMEOUT') ||
      rawMessage.includes('GEMINI_ATTEMPT_TIMEOUT') ||
      rawMessage.toLowerCase().includes('timeout')
    ) {
      res.status(504).json({
        error: 'Garment image analysis timed out. Your photo is still attached—please try again.',
      });
      return;
    }

    if (
      statusCode === 401 ||
      statusCode === 403 ||
      rawMessage.includes('API_KEY_INVALID') ||
      rawMessage.includes('PERMISSION_DENIED') ||
      rawMessage.includes('GEMINI_API_KEY')
    ) {
      res.status(502).json({
        error: 'Image analysis could not authenticate with Gemini. Check your API key in Settings > Secrets.',
      });
      return;
    }

    if (statusCode === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Gemini API rate limit or quota was reached. Please wait a moment and try again.',
      });
      return;
    }

    if (statusCode === 404 || rawMessage.includes('NOT_FOUND')) {
      res.status(502).json({
        error: 'The configured Gemini vision model is currently unavailable. Please try again.',
      });
      return;
    }

    if (statusCode === 400 || rawMessage.includes('INVALID_ARGUMENT')) {
      res.status(400).json({
        error: 'The uploaded garment image could not be processed. Try another JPG, PNG, or WebP photo.',
      });
      return;
    }

    res.status(500).json({
      error: 'Garment image analysis failed. Please try again.',
    });
  } finally {
    clearTimeout(totalTimeoutId);
    req.off('close', handleClientClose);
  }
});

const SEWING_INTENT_REGEX =
  /\b(sew|sewing|pattern|draft|drafting|drap|draping|tutorial|diy|how to make|tailor|stitch|hem|zipper|corset|sloper|bodice)\b/i;

const CATEGORY_SUFFIX: Record<'assembly' | 'pattern' | 'draping' | 'construction', string> = {
  assembly: 'sewing tutorial',
  pattern: 'pattern drafting tutorial',
  draping: 'draping tutorial',
  construction: 'sewing steps tutorial',
};

const TRAILING_CATEGORY_SUFFIX_REGEX =
  /\s+(?:pattern\s+drafting\s+tutorial|draping\s+tutorial|sewing\s+steps\s+tutorial|beginner\s+sewing\s+tutorial|sewing\s+tutorial)$/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'how', 'make', 'sew', 'sewing', 'tutorial',
  'pattern', 'drafting', 'draping', 'steps', 'diy', 'beginner', 'friendly',
  'video', 'guide', 'from', 'scratch', 'full', 'step', 'that', 'this',
  'easy', 'simple', 'quick', 'learn', 'watch', 'free',
]);

const GARMENT_FAMILIES: Array<{ id: string; pattern: RegExp }> = [
  { id: 'skirt', pattern: /\bskirts?\b/i },
  // Exclude "dress form" (mannequin) so draping tutorials for non-dress garments are not misclassified as dresses
  { id: 'dress', pattern: /\b(dress|dresses|gown|gowns|sundress|sundresses)\b(?!\s+form\b)/i },
  { id: 'pants', pattern: /\b(pants|trousers|shorts|jeans|culottes|leggings)\b/i },
  { id: 'top', pattern: /\b(top|tops|blouse|blouses|shirt|shirts|camisole|bodysuit|tank)\b/i },
  { id: 'jacket', pattern: /\b(jacket|jackets|coat|coats|blazer|blazers|cardigan|cape)\b/i },
  { id: 'jumpsuit', pattern: /\b(jumpsuit|jumpsuits|romper|rompers|overalls)\b/i },
  { id: 'corset', pattern: /\b(corsets?|bustiers?)\b/i },
];

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_match, dec) => String.fromCharCode(Number(dec)));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTermWithBoundary(text: string, term: string): boolean {
  const escaped = escapeRegExp(term);
  // Match whole word or simple plural/singular form without false substring hits (e.g. "skirt" != "skirted")
  const singular = escaped.endsWith('s') && escaped.length > 4 ? escaped.slice(0, -1) : escaped;
  const regex = new RegExp(`\\b(${escaped}|${singular}(?:e?s)?)\\b`, 'i');
  return regex.test(text);
}

function detectGarmentFamilies(text: string): string[] {
  return GARMENT_FAMILIES.filter((family) => family.pattern.test(text)).map((family) => family.id);
}

function buildEffectiveTutorialQuery(
  cleanQuery: string,
  category: 'assembly' | 'pattern' | 'draping' | 'construction',
): string {
  const normalized = cleanQuery.trim().replace(/\s+/g, ' ');
  const strippedBase = normalized.replace(TRAILING_CATEGORY_SUFFIX_REGEX, '').trim();
  const hasExplicitCategorySuffix = strippedBase.length > 0 && strippedBase !== normalized;

  // If the query already ended with one of Atelier's category suffixes (e.g., from a previous tab
  // or clarification), swap cleanly to the active category suffix instead of stacking suffixes.
  if (hasExplicitCategorySuffix) {
    return `${strippedBase} ${CATEGORY_SUFFIX[category]}`.trim();
  }

  // If the user hasn't included any sewing/tutorial keyword (e.g., "pencil skirt"),
  // append a sewing suffix matching the selected category so YouTube returns sewing tutorials
  // for that exact garment rather than unrelated styling/outfit videos.
  if (!SEWING_INTENT_REGEX.test(normalized)) {
    return `${normalized} ${CATEGORY_SUFFIX[category]}`.trim();
  }

  const lower = normalized.toLowerCase();
  if (category === 'pattern' && !/\b(pattern|draft|drafting|sloper)\b/i.test(lower)) {
    return `${normalized} pattern drafting`.trim();
  }
  if (category === 'draping' && !/\b(drap|draping|dress form|mannequin)\b/i.test(lower)) {
    return `${normalized} draping`.trim();
  }

  return normalized;
}

function extractCoreGarmentTerms(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length >= 3 && !STOP_WORDS.has(word)),
    ),
  );
}

function parseIso8601Duration(isoDuration: unknown): { seconds: number; formatted: string } | null {
  if (typeof isoDuration !== 'string' || !isoDuration) return null;
  const match = isoDuration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return null;

  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return null;

  const paddedSeconds = String(seconds).padStart(2, '0');
  const formatted =
    hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${paddedSeconds}`
      : `${minutes}:${paddedSeconds}`;

  return { seconds: totalSeconds, formatted };
}

async function fetchYouTubeMetadata(
  videoIds: string[],
  channelIds: string[],
  youtubeApiKey: string,
): Promise<{
  videoDetails: Map<string, { duration?: string; durationSeconds?: number; viewCount?: number }>;
  channelDetails: Map<string, { subscriberCount?: number }>;
}> {
  const videoDetails = new Map<string, { duration?: string; durationSeconds?: number; viewCount?: number }>();
  const channelDetails = new Map<string, { subscriberCount?: number }>();

  const uniqueVideoIds = Array.from(new Set(videoIds.filter(Boolean))).slice(0, 15);
  const uniqueChannelIds = Array.from(new Set(channelIds.filter(Boolean))).slice(0, 15);

  const requests: Promise<void>[] = [];

  if (uniqueVideoIds.length > 0) {
    const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${encodeURIComponent(
      uniqueVideoIds.join(','),
    )}&key=${encodeURIComponent(youtubeApiKey)}`;

    requests.push(
      fetch(videosUrl, { signal: AbortSignal.timeout(8_000) })
        .then(async (resp) => {
          if (!resp.ok) return;
          const payload = await resp.json();
          if (!Array.isArray(payload.items)) return;
          for (const item of payload.items) {
            const id = typeof item?.id === 'string' ? item.id : '';
            if (!id) continue;
            const parsedDuration = parseIso8601Duration(item?.contentDetails?.duration);
            const rawViews = Number(item?.statistics?.viewCount);
            videoDetails.set(id, {
              duration: parsedDuration?.formatted,
              durationSeconds: parsedDuration?.seconds,
              viewCount: Number.isFinite(rawViews) && rawViews >= 0 ? rawViews : undefined,
            });
          }
        })
        .catch((err) => {
          console.warn('YouTube video metadata enrichment failed:', err);
        }),
    );
  }

  if (uniqueChannelIds.length > 0) {
    const channelsUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(
      uniqueChannelIds.join(','),
    )}&key=${encodeURIComponent(youtubeApiKey)}`;

    requests.push(
      fetch(channelsUrl, { signal: AbortSignal.timeout(8_000) })
        .then(async (resp) => {
          if (!resp.ok) return;
          const payload = await resp.json();
          if (!Array.isArray(payload.items)) return;
          for (const item of payload.items) {
            const id = typeof item?.id === 'string' ? item.id : '';
            if (!id) continue;
            const hidden = Boolean(item?.statistics?.hiddenSubscriberCount);
            const rawSubs = Number(item?.statistics?.subscriberCount);
            if (!hidden && Number.isFinite(rawSubs) && rawSubs >= 0) {
              channelDetails.set(id, { subscriberCount: rawSubs });
            }
          }
        })
        .catch((err) => {
          console.warn('YouTube channel metadata enrichment failed:', err);
        }),
    );
  }

  await Promise.allSettled(requests);
  return { videoDetails, channelDetails };
}

/**
 * POST /api/search-tutorials
 * On-Demand Search (Quota Shield): Executed when user submits a search or switches tutorial type.
 */
app.post('/api/search-tutorials', tutorialSearchRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { query, category } = req.body ?? {};
    const validCategories = new Set(['assembly', 'pattern', 'draping', 'construction']);
    if (typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'A tutorial search query is required.' });
      return;
    }
    if (typeof category !== 'string' || !validCategories.has(category)) {
      res.status(400).json({ error: 'A valid tutorial category is required.' });
      return;
    }

    const cleanQuery = query.trim().replace(/\s+/g, ' ').slice(0, 240);
    const targetCategory = category as 'assembly' | 'pattern' | 'draping' | 'construction';
    const effectiveQuery = buildEffectiveTutorialQuery(cleanQuery, targetCategory);
    const coreTerms = extractCoreGarmentTerms(cleanQuery);
    const requestedFamilies = detectGarmentFamilies(cleanQuery);

    const youtubeApiKey = getValidYouTubeApiKey();

    // 1. If a valid YouTube API Key is configured in environment, call YouTube Data API v3
    if (youtubeApiKey) {
      try {
        const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=15&q=${encodeURIComponent(
          effectiveQuery,
        )}&type=video&videoEmbeddable=true&relevanceLanguage=en&key=${encodeURIComponent(youtubeApiKey)}`;

        const ytRes = await fetch(searchUrl, { signal: AbortSignal.timeout(12_000) });
        if (ytRes.ok) {
          const data = await ytRes.json();
          if (data.items && Array.isArray(data.items) && data.items.length > 0) {
            const relevantEntries = data.items
              .map((item: any) => {
                const videoId = String(item.id?.videoId || item.id || '');
                const channelId = String(item.snippet?.channelId || '');
                const title = decodeHtmlEntities(String(item.snippet?.title || ''));
                const description = decodeHtmlEntities(String(item.snippet?.description || ''));
                const channelTitle = decodeHtmlEntities(String(item.snippet?.channelTitle || 'Sewing Creator'));
                const haystack = `${title} ${description}`;

                const titleMatchedTerms = coreTerms.filter((term) => matchesTermWithBoundary(title, term));
                const matchedTerms = coreTerms.filter((term) => matchesTermWithBoundary(haystack, term));
                const titleFamilies = detectGarmentFamilies(title);
                const haystackFamilies = detectGarmentFamilies(haystack);

                const matchesRequestedFamily =
                  requestedFamilies.length === 0 ||
                  requestedFamilies.some((family) => haystackFamilies.includes(family));
                const titleMatchesRequestedFamily =
                  requestedFamilies.length === 0 ||
                  requestedFamilies.some((family) => titleFamilies.includes(family));
                const hasConflictingTitleFamily =
                  requestedFamilies.length > 0 &&
                  titleFamilies.some((family) => !requestedFamilies.includes(family));

                // Reject videos that don't match the requested primary garment type (e.g., "pencil dress" for "pencil skirt")
                // or whose title is primarily a different garment type (e.g., "dress" when user searched "pencil skirt").
                const isRelevant =
                  Boolean(videoId) &&
                  matchesRequestedFamily &&
                  !(hasConflictingTitleFamily && !titleMatchesRequestedFamily) &&
                  (coreTerms.length === 0 || matchedTerms.length > 0);

                const hasSewingRelevance = SEWING_INTENT_REGEX.test(haystack);
                const score =
                  titleMatchedTerms.length * 4 +
                  matchedTerms.length * 2 +
                  (titleMatchesRequestedFamily ? 5 : 0) +
                  (hasSewingRelevance ? 2 : 0) -
                  (hasConflictingTitleFamily ? 6 : 0);

                return {
                  isRelevant,
                  score,
                  videoId,
                  channelId,
                  video: {
                    id: videoId,
                    title: title || 'Sewing Tutorial',
                    channelTitle,
                    description,
                    thumbnailUrl:
                      item.snippet?.thumbnails?.high?.url ||
                      item.snippet?.thumbnails?.medium?.url ||
                      item.snippet?.thumbnails?.default?.url ||
                      '',
                    videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
                    embedUrl: `https://www.youtube.com/embed/${videoId}`,
                    category: targetCategory,
                    queryUsed: effectiveQuery,
                    publishedAt: item.snippet?.publishedAt,
                    matchLevel:
                      matchedTerms.length >= Math.min(2, coreTerms.length) && titleMatchesRequestedFamily
                        ? 'exact'
                        : 'partial',
                    matchedFeatures: matchedTerms.slice(0, 4),
                    differentFeatures:
                      matchedTerms.length < coreTerms.length
                        ? ['Exact garment details may vary']
                        : undefined,
                  },
                };
              })
              .filter((entry: { isRelevant: boolean }) => entry.isRelevant)
              .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
              .slice(0, 12);

            const { videoDetails, channelDetails } = await fetchYouTubeMetadata(
              relevantEntries.map((entry: { videoId: string }) => entry.videoId),
              relevantEntries.map((entry: { channelId: string }) => entry.channelId),
              youtubeApiKey,
            );

            const scoredVideos = relevantEntries.map(
              (entry: { videoId: string; channelId: string; video: Record<string, unknown> }) => {
                const vMeta = videoDetails.get(entry.videoId);
                const cMeta = channelDetails.get(entry.channelId);
                return {
                  ...entry.video,
                  duration: vMeta?.duration,
                  durationSeconds: vMeta?.durationSeconds,
                  viewCount: vMeta?.viewCount,
                  channelSubscriberCount: cMeta?.subscriberCount,
                };
              },
            );

            console.log(
              `[ATELIER] /api/search-tutorials query="${cleanQuery}" category="${targetCategory}" effectiveQuery="${effectiveQuery}" source=youtube_api count=${scoredVideos.length}`,
            );

            res.json({
              videos: scoredVideos,
              source: 'youtube_api',
              queryUsed: effectiveQuery,
            });
            return;
          }

          console.log(
            `[ATELIER] /api/search-tutorials query="${cleanQuery}" category="${targetCategory}" effectiveQuery="${effectiveQuery}" source=youtube_api count=0`,
          );

          // YouTube API responded cleanly with 0 matching videos
          res.json({
            videos: [],
            source: 'youtube_api',
            queryUsed: effectiveQuery,
          });
          return;
        } else {
          console.warn(`YouTube API returned status ${ytRes.status}; falling back to direct YouTube search link.`);
        }
      } catch (ytErr) {
        console.warn('YouTube API fetch error:', ytErr);
      }
    }

    // 2. Honest direct-search fallback
    // Without YouTube API credentials, link directly to YouTube search for the exact garment tutorial query.
    const encodedYtSearch = encodeURIComponent(effectiveQuery);
    const directSearch = {
      id: `youtube_search_${Date.now()}`,
      title: `Search YouTube for “${effectiveQuery}”`,
      channelTitle: 'YouTube results',
      description: `Open YouTube sewing tutorial results matching “${effectiveQuery}”.`,
      thumbnailUrl: '',
      videoUrl: `https://www.youtube.com/results?search_query=${encodedYtSearch}`,
      embedUrl: undefined,
      category: targetCategory,
      queryUsed: effectiveQuery,
      matchLevel: 'partial',
      matchedFeatures: coreTerms.slice(0, 4),
      differentFeatures: ['Compare videos on YouTube to pick the closest match'],
    };

    console.log(
      `[ATELIER] /api/search-tutorials query="${cleanQuery}" category="${targetCategory}" effectiveQuery="${effectiveQuery}" source=youtube_direct count=1`,
    );

    res.json({
      videos: [directSearch],
      source: 'youtube_direct',
      queryUsed: effectiveQuery,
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
