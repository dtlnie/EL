export type StudyMode = 'word' | 'rewrite' | 'cloze';

export type LessonLanguage = 'en' | 'vi';

export type HintLevel = 'ghost' | 'first-letter' | 'hidden';

export type AppTab = 'typing' | 'formulas' | 'palace' | 'recall';

export type GroupMode = 'sentence' | 'clause' | 'two';

export interface WordGloss {
  phrase: string;
  meaning: string;
}

export interface SentencePair {
  id: string;
  english: string; // Target sentence to memorize (EN or VI depending on lesson.language)
  vietnamese: string; // Meaning cue (for EN) or summary keyword cue (for VI)
  glosses?: WordGloss[];
}

export interface VocabItem {
  term: string;
  meaning: string;
  note: string;
}

export interface Lesson {
  id: string;
  title: string;
  language?: LessonLanguage;
  description?: string;
  createdAt: number;
  lastStudiedAt?: number;
  isBuiltin?: boolean;
  sentences: SentencePair[];
  vocabulary: VocabItem[];
}

export interface SentenceMastery {
  word?: boolean;
  cloze?: boolean;
  rewrite?: boolean;
  attempts: number;
  mistakes: number;
}

export interface MistakeRecord {
  key: string;
  lessonId: string;
  lessonTitle: string;
  sentenceId: string;
  english: string;
  vietnamese: string;
  mode: StudyMode;
  wrongSample: string;
  count: number;
  lastAt: number;
}

export interface StudySettings {
  autoAdvance: boolean;
  strictPunctuation: boolean;
  strictRewriteReset: boolean;
  autoSpeakOnNext: boolean;
  speechRate: number;
  hintLevel: HintLevel;
  clozeRatio: 0.3 | 0.5 | 0.75;
}

export interface ExplainResult {
  structure: string;
  highlights: {phrase: string; meaning: string}[];
  tip: string;
}

export type FormulaSubject = 'math' | 'physics' | 'chemistry';

export interface FormulaItem {
  id: string;
  subject: FormulaSubject;
  topic: string;
  name: string;
  formula: string;
  tokens: string[];
  missingHint: string;
  missingAnswer: string;
  scenario: string;
  isBuiltin?: boolean;
}

export interface PalaceSlot {
  anchorId: string;
  text: string;
  cue?: string;
  hook?: string;
  recalled?: boolean;
}

export type PalaceTheme = 'bedroom' | 'living' | 'library';

export interface PalaceHouse {
  id: string;
  name: string;
  theme: PalaceTheme;
  slots: PalaceSlot[];
  isBuiltin?: boolean;
}

export interface RecallEvaluation {
  score: number;
  summary: string;
  matchedPoints: string[];
  missingPoints: string[];
  wrongPoints: string[];
}
