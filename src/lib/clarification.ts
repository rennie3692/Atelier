import { TutorialCategory } from '../types';

export interface ClarificationOption {
  label: string;
  queryPhrase: string;
  category?: TutorialCategory;
}

export interface ClarificationQuestion {
  id: string;
  prompt: string;
  options: ClarificationOption[];
}

export interface ClarificationSelection {
  questionId: string;
  questionPrompt: string;
  label: string;
  queryPhrase: string;
  category?: TutorialCategory;
}

const TUTORIAL_TYPE_QUESTION: ClarificationQuestion = {
  id: 'tutorial_type',
  prompt: 'What kind of tutorial do you want?',
  options: [
    { label: 'Step-by-step sewing', queryPhrase: 'sewing tutorial', category: 'assembly' },
    { label: 'Make a pattern', queryPhrase: 'pattern drafting tutorial', category: 'pattern' },
    { label: 'Shape fabric / draping', queryPhrase: 'draping tutorial', category: 'draping' },
    { label: 'Beginner friendly', queryPhrase: 'beginner sewing tutorial', category: 'assembly' },
  ],
};

const IMAGE_FOCUS_QUESTION: ClarificationQuestion = {
  id: 'focus',
  prompt: 'Which part of this garment do you want to make?',
  options: [
    { label: 'Full garment', queryPhrase: 'full garment' },
    { label: 'Bodice & neckline', queryPhrase: 'bodice and neckline' },
    { label: 'Sleeves', queryPhrase: 'sleeves' },
    { label: 'Skirt / lower half', queryPhrase: 'skirt' },
  ],
};

interface GarmentClarificationRule {
  pattern: RegExp;
  styleAlreadySpecified: RegExp;
  styleQuestion: ClarificationQuestion;
  tutorialQuestion?: ClarificationQuestion;
}

const GARMENT_RULES: GarmentClarificationRule[] = [
  {
    pattern: /\b(dress|gown|sundress)\b/i,
    styleAlreadySpecified:
      /\b(wrap|gathered|bias|slip|puff|ruched|pleated|a-line|corset|tiered|smocked|shift|bodycon|sheath|halter|strapless|shirt dress|princess)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'What style of dress?',
      options: [
        { label: 'Wrap', queryPhrase: 'wrap' },
        { label: 'Gathered waist', queryPhrase: 'gathered waist' },
        { label: 'Bias cut slip', queryPhrase: 'bias cut slip' },
        { label: 'Puff sleeve', queryPhrase: 'puff sleeve' },
        { label: 'Ruched', queryPhrase: 'ruched' },
      ],
    },
  },
  {
    pattern: /\bskirt\b/i,
    styleAlreadySpecified:
      /\b(gathered|pleated|circle|wrap|a-line|pencil|tiered|bias|cargo|midi|maxi|mini|box pleat|knife pleat|elastic)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'What style of skirt?',
      options: [
        { label: 'Gathered', queryPhrase: 'gathered' },
        { label: 'Pleated', queryPhrase: 'pleated' },
        { label: 'Circle', queryPhrase: 'circle' },
        { label: 'Wrap', queryPhrase: 'wrap' },
        { label: 'A-line', queryPhrase: 'a-line' },
      ],
    },
  },
  {
    pattern: /\b(top|blouse|shirt)\b/i,
    styleAlreadySpecified:
      /\b(puff|wrap|button|peplum|camisole|cami|tank|halter|crop|corset|ruched|raglan|bishop|smocked|cowl)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'What style of top?',
      options: [
        { label: 'Puff sleeve', queryPhrase: 'puff sleeve' },
        { label: 'Wrap', queryPhrase: 'wrap' },
        { label: 'Button-up', queryPhrase: 'button up' },
        { label: 'Peplum', queryPhrase: 'peplum' },
        { label: 'Camisole', queryPhrase: 'camisole' },
      ],
    },
  },
  {
    pattern: /\bsleeves?\b/i,
    styleAlreadySpecified:
      /\b(puff|bishop|flutter|raglan|set-in|lantern|bell|cap|kimono|dolman|balloon|leg of mutton)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'Which sleeve style?',
      options: [
        { label: 'Puff', queryPhrase: 'puff' },
        { label: 'Bishop', queryPhrase: 'bishop' },
        { label: 'Flutter', queryPhrase: 'flutter' },
        { label: 'Raglan', queryPhrase: 'raglan' },
        { label: 'Set-in', queryPhrase: 'set-in' },
      ],
    },
    tutorialQuestion: {
      id: 'tutorial_type',
      prompt: 'What kind of tutorial do you want?',
      options: [
        { label: 'Step-by-step sewing', queryPhrase: 'sewing tutorial', category: 'construction' },
        { label: 'Make a pattern', queryPhrase: 'pattern drafting tutorial', category: 'pattern' },
        { label: 'Beginner friendly', queryPhrase: 'beginner sewing tutorial', category: 'construction' },
      ],
    },
  },
  {
    pattern: /\b(bodice|corset|bustier)\b/i,
    styleAlreadySpecified: /\b(sweetheart|princess|ruched|boned|wrap|halter|square|draped|shirred)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'Which bodice detail?',
      options: [
        { label: 'Sweetheart', queryPhrase: 'sweetheart' },
        { label: 'Princess seam', queryPhrase: 'princess seam' },
        { label: 'Ruched', queryPhrase: 'ruched' },
        { label: 'Boned corset', queryPhrase: 'boned corset' },
        { label: 'Wrap', queryPhrase: 'wrap' },
      ],
    },
  },
  {
    pattern: /\b(neckline|collar)\b/i,
    styleAlreadySpecified:
      /\b(sweetheart|square|v-neck|cowl|peter pan|mandarin|shawl|notched|boat|scoop|halter)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'Which neckline or collar?',
      options: [
        { label: 'Sweetheart', queryPhrase: 'sweetheart' },
        { label: 'Square', queryPhrase: 'square' },
        { label: 'V-neck', queryPhrase: 'v-neck' },
        { label: 'Cowl', queryPhrase: 'cowl' },
        { label: 'Peter Pan collar', queryPhrase: 'peter pan collar' },
      ],
    },
    tutorialQuestion: {
      id: 'tutorial_type',
      prompt: 'What kind of tutorial do you want?',
      options: [
        { label: 'Sewing & facing', queryPhrase: 'sewing tutorial', category: 'construction' },
        { label: 'Make a pattern', queryPhrase: 'pattern drafting tutorial', category: 'pattern' },
      ],
    },
  },
  {
    pattern: /\b(pants|trousers|shorts)\b/i,
    styleAlreadySpecified: /\b(wide|elastic|high waist|tailored|pleated|palazzo|cargo|flare|straight)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'What fit or style?',
      options: [
        { label: 'Wide-leg', queryPhrase: 'wide leg' },
        { label: 'Elastic waist', queryPhrase: 'elastic waist' },
        { label: 'High-waisted', queryPhrase: 'high waisted' },
        { label: 'Tailored', queryPhrase: 'tailored' },
      ],
    },
  },
  {
    pattern: /\b(jacket|coat|blazer)\b/i,
    styleAlreadySpecified: /\b(chore|tailored|cropped|wrap|trench|bomber|quilted|unlined|double breasted)\b/i,
    styleQuestion: {
      id: 'style',
      prompt: 'What style of outerwear?',
      options: [
        { label: 'Unlined chore jacket', queryPhrase: 'unlined chore' },
        { label: 'Tailored blazer', queryPhrase: 'tailored blazer' },
        { label: 'Cropped jacket', queryPhrase: 'cropped' },
        { label: 'Wrap coat', queryPhrase: 'wrap' },
      ],
    },
  },
];

