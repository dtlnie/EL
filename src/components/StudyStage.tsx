import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ExplainResult,
  HintLevel,
  Lesson,
  SentenceMastery,
  SentencePair,
  StudyMode,
  StudySettings,
} from '../types';
import {
  buildClozeTokens,
  buildGlossSegments,
  cleanCompare,
  getCharDiff,
  getFirstLetterHint,
  getWordDiff,
  normalizeQuotes,
  speakEnglish,
} from '../utils/text';
import type {GlossSegment} from '../utils/text';

interface StudyStageProps {
  lesson: Lesson;
  isReviewSession?: boolean;
  reviewTitle?: string;
  initialSentenceId?: string | null;
  mode: StudyMode;
  onModeChange: (mode: StudyMode) => void;
  settings: StudySettings;
  onUpdateSettings: (patch: Partial<StudySettings>) => void;
  masteryMap: Record<string, SentenceMastery>;
  onRecordSuccess: (lesson: Lesson, sentence: SentencePair, mode: StudyMode, hadMistake: boolean) => void;
  onRecordMistake: (
    lesson: Lesson,
    sentence: SentencePair,
    mode: StudyMode,
    wrongSample: string,
  ) => void;
  onExitReview?: () => void;
}

const MODES: {id: StudyMode; label: string; shortLabel: string}[] = [
  {id: 'char', label: '1. Ký tự', shortLabel: 'K'},
  {id: 'word', label: '2. Từng từ', shortLabel: 'T'},
  {id: 'cloze', label: '3. Điền từ', shortLabel: 'Đ'},
  {id: 'rewrite', label: '4. Viết lại', shortLabel: 'V'},
];

const NEXT_MODE: Record<StudyMode, StudyMode | null> = {
  char: 'word',
  word: 'cloze',
  cloze: 'rewrite',
  rewrite: null,
};

function runCompositorShake(el: HTMLElement | null) {
  if (!el || typeof el.animate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  el.animate(
    [
      {transform: 'translate3d(0, 0, 0)'},
      {transform: 'translate3d(-5px, 0, 0)'},
      {transform: 'translate3d(5px, 0, 0)'},
      {transform: 'translate3d(-3px, 0, 0)'},
      {transform: 'translate3d(2px, 0, 0)'},
      {transform: 'translate3d(0, 0, 0)'},
    ],
    {duration: 135, easing: 'cubic-bezier(0.16, 1, 0.3, 1)'},
  );
}

function triggerErrorPulse(el: HTMLElement | null) {
  runCompositorShake(el);
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(14);
    } catch {
      // ignore unsupported vibration API
    }
  }
}

interface SentenceRoadmapProps {
  lessonId: string;
  sentences: SentencePair[];
  activeIdx: number;
  completedIds: string[];
  masteryMap: Record<string, SentenceMastery>;
  onJump: (idx: number) => void;
}

const SentenceRoadmap = memo(function SentenceRoadmap({
  lessonId,
  sentences,
  activeIdx,
  completedIds,
  masteryMap,
  onJump,
}: SentenceRoadmapProps) {
  return (
    <div className="max-h-[300px] divide-y divide-line overflow-y-auto pr-1 lg:max-h-[340px]">
      {sentences.map((s, idx) => {
        const isActive = idx === activeIdx;
        const m = masteryMap[`${lessonId}::${s.id}`];
        const doneThisSession = completedIds.includes(s.id);
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onJump(idx)}
            className={`flex min-h-[42px] w-full items-center justify-between gap-3 px-2 py-2 text-left transition-colors ${
              isActive
                ? 'bg-accent-soft text-accent'
                : 'text-ink-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`font-mono text-xs tabular-nums ${
                  isActive
                    ? 'font-semibold text-accent'
                    : doneThisSession
                      ? 'font-semibold text-ok'
                      : 'text-ink-subtle'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="truncate text-xs leading-snug">{s.vietnamese}</span>
            </div>
            <div
              className="flex shrink-0 items-center gap-1 font-mono text-[10px]"
              title="Tiến độ 4 chế độ: Ký tự, Từng từ, Điền từ, Viết lại"
            >
              {MODES.map((md) => {
                const mastered = Boolean(m?.[md.id]);
                return (
                  <span
                    key={md.id}
                    className={`flex h-4 w-4 items-center justify-center rounded-[3px] ${
                      mastered
                        ? 'bg-ok-soft font-semibold text-ok'
                        : 'bg-surface-subtle text-slate-400'
                    }`}
                  >
                    {md.shortLabel}
                  </span>
                );
              })}
            </div>
          </button>
        );
      })}
    </div>
  );
});

interface RubyCharDisplayProps {
  segments: GlossSegment[];
  target: string;
  charTypedLen: number;
  charGuideText: string;
  hintLevel: HintLevel;
  peekActive: boolean;
  completedCurr: boolean;
  showGloss: boolean;
}

const RubyCharDisplay = memo(function RubyCharDisplay({
  segments,
  target,
  charTypedLen,
  charGuideText,
  hintLevel,
  peekActive,
  completedCurr,
  showGloss,
}: RubyCharDisplayProps) {
  return (
    <div className="flex flex-wrap items-end gap-y-2.5 leading-tight">
      {segments.map((seg) => {
        // Pure whitespace between segments
        if (/^\s+$/.test(seg.text)) {
          return (
            <span key={seg.id} className="inline-block w-[0.55em] select-none">
              {' '}
            </span>
          );
        }

        const isFullyTyped = charTypedLen >= seg.end;
        const isStarted = charTypedLen > seg.start;
        const revealMeaning =
          showGloss && Boolean(seg.meaning) && (isStarted || peekActive || hintLevel === 'ghost');

        return (
          <span
            key={seg.id}
            className="mr-[0.06em] inline-flex flex-col items-start justify-end align-bottom"
          >
            {showGloss && (
              <span
                className={`mb-0.5 min-h-[14px] max-w-[180px] truncate font-sans text-[10px] font-medium leading-[14px] transition-opacity duration-150 ${
                  revealMeaning
                    ? isFullyTyped
                      ? 'text-emerald-700/75 opacity-100'
                      : isStarted
                        ? 'text-accent/80 opacity-100'
                        : 'text-ink-subtle/60 opacity-100'
                    : 'opacity-0 select-none'
                }`}
              >
                {seg.meaning ?? '\u00A0'}
              </span>
            )}
            <span className="font-mono text-base tracking-wide sm:text-lg md:text-xl">
              {seg.text.split('').map((ch, localIdx) => {
                const absIdx = seg.start + localIdx;
                const isTyped = absIdx < charTypedLen;
                const isCursor = absIdx === charTypedLen && !completedCurr;
                const guideCh = charGuideText[absIdx];

                if (isTyped) {
                  return (
                    <span key={absIdx} className="text-ok">
                      {ch}
                    </span>
                  );
                }
                if (isCursor) {
                  return (
                    <span
                      key={absIdx}
                      className="rounded-[2px] bg-accent-soft text-accent underline decoration-accent decoration-2 underline-offset-4"
                    >
                      {hintLevel === 'hidden' && !peekActive
                        ? ch === ' '
                          ? '\u00A0'
                          : '_'
                        : guideCh === ' '
                          ? '\u00A0'
                          : (guideCh ?? ch)}
                    </span>
                  );
                }
                if (hintLevel === 'hidden' && !peekActive) {
                  return (
                    <span key={absIdx} className="text-slate-300">
                      {ch === ' ' ? '\u00A0' : '·'}
                    </span>
                  );
                }
                return (
                  <span key={absIdx} className="text-slate-400">
                    {guideCh === ' ' ? '\u00A0' : (guideCh ?? ch)}
                  </span>
                );
              })}
            </span>
          </span>
        );
      })}
      {charTypedLen === 0 && !completedCurr && charTypedLen < target.length && (
        <span className="mb-0.5 ml-0.5 inline-block h-5 w-0.5 bg-accent animate-caret" />
      )}
    </div>
  );
});

