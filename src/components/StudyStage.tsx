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
  {id: 'word', label: '1. Từng từ', shortLabel: 'T'},
  {id: 'rewrite', label: '2. Cả câu', shortLabel: 'C'},
  {id: 'cloze', label: 'Điền từ', shortLabel: 'Đ'},
];

const NEXT_MODE: Record<StudyMode, StudyMode | null> = {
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
      {transform: 'translate3d(0, 0, 0)'},
    ],
    {duration: 135, easing: 'cubic-bezier(0.16, 1, 0.3, 1)'},
  );
}

function triggerErrorPulse(el: HTMLElement | null) {
  runCompositorShake(el);
  try {
    navigator.vibrate?.(14);
  } catch {
    // ignore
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
              title="Tiến độ: Từng từ, Cả câu, Điền từ"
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
  const isVi = (lesson.language ?? 'en') === 'vi';
  const sentences = lesson.sentences;
  const [sentenceIdx, setSentenceIdx] = useState(() => {
    if (!initialSentenceId) return 0;
    const found = sentences.findIndex((s) => s.id === initialSentenceId);
    return found >= 0 ? found : 0;
  });
  const [sessionDone, setSessionDone] = useState(false);

  // Mode: word (IME/Telex safe — submits only on Space/Enter, never mid-composition)
  const [wordLocked, setWordLocked] = useState('');
  const [wordInput, setWordInput] = useState('');
  const [wordError, setWordError] = useState<string | null>(null);
  const [isComposing, setIsComposing] = useState(false);

  // Mode: cloze
  const [clozeValues, setClozeValues] = useState<Record<string, string>>({});
  const [clozeWrongId, setClozeWrongId] = useState<string | null>(null);

  // Mode: rewrite
  const [rewriteInput, setRewriteInput] = useState('');
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  // Shared UI state
  const [completedCurr, setCompletedCurr] = useState(false);
  const [currHadMistake, setCurrHadMistake] = useState(false);
  const [peekActive, setPeekActive] = useState(false);
  const [showFirstLetterHint, setShowFirstLetterHint] = useState(false);
  const [showVocabPanel, setShowVocabPanel] = useState(false);
  const [showInlineGloss, setShowInlineGloss] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Explanation cache
  const [explainCache, setExplainCache] = useState<Record<string, ExplainResult>>({});
  const [isExplaining, setIsExplaining] = useState(false);
  const [explainError, setExplainError] = useState('');

  // Telemetry
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [sessionMistakes, setSessionMistakes] = useState(0);
  const [sessionKeystrokesOk, setSessionKeystrokesOk] = useState(0);
  const [streak, setStreak] = useState(0);
  const [sessionStartMs, setSessionStartMs] = useState<number>(() => Date.now());
  const [sessionCompletedCount, setSessionCompletedCount] = useState(0);

  const stageBoxRef = useRef<HTMLDivElement>(null);
  const wordInputRef = useRef<HTMLInputElement>(null);
  const rewriteInputRef = useRef<HTMLTextAreaElement>(null);
  const clozeRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const advanceTimerRef = useRef<number | null>(null);

  const current = sentences[Math.min(sentenceIdx, Math.max(0, sentences.length - 1))];
  const target = current?.english ?? '';
  const translation = current?.vietnamese ?? '';

  const glossSegments = useMemo(
    () => (isVi ? [] : buildGlossSegments(target, current?.glosses, lesson.vocabulary)),
    [isVi, target, current?.glosses, lesson.vocabulary],
  );

  const clozeTokens = useMemo(
    () => buildClozeTokens(target, settings.clozeRatio),
    [target, settings.clozeRatio],
  );
  const blankTokens = useMemo(() => clozeTokens.filter((t) => t.isBlank), [clozeTokens]);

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
    if (settings.autoSpeakOnNext && current && !sessionDone && !isVi) {
      speakEnglish(current.english, settings.speechRate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentenceIdx, mode, current?.id]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (sessionDone || completedCurr) return;
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarsePointer) return;
    const raf = window.requestAnimationFrame(() => {
      if (mode === 'word') wordInputRef.current?.focus({preventScroll: true});
      else if (mode === 'rewrite') rewriteInputRef.current?.focus({preventScroll: true});
      else if (mode === 'cloze' && blankTokens[0]) {
        clozeRefs.current[blankTokens[0].id]?.focus({preventScroll: true});
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [mode, sentenceIdx, sessionDone, completedCurr, blankTokens]);

  function resetPerSentence() {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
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
    if (sentenceIdx < sentences.length - 1) setSentenceIdx((i) => i + 1);
    else setSessionDone(true);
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

  // ---- Mode 1: Word-by-word (safe for Vietnamese Telex/VNI & English) ----
  function submitCurrentWord(rawOverride?: string) {
    if (completedCurr || !current) return;
    const trimmed = (rawOverride ?? wordInput).trim();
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

  // ---- Mode 2: Rewrite full sentence ----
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

  function handleSmartHint() {
    if (!current || completedCurr) return;
    if (mode === 'word') {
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

  async function handleExplain() {
    if (!current || explainCache[current.id]) return;
    setExplainError('');
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setExplainError('Đang ngoại tuyến — cần kết nối mạng để phân tích câu.');
      return;
    }
    setIsExplaining(true);
    try {
      const resp = await fetch('/api/explain-sentence', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify({english: current.english, vietnamese: current.vietnamese}),
      });
      const contentType = resp.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await resp.json() : null;
      if (!resp.ok || !data) {
        setExplainError(data?.error || `Không thể phân tích câu lúc này (mã ${resp.status}).`);
        return;
      }
      setExplainCache((prev) => ({...prev, [current.id]: data}));
    } catch {
      setExplainError('Không kết nối được máy chủ phân tích câu.');
    } finally {
      setIsExplaining(false);
    }
  }

  const getTokenMeaning = useCallback(
    (core: string): string | undefined => {
      if (isVi) return undefined;
      const low = core.toLowerCase();
      for (const seg of glossSegments) {
        if (!seg.meaning) continue;
        if (seg.text.toLowerCase() === low || seg.text.toLowerCase().includes(low)) {
          return seg.meaning;
        }
      }
      return undefined;
    },
    [isVi, glossSegments],
  );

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
  const lockedLen = wordLocked.length;

  if (!current) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-ink-muted">
        Bài học này chưa có câu nào.
      </div>
    );
  }

  if (sessionDone) {
    const nextMode = NEXT_MODE[mode];
    const nextModeInfo = MODES.find((m) => m.id === nextMode);
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 animate-fade-up">
        <div className="rounded-2xl border border-line bg-surface p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ok-soft text-ok">
            <Check className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
            Hoàn thành bài luyện!
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            {isReviewSession ? reviewTitle || 'Phiên ôn tập câu hay sai' : lesson.title}
          </p>
          <div className="mt-6 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-canvas py-4">
            <div>
              <div className="font-mono text-xl font-semibold text-ink tabular-nums">
                {sessionCompletedCount}/{sentences.length}
              </div>
              <div className="text-xs text-ink-subtle">Hoàn thành</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-ink tabular-nums">{accuracy}%</div>
              <div className="text-xs text-ink-subtle">Chính xác</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-ink tabular-nums">
                {sessionMistakes}
              </div>
              <div className="text-xs text-ink-subtle">Lỗi gõ</div>
            </div>
          </div>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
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
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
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
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              <RotateCcw className="h-4 w-4" />
              Luyện lại
            </button>
            {isReviewSession && onExitReview && (
              <button
                type="button"
                onClick={onExitReview}
                className="min-h-[44px] rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink-muted hover:text-ink"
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

  return (
    <div className="space-y-4">
      {/* Compact bar: Lesson Title + Mode Segmented Switcher */}
      <div className="flex flex-col gap-3 border-b border-line pb-3.5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-subtle tabular-nums">
            <span>{isVi ? 'Tiếng Việt' : 'Tiếng Anh'}</span>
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
                  Thoát ôn lỗi
                </button>
              </>
            )}
          </div>
          <h2 className="mt-0.5 truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">
            {isReviewSession ? reviewTitle || 'Ôn tập câu hay sai' : lesson.title}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Chế độ luyện gõ"
          className="flex w-full rounded-lg bg-surface-subtle p-1 lg:w-auto lg:shrink-0"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => onModeChange(m.id)}
              className={`min-h-[38px] flex-1 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap lg:flex-none ${
                mode === m.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* MAIN STAGE */}
        <div className="space-y-4 lg:col-span-8">
          <div className="h-1 w-full overflow-hidden rounded-full bg-line">
            <div
              className="gpu-layer h-full origin-left bg-accent transition-transform duration-200"
              style={{transform: `scaleX(${Math.max(progressPct, 2) / 100})`}}
            />
          </div>

          <section
            ref={stageBoxRef}
            className={`gpu-layer rounded-2xl border bg-surface p-4 transition-colors sm:p-6 ${
              completedCurr ? 'border-emerald-300' : 'border-line'
            }`}
          >
            {/* Prompt / Cue */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-ink-subtle sm:text-xs">
                  {isVi ? 'Gợi ý ý chính' : 'Nghĩa tiếng Việt'}
                </div>
                <p className="mt-1 text-[16px] font-medium leading-relaxed text-ink sm:text-[18px]">
                  {translation}
                </p>
              </div>
              {!isVi && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakEnglish(current.english, settings.speechRate)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent whitespace-nowrap"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Nghe</span>
                  </button>
                  <select
                    aria-label="Tốc độ đọc"
                    value={settings.speechRate}
                    onChange={(e) => onUpdateSettings({speechRate: Number(e.target.value)})}
                    className="min-h-[40px] rounded-lg border border-line bg-canvas px-2 font-mono text-xs text-ink-muted"
                  >
                    <option value={0.75}>0.75x</option>
                    <option value={1}>1.0x</option>
                    <option value={1.2}>1.2x</option>
                  </select>
                </div>
              )}
            </div>

            <div className="my-4 border-t border-line" />

            {/* MODE 1: WORD BY WORD */}
            {mode === 'word' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-ink-subtle">
                    {isVi
                      ? 'Gõ từng từ tiếng Việt rồi nhấn Space / Enter (an toàn Telex/VNI)'
                      : 'Gõ từng từ rồi nhấn Space / Enter'}
                  </span>
                  <div className="flex items-center gap-2">
                    {!isVi && (
                      <button
                        type="button"
                        onClick={() => setShowInlineGloss((g) => !g)}
                        className={`rounded px-2 py-1 text-xs font-medium whitespace-nowrap ${
                          showInlineGloss ? 'bg-ok-soft text-ok' : 'text-ink-subtle hover:text-ink'
                        }`}
                      >
                        {showInlineGloss ? 'Nghĩa trên từ: Bật' : 'Nghĩa trên từ: Tắt'}
                      </button>
                    )}
                    <span className="font-mono text-xs text-ink-subtle tabular-nums">
                      {wordLocked.trim() ? wordLocked.trim().split(/\s+/).length : 0}/
                      {target.split(/\s+/).filter(Boolean).length} từ
                    </span>
                  </div>
                </div>

                {/* Locked words with faint Vietnamese glosses for EN */}
                <div className="mt-2.5 min-h-[88px] rounded-xl border border-line bg-canvas px-3.5 py-4 sm:px-4">
                  {lockedLen > 0 ? (
                    isVi ? (
                      <p className="font-serif text-lg leading-relaxed text-ok sm:text-xl">
                        {wordLocked}
                        {!completedCurr && (
                          <span className="ml-1 inline-block h-5 w-0.5 bg-accent align-middle animate-caret" />
                        )}
                      </p>
                    ) : (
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
                                className="mr-[0.06em] inline-flex flex-col items-start justify-end"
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
                    )
                  ) : (
                    <span className="text-sm text-ink-subtle">
                      {isVi
                        ? 'Gõ từ đầu tiên của câu ở ô bên dưới...'
                        : 'Gõ từ đầu tiên — nghĩa mờ sẽ hiện trên đầu mỗi từ đúng.'}
                    </span>
                  )}

                  {(peekActive || showFirstLetterHint) && !completedCurr && (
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
                      onCompositionStart={() => setIsComposing(true)}
                      onCompositionEnd={(e) => {
                        setIsComposing(false);
                        const val = e.currentTarget.value;
                        if (val.endsWith(' ') && val.trim()) {
                          submitCurrentWord(val);
                        }
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!isComposing && val.endsWith(' ') && val.trim().length > 0) {
                          submitCurrentWord(val);
                        } else {
                          setWordInput(val);
                          if (wordError) setWordError(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (isComposing) return;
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

            {/* MODE 2: REWRITE FULL SENTENCE */}
            {mode === 'rewrite' && (
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                  <span>Nhớ ý gợi ý và viết lại cả câu</span>
                  <span className="font-mono tabular-nums">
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
                  placeholder={isVi ? 'Viết lại câu tiếng Việt...' : 'Viết lại câu tiếng Anh...'}
                  className={`mt-2.5 w-full rounded-xl border bg-canvas px-3.5 py-3 font-serif text-base leading-relaxed text-ink placeholder:font-sans placeholder:text-sm placeholder:text-ink-subtle focus:bg-surface focus:outline-none sm:text-lg ${
                    completedCurr
                      ? 'border-emerald-300 bg-ok-soft text-ok'
                      : 'border-line focus:border-accent'
                  }`}
                />

                {!completedCurr && (
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="hidden text-xs text-ink-subtle sm:inline">
                      Nhấn Enter để kiểm tra
                    </span>
                    <button
                      type="button"
                      onClick={submitRewrite}
                      className="min-h-[44px] w-full rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto whitespace-nowrap"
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

            {/* MODE 3: CLOZE */}
            {mode === 'cloze' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-ink-subtle">Điền các từ còn thiếu</span>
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
                          {!isVi && showInlineGloss && (
                            <span className="mb-0.5 min-h-[14px] max-w-[120px] truncate font-sans text-[10px] leading-[14px] text-ink-subtle/60">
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
                        {!isVi && showInlineGloss && (
                          <span
                            className={`mb-0.5 min-h-[14px] max-w-[140px] truncate font-sans text-[10px] leading-[14px] ${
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

            {completedCurr && (
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-ok-soft px-3.5 py-2.5 animate-fade-up">
                <div className="flex items-center gap-2 text-sm font-semibold text-ok">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>Chính xác!</span>
                </div>
                <button
                  type="button"
                  onClick={goNextSentence}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-ok px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                >
                  {sentenceIdx < sentences.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Action Toolbar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSmartHint}
                  disabled={completedCurr}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-50 whitespace-nowrap"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-warn" />
                  Gợi ý
                </button>
                <button
                  type="button"
                  onClick={() => setPeekActive((p) => !p)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle whitespace-nowrap"
                >
                  {peekActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {peekActive ? 'Ẩn gốc' : 'Xem gốc'}
                </button>
                <button
                  type="button"
                  onClick={handleExplain}
                  disabled={isExplaining}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-60 whitespace-nowrap"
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
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-ink disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={resetPerSentence}
                  aria-label="Làm lại câu"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-ink"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNextSentence}
                  aria-label="Câu tiếp theo"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-ink"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>

          {explainError && (
            <div className="rounded-xl border border-red-200 bg-err-soft px-4 py-3 text-xs text-err">
              {explainError}
            </div>
          )}

          {currExplain && (
            <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 animate-fade-up">
              <h3 className="text-sm font-semibold text-ink">Phân tích giúp nhớ nhanh</h3>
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

          {/* Mobile Drawer */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((o) => !o)}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink"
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
              <div className="mt-3 space-y-3 rounded-xl border border-line bg-surface p-4 animate-fade-up">
                <SentenceRoadmap
                  lessonId={lesson.id}
                  sentences={sentences}
                  activeIdx={sentenceIdx}
                  completedIds={completedIds}
                  masteryMap={masteryMap}
                  onJump={handleJumpSentence}
                />
                <div className="divide-y divide-line border-t border-line pt-2">
                  {[
                    {key: 'autoAdvance' as const, label: 'Tự chuyển câu khi đúng', checked: settings.autoAdvance},
                    {key: 'strictPunctuation' as const, label: 'Kiểm tra chặt dấu câu', checked: settings.strictPunctuation},
                    {key: 'strictRewriteReset' as const, label: 'Xóa gõ lại khi sai (Cả câu)', checked: settings.strictRewriteReset},
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex min-h-[42px] cursor-pointer items-center justify-between text-xs text-ink-muted"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => onUpdateSettings({[item.key]: e.target.checked})}
                        className="h-4 w-4 accent-accent"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {lesson.vocabulary.length > 0 && (
            <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              <button
                type="button"
                onClick={() => setShowVocabPanel((v) => !v)}
                className="flex min-h-[34px] w-full items-center justify-between text-left"
              >
                <span className="text-sm font-semibold text-ink">
                  Từ khóa & cụm từ trong bài ({lesson.vocabulary.length})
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
                        {isVi ? (
                          <strong className="font-serif text-accent">{v.term}</strong>
                        ) : (
                          <button
                            type="button"
                            onClick={() => speakEnglish(v.term, settings.speechRate)}
                            className="inline-flex items-center gap-1 font-serif font-semibold text-accent hover:underline"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            {v.term}
                          </button>
                        )}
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

        {/* DESKTOP SIDEBAR */}
        <aside className="hidden space-y-5 lg:col-span-4 lg:block">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h3 className="text-sm font-semibold text-ink">Kết quả phiên học</h3>
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
              <div>
                <div className="font-mono text-xl font-semibold text-ink tabular-nums">{accuracy}%</div>
                <div className="text-[11px] text-ink-subtle">Chính xác</div>
              </div>
              <div>
                <div className="font-mono text-xl font-semibold text-ink tabular-nums">{wpm}</div>
                <div className="text-[11px] text-ink-subtle">Từ/phút</div>
              </div>
              <div>
                <div className="font-mono text-xl font-semibold text-ink tabular-nums">{streak}</div>
                <div className="text-[11px] text-ink-subtle">Chuỗi đúng</div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <h3 className="text-sm font-semibold text-ink">Danh sách câu</h3>
              <span className="font-mono text-xs text-ink-subtle">T · C · Đ</span>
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
            <h3 className="text-sm font-semibold text-ink">Tùy chọn luyện tập</h3>
            <div className="mt-3 divide-y divide-line border-t border-line">
              {[
                {key: 'autoAdvance' as const, label: 'Tự chuyển câu khi đúng', checked: settings.autoAdvance},
                {key: 'strictPunctuation' as const, label: 'Kiểm tra chặt dấu câu', checked: settings.strictPunctuation},
                {key: 'strictRewriteReset' as const, label: 'Xóa gõ lại khi sai (Cả câu)', checked: settings.strictRewriteReset},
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
                    className="h-4 w-4 accent-accent"
                  />
                </label>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