const TUTORIAL_INTENT_SPECIFIED = /\b(tutorial|pattern|draft|drafting|drap|draping|beginner|step by step|step-by-step|facing|lining)\b/i;

/**
 * Returns concise inline clarifying questions whenever the user's photo or
 * description is missing useful style/focus/tutorial details.
 * Returns an empty array when the description is already complete and specific.
 */
export function getClarificationQuestions(
  query: string,
  hasImages: boolean,
): ClarificationQuestion[] {
  const trimmed = query.trim();

  // When a garment image is attached, offer concise focus & tutorial-type questions
  if (hasImages) {
    const questions: ClarificationQuestion[] = [IMAGE_FOCUS_QUESTION];
    if (!TUTORIAL_INTENT_SPECIFIED.test(trimmed)) {
      questions.push(TUTORIAL_TYPE_QUESTION);
    }
    return questions;
  }

  if (trimmed.length < 3) return [];

  const hasTutorialIntent = TUTORIAL_INTENT_SPECIFIED.test(trimmed);

  for (const rule of GARMENT_RULES) {
    if (rule.pattern.test(trimmed)) {
      const questions: ClarificationQuestion[] = [];
      if (!rule.styleAlreadySpecified.test(trimmed)) {
        questions.push(rule.styleQuestion);
      }
      if (!hasTutorialIntent) {
        questions.push(rule.tutorialQuestion || TUTORIAL_TYPE_QUESTION);
      }
      return questions;
    }
  }

  // For other garment terms without a tutorial type yet, ask what kind of tutorial they want
  if (!hasTutorialIntent) {
    const wordCount = trimmed.split(/\s+/).length;
    if (wordCount <= 5) {
      return [TUTORIAL_TYPE_QUESTION];
    }
  }

  return [];
}

/**
 * Combines the user's base search description with any selected clarification answers
 * into a single clean, non-duplicated search phrase.
 */
export function buildClarifiedQuery(
  baseQuery: string,
  selections: Record<string, ClarificationSelection>,
): string {
  const trimmedBase = baseQuery.trim();
  const values: ClarificationSelection[] = Object.values(selections);
  if (values.length === 0) return trimmedBase;

  const lowerBase = trimmedBase.toLowerCase();
  const style = selections.style?.queryPhrase;
  const focus = selections.focus?.queryPhrase;
  const tutorialType = selections.tutorial_type?.queryPhrase;

  const parts: string[] = [];

  if (style && !lowerBase.includes(style.toLowerCase())) {
    parts.push(style);
  }

  if (trimmedBase) {
    parts.push(trimmedBase);
  }

  if (
    focus &&
    focus.toLowerCase() !== 'full garment' &&
    !parts.join(' ').toLowerCase().includes(focus.toLowerCase())
  ) {
    parts.push(focus);
  }

  if (tutorialType && !parts.join(' ').toLowerCase().includes(tutorialType.toLowerCase())) {
    parts.push(tutorialType);
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function getClarifiedCategory(
  selections: Record<string, ClarificationSelection>,
  fallback: TutorialCategory,
): TutorialCategory {
  const values: ClarificationSelection[] = Object.values(selections);
  for (const selection of values) {
    if (selection.category) {
      return selection.category;
    }
  }
  return fallback;
}
