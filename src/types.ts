export type StudyMode = 'char' | 'word' | 'cloze' | 'rewrite';

export type HintLevel = 'ghost' | 'first-letter' | 'hidden';

export type AppView = 'study' | 'import' | 'library' | 'mistakes';

export type GroupMode = 'sentence' | 'clause' | 'two';

export interface WordGloss {
  phrase: string;
  meaning: string;
}

export interface SentencePair {
  id: string;
  english: string;
  vietnamese: string;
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
  description?: string;
  createdAt: number;
  lastStudiedAt?: number;
  isBuiltin?: boolean;
  sentences: SentencePair[];
  vocabulary: VocabItem[];
}

export interface SentenceMastery {
  char?: boolean;
  word?: boolean;
  cloze?: boolean;
  rewrite?: boolean;
  attempts: number;
  mistakes: number;
}

export interface MistakeRecord {
  key: string; // `${lessonId}::${sentenceId}`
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