export function StudyStage({
  lesson,
  isReviewSession = false,
  reviewTitle,
  initialSentenceId,
  mode,
  onModeChange,
  settings,
  onUpdateSettings,
  masteryMap,
  onRecordSuccess,
  onRecordMistake,
  onExitReview,
}: StudyStageProps) {
  const sentences = lesson.sentences;
  const [sentenceIdx, setSentenceIdx] = useState(() => {
    if (!initialSentenceId) return 0;
    const found = sentences.findIndex((s) => s.id === initialSentenceId);
    return found >= 0 ? found : 0;
  });
  const [sessionDone, setSessionDone] = useState(false);

  // Mode 1: char
  const [charTyped, setCharTyped] = useState('');
  const [charError, setCharError] = useState<{
    typed: string;
    expectedChar: string;
    actualChar: string;
  } | null>(null);

  // Mode 2: word
  const [wordLocked, setWordLocked] = useState('');
  const [wordInput, setWordInput] = useState('');
  const [wordError, setWordError] = useState<string | null>(null);

  // Mode 3: cloze
  const [clozeValues, setClozeValues] = useState<Record<string, string>>({});
  const [clozeWrongId, setClozeWrongId] = useState<string | null>(null);

  // Mode 4: rewrite
  const [rewriteInput, setRewriteInput] = useState('');
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  // Shared per-sentence UI state
  const [completedCurr, setCompletedCurr] = useState(false);
  const [currHadMistake, setCurrHadMistake] = useState(false);
  const [peekActive, setPeekActive] = useState(false);
  const [showFirstLetterHint, setShowFirstLetterHint] = useState(false);
  const [showVocabPanel, setShowVocabPanel] = useState(false);
  const [showInlineGloss, setShowInlineGloss] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // AI explanation cache
  const [explainCache, setExplainCache] = useState<Record<string, ExplainResult>>({});
  const [isExplaining, setIsExplaining] = useState(false);
  const [explainError, setExplainError] = useState('');

  // Session telemetry
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [sessionMistakes, setSessionMistakes] = useState(0);
  const [sessionKeystrokesOk, setSessionKeystrokesOk] = useState(0);
  const [streak, setStreak] = useState(0);
  const [sessionStartMs, setSessionStartMs] = useState<number>(() => Date.now());
  const [sessionCompletedCount, setSessionCompletedCount] = useState(0);

  // Direct DOM refs for zero-latency 120fps compositor feedback
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const charBoxRef = useRef<HTMLDivElement>(null);
  const charInputRef = useRef<HTMLInputElement>(null);
  const wordInputRef = useRef<HTMLInputElement>(null);
  const rewriteInputRef = useRef<HTMLTextAreaElement>(null);
  const clozeRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const advanceTimerRef = useRef<number | null>(null);
  const errorFlashTimerRef = useRef<number | null>(null);

  const current = sentences[Math.min(sentenceIdx, Math.max(0, sentences.length - 1))];
  const target = current?.english ?? '';
  const translation = current?.vietnamese ?? '';

  const glossSegments = useMemo(
    () => buildGlossSegments(target, current?.glosses, lesson.vocabulary),
    [target, current?.glosses, lesson.vocabulary],
  );

  const clozeTokens = useMemo(
    () => buildClozeTokens(target, settings.clozeRatio),
    [target, settings.clozeRatio],
  );
  const blankTokens = useMemo(() => clozeTokens.filter((t) => t.isBlank), [clozeTokens]);

  // Reset when lesson changes
  useEffect(() => {
    const idx = initialSentenceId
      ? Math.max(0, sentences.findIndex((s) => s.id === initialSentenceId))
      : 0;
    setSentenceIdx(idx);
    setSessionDone(false);
    setCompletedIds([]);
    setSessionMistakes(0);
    setSessionKeystrokesOk(0);
    setStreak(0);
    setSessionStartMs(Date.now());
    setSessionCompletedCount(0);
    resetPerSentence();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id, initialSentenceId]);

  useEffect(() => {
    resetPerSentence();
    if (settings.autoSpeakOnNext && current && !sessionDone) {
      speakEnglish(current.english, settings.speechRate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentenceIdx, mode, current?.id]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      if (errorFlashTimerRef.current) window.clearTimeout(errorFlashTimerRef.current);
    };
  }, []);

  // Auto-focus on desktop immediately (skip aggressive focus jump on touch screens to prevent scroll thrashing)
  useEffect(() => {
    if (sessionDone || completedCurr) return;
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarsePointer) return;
    const raf = window.requestAnimationFrame(() => {
      if (mode === 'char') charInputRef.current?.focus({preventScroll: true});
      else if (mode === 'word') wordInputRef.current?.focus({preventScroll: true});
      else if (mode === 'rewrite') rewriteInputRef.current?.focus({preventScroll: true});
      else if (mode === 'cloze' && blankTokens[0]) {
        clozeRefs.current[blankTokens[0].id]?.focus({preventScroll: true});
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [mode, sentenceIdx, sessionDone, completedCurr, blankTokens]);

  function flashCharBorderError() {
    const el = charBoxRef.current;
    if (!el) return;
    el.dataset.error = '1';
    if (errorFlashTimerRef.current) window.clearTimeout(errorFlashTimerRef.current);
    errorFlashTimerRef.current = window.setTimeout(() => {
      if (charBoxRef.current) delete charBoxRef.current.dataset.error;
    }, 180);
  }

  function resetPerSentence() {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setCharTyped('');
    setCharError(null);
    setWordLocked('');
    setWordInput('');
    setWordError(null);
    setClozeValues({});
    setClozeWrongId(null);
    setRewriteInput('');
    setRewriteError(null);
    setCompletedCurr(false);
    setCurrHadMistake(false);
    setPeekActive(false);
    setShowFirstLetterHint(false);
    setExplainError('');
    if (charBoxRef.current) delete charBoxRef.current.dataset.error;
  }

  function isSentenceComplete(candidate: string): boolean {
    if (settings.strictPunctuation) {
      return (
        normalizeQuotes(candidate.trim()).toLowerCase() ===
        normalizeQuotes(target.trim()).toLowerCase()
      );
    }
    return cleanCompare(candidate) === cleanCompare(target);
  }

  function finishCurrentSentence() {
    if (completedCurr || !current) return;
    setCompletedCurr(true);
    setCharError(null);
    setWordError(null);
    setRewriteError(null);
    setCompletedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
    setSessionCompletedCount((c) => c + 1);
    setStreak((s) => (currHadMistake ? 1 : s + 1));
    onRecordSuccess(lesson, current, mode, currHadMistake);

    if (settings.autoAdvance) {
      advanceTimerRef.current = window.setTimeout(() => {
        goNextSentence();
      }, 650);
    }
  }

  function registerMistake(wrongSample: string, targetEl: HTMLElement | null) {
    if (!current) return;
    // Immediate 120fps visual + haptic feedback BEFORE state updates
    triggerErrorPulse(targetEl);
    setCurrHadMistake(true);
    setSessionMistakes((m) => m + 1);
    setStreak(0);
    onRecordMistake(lesson, current, mode, wrongSample);
  }

  function goNextSentence() {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (sentenceIdx < sentences.length - 1) {
      setSentenceIdx((i) => i + 1);
    } else {
      setSessionDone(true);
    }
  }

  function goPrevSentence() {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setSessionDone(false);
    if (sentenceIdx > 0) setSentenceIdx((i) => i - 1);
  }

  const handleJumpSentence = useCallback((idx: number) => {
    setSentenceIdx(idx);
    setSessionDone(false);
    setMobileDrawerOpen(false);
  }, []);

  // ---- Mode 1: Ultra-fast Character-by-character ----
  function handleCharChange(rawNext: string) {
    if (completedCurr || !current) return;
    const normTarget = normalizeQuotes(target);
    const normInput = normalizeQuotes(rawNext);

    if (normInput.length < charTyped.length) {
      setCharTyped(normInput);
      setCharError(null);
      return;
    }

    let validLen = charTyped.length;
    for (let i = charTyped.length; i < normInput.length; i++) {
      const typedCh = normInput[i];
      const expectedCh = normTarget[i];
      if (expectedCh !== undefined && typedCh.toLowerCase() === expectedCh.toLowerCase()) {
        validLen = i + 1;
      } else {
        setCharTyped(target.slice(0, validLen));
        setCharError({
          typed: normInput,
          expectedChar: expectedCh ?? '(hết câu)',
          actualChar: typedCh,
        });
        flashCharBorderError();
        registerMistake(normInput, charBoxRef.current);
        return;
      }
    }

    const deltaOk = validLen - charTyped.length;
    if (deltaOk > 0) setSessionKeystrokesOk((k) => k + deltaOk);

    const updated = target.slice(0, validLen);
    setCharTyped(updated);
    if (charError) setCharError(null);

    if (isSentenceComplete(updated)) {
      setCharTyped(target);
      finishCurrentSentence();
    }
  }

  // ---- Mode 2: Word-by-word ----
  function submitCurrentWord(rawWordOverride?: string) {
    if (completedCurr || !current) return;
    const trimmed = (rawWordOverride ?? wordInput).trim();
    if (!trimmed) return;

    const connector = wordLocked && !wordLocked.endsWith(' ') ? ' ' : '';
    const tempTyped = `${wordLocked}${connector}${trimmed}`;
    const normTarget = normalizeQuotes(target);
    const normTemp = normalizeQuotes(tempTyped);

    const exactPrefixMatch = normTarget.toLowerCase().startsWith(normTemp.toLowerCase());
    const cleanTarget = cleanCompare(target);
    const cleanTemp = cleanCompare(tempTyped);
    const cleanPrefixMatch =
      !settings.strictPunctuation &&
      cleanTemp.length > 0 &&
      (cleanTarget.startsWith(cleanTemp + ' ') || cleanTarget === cleanTemp);

    if (exactPrefixMatch || cleanPrefixMatch) {
      let nextLocked = tempTyped;
      if (exactPrefixMatch) {
        nextLocked = target.slice(0, Math.min(tempTyped.length, target.length));
        while (
          nextLocked.length < target.length &&
          /[.,!?;:"')]/.test(target[nextLocked.length]) &&
          !settings.strictPunctuation
        ) {
          nextLocked = target.slice(0, nextLocked.length + 1);
        }
      } else {
        const wordCount = cleanTemp.split(/\s+/).filter(Boolean).length;
        const origWords = target.split(/\s+/).filter(Boolean);
        nextLocked = origWords.slice(0, wordCount).join(' ');
      }

      setWordLocked(nextLocked);
      setWordInput('');
      setWordError(null);
      setSessionKeystrokesOk((k) => k + trimmed.length + 1);

      if (isSentenceComplete(nextLocked)) {
        setWordLocked(target);
        finishCurrentSentence();
      }
    } else {
      setWordError(tempTyped);
      registerMistake(tempTyped, wordInputRef.current);
    }
  }

  // ---- Mode 3: Cloze ----
  function handleClozeChange(tokenId: string, expectedCore: string, val: string) {
    if (completedCurr) return;
    if (clozeWrongId === tokenId) setClozeWrongId(null);
    const nextValues = {...clozeValues, [tokenId]: val};
    setClozeValues(nextValues);

    if (cleanCompare(val) === cleanCompare(expectedCore)) {
      setSessionKeystrokesOk((k) => k + expectedCore.length);
      const currBlankPos = blankTokens.findIndex((t) => t.id === tokenId);
      const nextBlank =
        blankTokens.find(
          (t, idx) =>
            idx > currBlankPos && cleanCompare(nextValues[t.id] ?? '') !== cleanCompare(t.core),
        ) ??
        blankTokens.find((t) => cleanCompare(nextValues[t.id] ?? '') !== cleanCompare(t.core));

      if (nextBlank) {
        clozeRefs.current[nextBlank.id]?.focus({preventScroll: true});
      } else {
        finishCurrentSentence();
      }
    }
  }

  function handleClozeKeyDown(
    tokenId: string,
    expectedCore: string,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (e.key === 'Enter' || e.key === ' ') {
      const val = clozeValues[tokenId] ?? '';
      if (!val.trim()) return;
      if (cleanCompare(val) !== cleanCompare(expectedCore)) {
        e.preventDefault();
        setClozeWrongId(tokenId);
        registerMistake(`${val} (đúng: ${expectedCore})`, clozeRefs.current[tokenId] ?? stageBoxRef.current);
      }
    }
  }

  // ---- Mode 4: Rewrite ----
  function submitRewrite() {
    if (completedCurr || !current) return;
    if (!rewriteInput.trim()) return;

    if (isSentenceComplete(rewriteInput)) {
      setSessionKeystrokesOk((k) => k + target.length);
      setRewriteInput(target);
      finishCurrentSentence();
    } else {
      setRewriteError(rewriteInput);
      registerMistake(rewriteInput, rewriteInputRef.current);
      if (settings.strictRewriteReset) {
        setRewriteInput('');
      }
      rewriteInputRef.current?.focus({preventScroll: true});
    }
  }

  function handleSmartHint() {
    if (!current || completedCurr) return;
    if (mode === 'char') {
      const remaining = target.slice(charTyped.length);
      const match = remaining.match(/^\s*[^\s]+/);
      const chunk = match ? match[0] : remaining.slice(0, 1);
      const next = target.slice(0, charTyped.length + chunk.length);
      setCharTyped(next);
      setCharError(null);
      if (isSentenceComplete(next)) finishCurrentSentence();
      else charInputRef.current?.focus({preventScroll: true});
    } else if (mode === 'word') {
      const lockedWords = wordLocked.trim() ? wordLocked.trim().split(/\s+/).length : 0;
      const origWords = target.split(/\s+/).filter(Boolean);
      const nextWord = origWords[lockedWords];
      if (nextWord) {
        const nextLocked = wordLocked ? `${wordLocked} ${nextWord}` : nextWord;
        setWordLocked(nextLocked);
        setWordInput('');
        setWordError(null);
        if (isSentenceComplete(nextLocked)) finishCurrentSentence();
        else wordInputRef.current?.focus({preventScroll: true});
      }
    } else if (mode === 'cloze') {
      const unfinished = blankTokens.find(
        (t) => cleanCompare(clozeValues[t.id] ?? '') !== cleanCompare(t.core),
      );
      if (unfinished) handleClozeChange(unfinished.id, unfinished.core, unfinished.core);
    } else {
      setShowFirstLetterHint(true);
      rewriteInputRef.current?.focus({preventScroll: true});
    }
  }

  // Global keyboard shortcuts (desktop)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!current || sessionDone) return;
      if (e.altKey && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        speakEnglish(current.english, settings.speechRate);
      } else if (e.altKey && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        handleSmartHint();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, sessionDone, mode, charTyped, wordLocked, clozeValues, settings.speechRate]);

  async function handleExplain() {
    if (!current || explainCache[current.id]) return;
    setExplainError('');
    setIsExplaining(true);
    try {
      const resp = await fetch('/api/explain-sentence', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({english: current.english, vietnamese: current.vietnamese}),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setExplainError(data.error || 'Không thể phân tích câu lúc này.');
        return;
      }
      setExplainCache((prev) => ({...prev, [current.id]: data}));
    } catch {
      setExplainError('Không thể kết nối máy chủ phân tích câu.');
    } finally {
      setIsExplaining(false);
    }
  }

  const totalTypedActions = Math.max(1, sessionKeystrokesOk + sessionMistakes);
  const accuracy =
    sessionKeystrokesOk === 0 && sessionMistakes === 0
      ? 100
      : Math.round((sessionKeystrokesOk / totalTypedActions) * 100);
  const elapsedMin = Math.max((Date.now() - sessionStartMs) / 60000, 0.25);
  const wpm = sessionKeystrokesOk > 0 ? Math.round(sessionKeystrokesOk / 5 / elapsedMin) : 0;
  const progressPct =
    sentences.length > 0
      ? Math.round(((sentenceIdx + (completedCurr ? 1 : 0)) / sentences.length) * 100)
      : 0;

  // For Mode 2 (word): compute how many segments have been locked so we show their faint meaning above them
  const lockedLen = wordLocked.length;

  // Lookup gloss meaning for any cloze word
  const getTokenMeaning = useCallback(
    (core: string): string | undefined => {
      const low = core.toLowerCase();
      for (const seg of glossSegments) {
        if (!seg.meaning) continue;
        if (seg.text.toLowerCase() === low || seg.text.toLowerCase().includes(low)) {
          return seg.meaning;
        }
      }
      return undefined;
    },
    [glossSegments],
  );

  if (!current) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-sm text-ink-muted">Bài học này chưa có câu nào.</p>
      </div>
    );
  }

  if (sessionDone) {
    const nextMode = NEXT_MODE[mode];
    const nextModeInfo = MODES.find((m) => m.id === nextMode);
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 animate-fade-up">
        <div className="rounded-2xl border border-line bg-surface p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ok-soft text-ok">
            <Check className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Hoàn thành bài luyện!
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            {isReviewSession ? reviewTitle || 'Phiên ôn tập câu hay sai' : lesson.title} · Chế độ{' '}
            {MODES.find((m) => m.id === mode)?.label}
          </p>

          <div className="mt-6 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-canvas py-4">
            <div>
              <div className="font-mono text-xl font-semibold text-ink tabular-nums sm:text-2xl">
                {sessionCompletedCount}/{sentences.length}
              </div>
              <div className="mt-0.5 text-xs text-ink-subtle">Hoàn thành</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-ink tabular-nums sm:text-2xl">
                {accuracy}%
              </div>
              <div className="mt-0.5 text-xs text-ink-subtle">Chính xác</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-ink tabular-nums sm:text-2xl">
                {sessionMistakes}
              </div>
              <div className="mt-0.5 text-xs text-ink-subtle">Lỗi gõ</div>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
            {nextMode && nextModeInfo && (
              <button
                type="button"
                onClick={() => {
                  onModeChange(nextMode);
                  setSentenceIdx(0);
                  setSessionDone(false);
                  setCompletedIds([]);
                  setSessionCompletedCount(0);
                  setSessionMistakes(0);
                  setSessionKeystrokesOk(0);
                  setSessionStartMs(Date.now());
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover whitespace-nowrap"
              >
                Lên bước tiếp: {nextModeInfo.label}
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSentenceIdx(0);
                setSessionDone(false);
                setCompletedIds([]);
                setSessionCompletedCount(0);
                setSessionMistakes(0);
                setSessionKeystrokesOk(0);
                setSessionStartMs(Date.now());
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-subtle whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Luyện lại
            </button>
            {isReviewSession && onExitReview && (
              <button
                type="button"
                onClick={onExitReview}
                className="min-h-[44px] rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink whitespace-nowrap"
              >
                Về bài chính
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currExplain = explainCache[current.id];
  const charGuideText =
    settings.hintLevel === 'ghost' || peekActive
      ? target
      : settings.hintLevel === 'first-letter'
        ? getFirstLetterHint(target)
        : '';

  return (
    <div className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 lg:py-7">
      {/* Sub-header: Lesson context + Mode switcher */}
      <div className="flex flex-col gap-3 border-b border-line pb-3.5 lg:flex-row lg:items-end lg:justify-between lg:pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-subtle tabular-nums">
            <span>{isReviewSession ? 'Ôn tập lỗi' : 'Đang học'}</span>
            <span aria-hidden="true">·</span>
            <span>
              Câu {sentenceIdx + 1}/{sentences.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>{progressPct}%</span>
            <span aria-hidden="true">·</span>
            <span>Chính xác {accuracy}%</span>
            {isReviewSession && onExitReview && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onExitReview}
                  className="font-medium text-accent hover:underline"
                >
                  Thoát
                </button>
              </>
            )}
          </div>
          <h1 className="mt-0.5 truncate text-lg font-semibold tracking-tight text-ink sm:text-2xl">
            {isReviewSession ? reviewTitle || 'Ôn tập câu hay sai' : lesson.title}
          </h1>
        </div>

        {/* Interactive Mode Segmented Switcher — horizontal scroll-safe on phones */}
        <div
          role="tablist"
          aria-label="Chế độ luyện tập"
          className="no-scrollbar flex w-full overflow-x-auto rounded-lg bg-surface-subtle p-1 lg:w-auto lg:shrink-0"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => onModeChange(m.id)}
              className={`min-h-[38px] flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 lg:flex-none lg:px-3.5 ${
                mode === m.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Zone Study Layout */}
      <div className="mt-4 grid gap-5 lg:mt-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT / MAIN STAGE */}
        <div className="space-y-4 lg:col-span-8">
          {/* Smooth GPU hairline progress bar */}
          <div className="h-1 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full bg-accent transition-transform duration-200 origin-left gpu-layer"
              style={{transform: `scaleX(${Math.max(progressPct, 2) / 100})`}}
            />
          </div>

          {/* Primary Study Surface — NEVER remounted on mistake so typing stays at 120fps */}
          <section
            ref={stageBoxRef}
            className={`gpu-layer rounded-2xl border bg-surface p-4 transition-colors duration-100 sm:p-6 ${
              completedCurr ? 'border-emerald-300' : 'border-line'
            }`}
          >
            {/* Cue row: Vietnamese Meaning + Audio */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-ink-subtle sm:text-xs">
                  Nghĩa tiếng Việt
                </div>
                <p className="mt-1 text-[16px] font-medium leading-relaxed text-ink sm:text-[18px]">
                  {translation}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => speakEnglish(current.english, settings.speechRate)}
                  title="Nghe phát âm (Alt + L)"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap shrink-0"
                >
                  <Volume2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Nghe</span>
                </button>
                <select
                  aria-label="Tốc độ đọc"
                  value={settings.speechRate}
                  onChange={(e) => onUpdateSettings({speechRate: Number(e.target.value)})}
                  className="min-h-[40px] rounded-lg border border-line bg-canvas px-2 py-2 font-mono text-xs text-ink-muted hover:text-ink focus:border-accent focus:outline-none"
                >
                  <option value={0.75}>0.75x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.2}>1.2x</option>
                </select>
              </div>
            </div>

            <div className="my-4 border-t border-line" />

            {/* ================= MODE 1: CHARACTER BY CHARACTER ================= */}
            {mode === 'char' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-subtle">
                    Chạm vào khung và gõ từng chữ
                  </span>
                  <div className="flex flex-wrap items-center gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowInlineGloss((g) => !g)}
                      className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        showInlineGloss ? 'bg-ok-soft text-ok' : 'text-ink-subtle hover:text-ink'
                      }`}
                    >
                      {showInlineGloss ? 'Nghĩa trên từ: Bật' : 'Nghĩa trên từ: Tắt'}
                    </button>
                    {[
                      {id: 'ghost' as HintLevel, label: 'Mờ'},
                      {id: 'first-letter' as HintLevel, label: 'Chữ đầu'},
                      {id: 'hidden' as HintLevel, label: 'Ẩn'},
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({hintLevel: opt.id})}
                        className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          settings.hintLevel === opt.id
                            ? 'bg-accent-soft text-accent'
                            : 'text-ink-subtle hover:text-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clickable typing stage with ruby Vietnamese meanings directly above phrases */}
                <div
                  ref={charBoxRef}
                  onClick={() => charInputRef.current?.focus()}
                  className="gpu-layer relative mt-2.5 min-h-[112px] cursor-text rounded-xl border border-line bg-canvas px-3.5 py-4 transition-colors duration-75 focus-within:border-accent focus-within:bg-surface data-[error=1]:border-err data-[error=1]:bg-err-soft sm:px-4 sm:py-5"
                >
                  <input
                    ref={charInputRef}
                    type="text"
                    inputMode="text"
                    enterKeyHint="next"
                    value={charTyped}
                    onChange={(e) => handleCharChange(e.target.value)}
                    disabled={completedCurr}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-label="Ô gõ từng ký tự tiếng Anh"
                    className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
                  />

                  <RubyCharDisplay
                    segments={glossSegments}
                    target={target}
                    charTypedLen={charTyped.length}
                    charGuideText={charGuideText}
                    hintLevel={settings.hintLevel}
                    peekActive={peekActive}
                    completedCurr={completedCurr}
                    showGloss={showInlineGloss}
                  />
                </div>

                {charError && !completedCurr && (
                  <div
                    role="alert"
                    className="mt-2.5 rounded-lg border border-red-200 bg-err-soft px-3.5 py-2 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-err">
                      <X className="h-4 w-4 shrink-0" />
                      <span>
                        Sai “{charError.actualChar}” — cần gõ “{charError.expectedChar}”
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-xs break-all">
                      {getCharDiff(target, charError.typed).map((d, i) => (
                        <span
                          key={i}
                          className={
                            d.status === 'correct'
                              ? 'text-ok'
                              : 'rounded-[2px] bg-red-200 px-0.5 font-semibold text-err underline'
                          }
                        >
                          {d.char}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= MODE 2: WORD BY WORD ================= */}
            {mode === 'word' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-subtle">
                    Gõ từng từ + nhấn Space/Enter
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowInlineGloss((g) => !g)}
                      className={`rounded px-2 py-1 text-xs font-medium whitespace-nowrap ${
                        showInlineGloss ? 'bg-ok-soft text-ok' : 'text-ink-subtle hover:text-ink'
                      }`}
                    >
                      {showInlineGloss ? 'Nghĩa trên từ: Bật' : 'Nghĩa trên từ: Tắt'}
                    </button>
                    <span className="font-mono text-xs text-ink-subtle tabular-nums">
                      {wordLocked.trim() ? wordLocked.trim().split(/\s+/).length : 0}/
                      {target.split(/\s+/).filter(Boolean).length} từ
                    </span>
                  </div>
                </div>

                {/* Locked words rendered with faint Vietnamese meanings above each word/phrase */}
                <div className="mt-2.5 min-h-[92px] rounded-xl border border-line bg-canvas px-3.5 py-4 sm:px-4">
                  {lockedLen > 0 ? (
                    <div className="flex flex-wrap items-end gap-y-2 leading-tight">
                      {glossSegments
                        .filter((seg) => seg.start < lockedLen)
                        .map((seg) => {
                          if (/^\s+$/.test(seg.text)) {
                            return (
                              <span key={seg.id} className="inline-block w-[0.5em]">
                                {' '}
                              </span>
                            );
                          }
                          const shownText = seg.text.slice(0, Math.max(0, lockedLen - seg.start));
                          return (
                            <span
                              key={seg.id}
                              className="mr-[0.06em] inline-flex flex-col items-start justify-end align-bottom"
                            >
                              {showInlineGloss && (
                                <span className="mb-0.5 min-h-[14px] max-w-[180px] truncate font-sans text-[10px] font-medium leading-[14px] text-emerald-700/75">
                                  {seg.meaning ?? '\u00A0'}
                                </span>
                              )}
                              <span className="font-serif text-lg text-ok sm:text-xl">
                                {shownText}
                              </span>
                            </span>
                          );
                        })}
                      {!completedCurr && (
                        <span className="mb-1 ml-1 inline-block h-5 w-0.5 bg-accent animate-caret" />
                      )}
                    </div>
                  ) : (
                    <span className="font-sans text-sm text-ink-subtle">
                      Gõ từ đầu tiên ở ô bên dưới — nghĩa mờ sẽ hiện ngay trên đầu mỗi từ đúng.
                    </span>
                  )}
                  {(peekActive || settings.hintLevel === 'first-letter') && !completedCurr && (
                    <div className="mt-2.5 border-t border-line pt-2 font-mono text-xs text-ink-subtle">
                      {peekActive ? target : getFirstLetterHint(target)}
                    </div>
                  )}
                </div>

                {!completedCurr && (
                  <div className="mt-3 flex gap-2">
                    <input
                      ref={wordInputRef}
                      type="text"
                      inputMode="text"
                      enterKeyHint="next"
                      value={wordInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.endsWith(' ') && val.trim().length > 0) {
                          submitCurrentWord(val);
                        } else {
                          setWordInput(val);
                          if (wordError) setWordError(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          if (wordInput.trim()) {
                            e.preventDefault();
                            submitCurrentWord();
                          }
                        }
                      }}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      placeholder="Nhập từ kế tiếp..."
                      className="min-h-[44px] flex-1 rounded-lg border border-line bg-surface px-3.5 py-2.5 font-mono text-base text-ink placeholder:font-sans placeholder:text-sm placeholder:text-ink-subtle focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => submitCurrentWord()}
                      className="min-h-[44px] rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover whitespace-nowrap shrink-0"
                    >
                      Kiểm tra
                    </button>
                  </div>
                )}

                {wordError && !completedCurr && (
                  <div
                    role="alert"
                    className="mt-2.5 rounded-lg border border-red-200 bg-err-soft px-3.5 py-2 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-err">
                      <X className="h-4 w-4 shrink-0" />
                      <span>Sai từ — sửa nhanh rồi nhấn Space/Enter</span>
                    </div>
                    <div className="mt-1 font-mono text-xs break-words">
                      {getCharDiff(target, wordError).map((d, i) => (
                        <span
                          key={i}
                          className={
                            d.status === 'correct'
                              ? 'text-ok'
                              : 'rounded-[2px] bg-red-200 px-0.5 font-semibold text-err underline'
                          }
                        >
                          {d.char}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= MODE 3: CLOZE FILL-IN-THE-BLANK ================= */}
            {mode === 'cloze' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-subtle">
                    Điền từ còn thiếu (có nghĩa mờ phía trên)
                  </span>
                  <div className="flex items-center gap-1 text-xs">
                    {[
                      {v: 0.3 as const, label: '30%'},
                      {v: 0.5 as const, label: '50%'},
                      {v: 0.75 as const, label: '75%'},
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({clozeRatio: opt.v});
                          setClozeValues({});
                        }}
                        className={`rounded px-2 py-1 text-xs font-medium whitespace-nowrap ${
                          settings.clozeRatio === opt.v
                            ? 'bg-accent-soft text-accent'
                            : 'text-ink-subtle hover:text-ink'
                        }`}
                      >
                        Ẩn {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-end gap-x-2 gap-y-3 rounded-xl border border-line bg-canvas px-3.5 py-4 font-serif text-lg text-ink sm:px-4 sm:py-5 sm:text-xl">
                  {clozeTokens.map((tok) => {
                    const meaning = showInlineGloss ? getTokenMeaning(tok.core) : undefined;
                    if (!tok.isBlank) {
                      return (
                        <span key={tok.id} className="inline-flex flex-col items-start justify-end">
                          {showInlineGloss && (
                            <span className="mb-0.5 min-h-[14px] max-w-[120px] truncate font-sans text-[10px] font-medium leading-[14px] text-ink-subtle/60">
                              {meaning ?? '\u00A0'}
                            </span>
                          )}
                          <span>{tok.raw}</span>
                        </span>
                      );
                    }
                    const val = clozeValues[tok.id] ?? '';
                    const isRight = cleanCompare(val) === cleanCompare(tok.core) || completedCurr;
                    const isWrong = clozeWrongId === tok.id;
                    const widthCh = Math.max(tok.core.length + 1, 5);

                    return (
                      <span key={tok.id} className="inline-flex flex-col items-start justify-end">
                        {showInlineGloss && (
                          <span
                            className={`mb-0.5 min-h-[14px] max-w-[140px] truncate font-sans text-[10px] font-medium leading-[14px] ${
                              isRight ? 'text-emerald-700/75' : 'text-accent/70'
                            }`}
                          >
                            {meaning ?? '\u00A0'}
                          </span>
                        )}
                        <span className="inline-flex items-baseline">
                          {tok.leading && <span>{tok.leading}</span>}
                          {isRight ? (
                            <span className="rounded bg-ok-soft px-1.5 py-0.5 font-mono text-base font-medium text-ok">
                              {tok.core}
                            </span>
                          ) : (
                            <input
                              ref={(el) => {
                                clozeRefs.current[tok.id] = el;
                              }}
                              type="text"
                              inputMode="text"
                              enterKeyHint="next"
                              value={val}
                              onChange={(e) => handleClozeChange(tok.id, tok.core, e.target.value)}
                              onKeyDown={(e) => handleClozeKeyDown(tok.id, tok.core, e)}
                              style={{width: `${widthCh}ch`}}
                              autoComplete="off"
                              autoCorrect="off"
                              autoCapitalize="off"
                              spellCheck={false}
                              placeholder={peekActive ? tok.core : `${tok.core[0]}...`}
                              className={`min-h-[34px] border-b-2 bg-surface px-1.5 py-0.5 text-center font-mono text-base text-ink placeholder:text-slate-300 focus:outline-none ${
                                isWrong
                                  ? 'border-err bg-err-soft text-err'
                                  : 'border-slate-300 focus:border-accent'
                              }`}
                            />
                          )}
                          {tok.trailing && <span>{tok.trailing}</span>}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ================= MODE 4: REWRITE FROM SCRATCH ================= */}
            {mode === 'rewrite' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-subtle">
                    Nhớ nghĩa tiếng Việt và viết lại cả câu
                  </span>
                  <span className="font-mono text-xs text-ink-subtle tabular-nums">
                    {target.split(/\s+/).filter(Boolean).length} từ
                  </span>
                </div>

                {(showFirstLetterHint || peekActive) && !completedCurr && (
                  <div className="mt-2.5 rounded-lg border border-line bg-canvas px-3.5 py-2.5 font-mono text-xs leading-relaxed text-ink-muted sm:text-sm">
                    {peekActive ? target : getFirstLetterHint(target)}
                  </div>
                )}

                <textarea
                  ref={rewriteInputRef}
                  value={rewriteInput}
                  enterKeyHint="done"
                  onChange={(e) => setRewriteInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      submitRewrite();
                    }
                  }}
                  disabled={completedCurr}
                  rows={3}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="Viết lại cả câu tiếng Anh rồi nhấn Enter..."
                  className={`mt-2.5 w-full rounded-xl border bg-canvas px-3.5 py-3 font-serif text-base leading-relaxed text-ink placeholder:font-sans placeholder:text-sm placeholder:text-ink-subtle focus:bg-surface focus:outline-none sm:text-lg ${
                    completedCurr
                      ? 'border-emerald-300 bg-ok-soft text-ok'
                      : 'border-line focus:border-accent'
                  }`}
                />

                {/* When completed in Rewrite mode, show ruby meanings above every phrase to lock memory */}
                {completedCurr && showInlineGloss && (
                  <div className="mt-2.5 flex flex-wrap items-end gap-y-2 rounded-lg border border-emerald-200 bg-ok-soft/60 px-3 py-2.5">
                    {glossSegments.map((seg) => {
                      if (/^\s+$/.test(seg.text)) {
                        return (
                          <span key={seg.id} className="inline-block w-[0.5em]">
                            {' '}
                          </span>
                        );
                      }
                      return (
                        <span key={seg.id} className="inline-flex flex-col items-start justify-end">
                          <span className="mb-0.5 min-h-[13px] max-w-[160px] truncate font-sans text-[10px] leading-[13px] text-emerald-700/75">
                            {seg.meaning ?? '\u00A0'}
                          </span>
                          <span className="font-serif text-sm text-ok sm:text-base">{seg.text}</span>
                        </span>
                      );
                    })}
                  </div>
                )}

                {!completedCurr && (
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="hidden text-xs text-ink-subtle sm:inline">
                      Nhấn <kbd className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> để kiểm tra
                    </span>
                    <button
                      type="button"
                      onClick={submitRewrite}
                      className="min-h-[44px] w-full rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto whitespace-nowrap shrink-0"
                    >
                      Kiểm tra câu
                    </button>
                  </div>
                )}

                {rewriteError && !completedCurr && (
                  <div
                    role="alert"
                    className="mt-3 space-y-2 rounded-lg border border-red-200 bg-err-soft p-3.5 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-err">
                      <X className="h-4 w-4 shrink-0" />
                      <span>
                        {settings.strictRewriteReset
                          ? 'Sai rồi — gõ lại từ đầu'
                          : 'Chưa khớp — xem khác biệt ngay bên dưới'}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div>
                        <span className="mr-1.5 font-medium text-ink-subtle">Bạn viết:</span>
                        <span className="font-mono text-sm">
                          {getWordDiff(target, rewriteError).map((w, idx) => (
                            <span
                              key={idx}
                              className={`mr-1.5 inline-block ${
                                w.status === 'correct'
                                  ? 'text-ok'
                                  : w.status === 'missing'
                                    ? 'rounded bg-amber-100 px-1 text-warn italic'
                                    : 'rounded bg-red-200 px-1 text-err underline'
                              }`}
                            >
                              {w.status === 'missing' ? `[thiếu: ${w.word}]` : w.word}
                            </span>
                          ))}
                        </span>
                      </div>
                      <div>
                        <span className="mr-1.5 font-medium text-ink-subtle">Đáp án:</span>
                        <span className="font-serif text-sm font-medium text-ok">{target}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Completion Banner */}
            {completedCurr && (
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-ok-soft px-3.5 py-2.5 animate-fade-up">
                <div className="flex items-center gap-2 text-sm font-semibold text-ok">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>Chính xác!</span>
                </div>
                <button
                  type="button"
                  onClick={goNextSentence}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-ok px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                >
                  {sentenceIdx < sentences.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Mobile-friendly Action Toolbar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSmartHint}
                  disabled={completedCurr}
                  title="Gợi ý (Alt + H)"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-warn" />
                  Gợi ý
                </button>
                <button
                  type="button"
                  onClick={() => setPeekActive((p) => !p)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap shrink-0"
                >
                  {peekActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {peekActive ? 'Ẩn gốc' : 'Xem gốc'}
                </button>
                <button
                  type="button"
                  onClick={handleExplain}
                  disabled={isExplaining}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isExplaining ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5 text-accent" />
                  )}
                  Phân tích
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goPrevSentence}
                  disabled={sentenceIdx === 0}
                  aria-label="Câu trước"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={resetPerSentence}
                  title="Làm lại câu này"
                  aria-label="Làm lại câu này"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNextSentence}
                  aria-label="Câu tiếp theo"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>

          {/* Explain Error / Result */}
          {explainError && (
            <div className="rounded-xl border border-red-200 bg-err-soft px-4 py-3 text-sm text-err">
              {explainError}
            </div>
          )}

          {currExplain && (
            <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 animate-fade-up">
              <h2 className="text-sm font-semibold text-ink">Phân tích giúp nhớ nhanh</h2>
              <p className="mt-2 font-mono text-xs leading-relaxed text-ink-muted">
                {currExplain.structure}
              </p>
              {currExplain.highlights?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs">
                  {currExplain.highlights.map((h, i) => (
                    <span key={i} className="text-ink-muted">
                      <strong className="font-serif text-accent">{h.phrase}</strong>: {h.meaning}
                    </span>
                  ))}
                </div>
              )}
              <p className="mt-3 border-t border-line pt-3 text-sm leading-relaxed text-ink">
                Mẹo nhớ: {currExplain.tip}
              </p>
            </section>
          )}

          {/* Mobile Collapsible Drawer for Sentence List + Settings */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((o) => !o)}
              className="flex min-h-[46px] w-full items-center justify-between rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink"
            >
              <span>
                Danh sách câu & tùy chọn ({sentenceIdx + 1}/{sentences.length})
              </span>
              {mobileDrawerOpen ? (
                <ChevronUp className="h-4 w-4 text-ink-muted" />
              ) : (
                <ChevronDown className="h-4 w-4 text-ink-muted" />
              )}
            </button>

            {mobileDrawerOpen && (
              <div className="mt-3 space-y-4 rounded-xl border border-line bg-surface p-4 animate-fade-up">
                <SentenceRoadmap
                  lessonId={lesson.id}
                  sentences={sentences}
                  activeIdx={sentenceIdx}
                  completedIds={completedIds}
                  masteryMap={masteryMap}
                  onJump={handleJumpSentence}
                />
                <div className="border-t border-line pt-3 divide-y divide-line">
                  {[
                    {
                      key: 'autoAdvance' as const,
                      label: 'Tự chuyển câu khi đúng',
                      checked: settings.autoAdvance,
                    },
                    {
                      key: 'autoSpeakOnNext' as const,
                      label: 'Tự đọc câu mới',
                      checked: settings.autoSpeakOnNext,
                    },
                    {
                      key: 'strictPunctuation' as const,
                      label: 'Kiểm tra chặt dấu câu',
                      checked: settings.strictPunctuation,
                    },
                    {
                      key: 'strictRewriteReset' as const,
                      label: 'Xóa gõ lại khi sai (Viết lại)',
                      checked: settings.strictRewriteReset,
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 text-sm text-ink-muted"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => onUpdateSettings({[item.key]: e.target.checked})}
                        className="h-5 w-5 rounded border-line-strong text-accent accent-accent"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Vocabulary card strip */}
          {lesson.vocabulary.length > 0 && (
            <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              <button
                type="button"
                onClick={() => setShowVocabPanel((v) => !v)}
                className="flex min-h-[36px] w-full items-center justify-between text-left"
              >
                <span className="text-sm font-semibold text-ink">
                  Cụm từ cần nhớ trong bài ({lesson.vocabulary.length})
                </span>
                <span className="text-xs font-medium text-accent">
                  {showVocabPanel ? 'Thu gọn' : 'Mở xem'}
                </span>
              </button>
              {showVocabPanel && (
                <div className="mt-3 divide-y divide-line border-t border-line">
                  {lesson.vocabulary.map((v, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm"
                    >
                      <div className="flex items-baseline gap-2">
                        <button
                          type="button"
                          onClick={() => speakEnglish(v.term, settings.speechRate)}
                          className="inline-flex items-center gap-1 font-serif font-semibold text-accent hover:underline"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          {v.term}
                        </button>
                        <span className="text-ink">— {v.meaning}</span>
                      </div>
                      {v.note && <span className="text-xs text-ink-subtle">{v.note}</span>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* RIGHT DESKTOP SIDEBAR */}
        <aside className="hidden space-y-5 lg:col-span-4 lg:block">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">Kết quả phiên học</h2>
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
              <div>
                <div className="font-mono text-xl font-semibold text-ink tabular-nums">
                  {accuracy}%
                </div>
                <div className="text-[11px] text-ink-subtle">Chính xác</div>
              </div>
              <div>
                <div className="font-mono text-xl font-semibold text-ink tabular-nums">
                  {wpm}
                </div>
                <div className="text-[11px] text-ink-subtle">Từ / phút</div>
              </div>
              <div>
                <div className="font-mono text-xl font-semibold text-ink tabular-nums">
                  {streak}
                </div>
                <div className="text-[11px] text-ink-subtle">Chuỗi đúng</div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
              <h2 className="text-sm font-semibold text-ink">Danh sách câu</h2>
              <span className="font-mono text-xs text-ink-subtle tabular-nums">
                K · T · Đ · V
              </span>
            </div>
            <div className="mt-1">
              <SentenceRoadmap
                lessonId={lesson.id}
                sentences={sentences}
                activeIdx={sentenceIdx}
                completedIds={completedIds}
                masteryMap={masteryMap}
                onJump={handleJumpSentence}
              />
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">Tùy chọn luyện tập</h2>
            <div className="mt-3 divide-y divide-line border-t border-line text-sm">
              {[
                {
                  key: 'autoAdvance' as const,
                  label: 'Tự chuyển câu khi gõ đúng',
                  checked: settings.autoAdvance,
                },
                {
                  key: 'autoSpeakOnNext' as const,
                  label: 'Tự đọc câu khi mở câu mới',
                  checked: settings.autoSpeakOnNext,
                },
                {
                  key: 'strictPunctuation' as const,
                  label: 'Kiểm tra chặt dấu câu',
                  checked: settings.strictPunctuation,
                },
                {
                  key: 'strictRewriteReset' as const,
                  label: 'Xóa gõ lại từ đầu khi sai (Viết lại)',
                  checked: settings.strictRewriteReset,
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between gap-3 py-2.5 text-xs text-ink-muted hover:text-ink"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => onUpdateSettings({[item.key]: e.target.checked})}
                    className="h-4 w-4 rounded border-line-strong text-accent accent-accent"
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-ink-subtle">
              Phím tắt: Alt+L nghe lại · Alt+H gợi ý · Enter kiểm tra
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
