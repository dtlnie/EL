import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  BookOpen,
  Compass,
  FolderOpen,
  Keyboard,
  Mic,
  Plus,
  Sigma,
} from 'lucide-react';
import {FormulaStudio} from './components/FormulaStudio';
import {ImportView} from './components/ImportView';
import {LibraryView} from './components/LibraryView';
import {MemoryPalaceView} from './components/MemoryPalaceView';
import {MistakesView} from './components/MistakesView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {RecallView} from './components/RecallView';
import {StudyStage} from './components/StudyStage';
import {SEED_FORMULAS} from './data/seedFormulas';
import {SEED_LESSONS} from './data/seedLessons';
import {SEED_PALACE_HOUSES} from './data/seedPalaceHouses';
import type {
  AppTab,
  FormulaItem,
  Lesson,
  LessonLanguage,
  MistakeRecord,
  PalaceHouse,
  SentenceMastery,
  SentencePair,
  StudyMode,
  StudySettings,
} from './types';
import {stopSpeaking} from './utils/text';

type TypingSubView = 'study' | 'import' | 'library' | 'mistakes';

const STORAGE_KEYS = {
  lessons: 'luyencau_lessons_v1',
  activeLessonId: 'luyencau_active_lesson_v1',
  mastery: 'luyencau_mastery_v1',
  mistakes: 'luyencau_mistakes_v1',
  settings: 'luyencau_settings_v1',
  formulas: 'luyencau_formulas_v1',
  palaceHouses: 'luyencau_palace_houses_v1',
};

const DEFAULT_SETTINGS: StudySettings = {
  autoAdvance: true,
  strictPunctuation: false,
  strictRewriteReset: false,
  autoSpeakOnNext: false,
  speechRate: 1,
  hintLevel: 'ghost',
  clozeRatio: 0.3,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeStudyMode(raw: string | undefined): StudyMode {
  if (raw === 'rewrite' || raw === 'cloze' || raw === 'word') return raw;
  return 'word';
}

export default function App() {
  const [lessons, setLessons] = useState<Lesson[]>(() => {
    const saved = readStorage<Lesson[]>(STORAGE_KEYS.lessons, []);
    if (!Array.isArray(saved) || saved.length === 0) return SEED_LESSONS;
    const updatedSaved = saved.map((l) => {
      if (!l.isBuiltin) return l;
      const freshSeed = SEED_LESSONS.find((s) => s.id === l.id);
      if (!freshSeed) return l;
      return {
        ...freshSeed,
        lastStudiedAt: l.lastStudiedAt,
      };
    });
    const missingSeeds = SEED_LESSONS.filter(
      (seed) => !updatedSaved.some((existing) => existing.id === seed.id),
    );
    return [...missingSeeds, ...updatedSaved];
  });

  const [formulas, setFormulas] = useState<FormulaItem[]>(() => {
    const saved = readStorage<FormulaItem[]>(STORAGE_KEYS.formulas, []);
    if (!Array.isArray(saved) || saved.length === 0) return SEED_FORMULAS;
    const updatedSaved = saved.map((item) => {
      if (!item.isBuiltin) return item;
      const fresh = SEED_FORMULAS.find((s) => s.id === item.id);
      return fresh ?? item;
    });
    const missingSeeds = SEED_FORMULAS.filter(
      (seed) => !updatedSaved.some((existing) => existing.id === seed.id),
    );
    return [...missingSeeds, ...updatedSaved];
  });

  const [palaceHouses, setPalaceHouses] = useState<PalaceHouse[]>(() => {
    const saved = readStorage<PalaceHouse[]>(STORAGE_KEYS.palaceHouses, []);
    if (!Array.isArray(saved) || saved.length === 0) return SEED_PALACE_HOUSES;
    const updatedSaved = saved.map((h) => {
      if (!h.isBuiltin) return h;
      const fresh = SEED_PALACE_HOUSES.find((s) => s.id === h.id);
      if (!fresh) return h;
      return {
        ...fresh,
        slots: fresh.slots.map((fs) => {
          const prevSlot = h.slots.find((ps) => ps.anchorId === fs.anchorId);
          return prevSlot ? {...fs, hook: prevSlot.hook, recalled: prevSlot.recalled} : fs;
        }),
      };
    });
    const missingSeeds = SEED_PALACE_HOUSES.filter(
      (seed) => !updatedSaved.some((existing) => existing.id === seed.id),
    );
    return [...missingSeeds, ...updatedSaved];
  });

  const [activeLessonId, setActiveLessonId] = useState<string>(() => {
    const savedId = readStorage<string>(STORAGE_KEYS.activeLessonId, '');
    return savedId || SEED_LESSONS[0].id;
  });

  const [masteryMap, setMasteryMap] = useState<Record<string, SentenceMastery>>(() =>
    readStorage<Record<string, SentenceMastery>>(STORAGE_KEYS.mastery, {}),
  );

  const [mistakes, setMistakes] = useState<MistakeRecord[]>(() => {
    const saved = readStorage<MistakeRecord[]>(STORAGE_KEYS.mistakes, []);
    if (!Array.isArray(saved)) return [];
    return saved.map((m) => ({
      ...m,
      mode: normalizeStudyMode(m.mode as unknown as string),
    }));
  });

  const [settings, setSettings] = useState<StudySettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<StudySettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [activeTab, setActiveTab] = useState<AppTab>('typing');
  const [typingSubView, setTypingSubView] = useState<TypingSubView>('study');
  const [mode, setMode] = useState<StudyMode>('word');
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [reviewLesson, setReviewLesson] = useState<Lesson | null>(null);
  const [initialSentenceId, setInitialSentenceId] = useState<string | null>(null);
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    const onUpdateAvailable = () => setUpdateReady(true);
    window.addEventListener('pwa-update-available', onUpdateAvailable);
    return () => window.removeEventListener('pwa-update-available', onUpdateAvailable);
  }, []);

  const handleApplyUpdate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('pwa-apply-update'));
    window.setTimeout(() => {
      window.location.reload();
    }, 300);
  }, []);

  // Debounced localStorage writes so typing stays strictly at 120fps without main-thread JSON stalls
  const saveTimerRef = useRef<number | null>(null);
  const latestStateRef = useRef({
    lessons,
    formulas,
    palaceHouses,
    activeLessonId,
    masteryMap,
    mistakes,
    settings,
  });
  latestStateRef.current = {
    lessons,
    formulas,
    palaceHouses,
    activeLessonId,
    masteryMap,
    mistakes,
    settings,
  };

  const flushStorage = useCallback(() => {
    const state = latestStateRef.current;
    try {
      localStorage.setItem(STORAGE_KEYS.lessons, JSON.stringify(state.lessons));
      localStorage.setItem(STORAGE_KEYS.formulas, JSON.stringify(state.formulas));
      localStorage.setItem(STORAGE_KEYS.palaceHouses, JSON.stringify(state.palaceHouses));
      localStorage.setItem(STORAGE_KEYS.activeLessonId, JSON.stringify(state.activeLessonId));
      localStorage.setItem(STORAGE_KEYS.mastery, JSON.stringify(state.masteryMap));
      localStorage.setItem(STORAGE_KEYS.mistakes, JSON.stringify(state.mistakes));
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(flushStorage, 700);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [
    lessons,
    formulas,
    palaceHouses,
    activeLessonId,
    masteryMap,
    mistakes,
    settings,
    flushStorage,
  ]);

  useEffect(() => {
    window.addEventListener('pagehide', flushStorage);
    return () => {
      window.removeEventListener('pagehide', flushStorage);
      flushStorage();
    };
  }, [flushStorage]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === activeLessonId) ?? lessons[0],
    [lessons, activeLessonId],
  );

  const activeLanguage: LessonLanguage = activeLesson?.language === 'vi' ? 'vi' : 'en';

  const switchTab = useCallback((nextTab: AppTab) => {
    stopSpeaking();
    setActiveTab(nextTab);
    if (nextTab !== 'typing') {
      setEditingLesson(null);
    }
  }, []);

  const switchTypingSubView = useCallback((next: TypingSubView) => {
    stopSpeaking();
    if (next !== 'import') setEditingLesson(null);
    if (next !== 'study') {
      setReviewLesson(null);
      setInitialSentenceId(null);
    }
    setActiveTab('typing');
    setTypingSubView(next);
  }, []);

  const handleQuickSwitchLanguage = useCallback(
    (lang: LessonLanguage) => {
      if (activeLanguage === lang) return;
      const target = lessons.find((l) => (l.language === 'vi' ? 'vi' : 'en') === lang);
      if (target) {
        setActiveLessonId(target.id);
        setReviewLesson(null);
        setInitialSentenceId(null);
        setLessons((prev) =>
          prev.map((l) => (l.id === target.id ? {...l, lastStudiedAt: Date.now()} : l)),
        );
      }
    },
    [activeLanguage, lessons],
  );

  const handleSaveAndStudy = useCallback((lesson: Lesson) => {
    setLessons((prev) => {
      const exists = prev.some((l) => l.id === lesson.id);
      return exists ? prev.map((l) => (l.id === lesson.id ? lesson : l)) : [lesson, ...prev];
    });
    setActiveLessonId(lesson.id);
    setEditingLesson(null);
    setReviewLesson(null);
    setInitialSentenceId(null);
    setMode('word');
    setActiveTab('typing');
    setTypingSubView('study');
  }, []);

  const handleSelectLesson = useCallback((lessonId: string) => {
    setActiveLessonId(lessonId);
    setReviewLesson(null);
    setInitialSentenceId(null);
    setLessons((prev) =>
      prev.map((l) => (l.id === lessonId ? {...l, lastStudiedAt: Date.now()} : l)),
    );
    setActiveTab('typing');
    setTypingSubView('study');
  }, []);

  const handleDeleteLesson = useCallback(
    (lessonId: string) => {
      setLessons((prev) => {
        const next = prev.filter((l) => l.id !== lessonId);
        if (next.length > 0 && activeLessonId === lessonId) {
          setActiveLessonId(next[0].id);
        }
        return next.length > 0 ? next : prev;
      });
    },
    [activeLessonId],
  );

  const handleAddFormulas = useCallback((items: FormulaItem[]) => {
    if (items.length === 0) return;
    setFormulas((prev) => [...items, ...prev]);
  }, []);

  const handleDeleteFormula = useCallback((id: string) => {
    setFormulas((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<StudySettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  }, []);

  const handleRecordSuccess = useCallback(
    (lesson: Lesson, sentence: SentencePair, studyMode: StudyMode, hadMistake: boolean) => {
      const matchedMistake = latestStateRef.current.mistakes.find(
        (m) => m.sentenceId === sentence.id && m.english === sentence.english,
      );
      const targetLessonId = matchedMistake ? matchedMistake.lessonId : lesson.id;
      const key = `${targetLessonId}::${sentence.id}`;

      setMasteryMap((prev) => {
        const curr = prev[key] ?? {attempts: 0, mistakes: 0};
        return {
          ...prev,
          [key]: {
            ...curr,
            [studyMode]: true,
            attempts: curr.attempts + 1,
          },
        };
      });

      setLessons((prev) =>
        prev.map((l) => (l.id === targetLessonId ? {...l, lastStudiedAt: Date.now()} : l)),
      );

      if (reviewLesson && !hadMistake) {
        setMistakes((prev) => prev.filter((m) => m.key !== key));
      }
    },
    [reviewLesson],
  );

  const handleRecordMistake = useCallback(
    (lesson: Lesson, sentence: SentencePair, studyMode: StudyMode, wrongSample: string) => {
      const existing = latestStateRef.current.mistakes.find(
        (m) => m.sentenceId === sentence.id && m.english === sentence.english,
      );
      const targetLessonId = existing ? existing.lessonId : lesson.id;
      const targetLessonTitle = existing ? existing.lessonTitle : lesson.title;
      const key = `${targetLessonId}::${sentence.id}`;

      setMasteryMap((prev) => {
        const curr = prev[key] ?? {attempts: 0, mistakes: 0};
        return {
          ...prev,
          [key]: {
            ...curr,
            mistakes: curr.mistakes + 1,
          },
        };
      });

      setMistakes((prev) => {
        const idx = prev.findIndex((m) => m.key === key);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            mode: studyMode,
            wrongSample: wrongSample.slice(0, 220),
            count: updated[idx].count + 1,
            lastAt: Date.now(),
          };
          return updated;
        }
        return [
          {
            key,
            lessonId: targetLessonId,
            lessonTitle: targetLessonTitle,
            sentenceId: sentence.id,
            english: sentence.english,
            vietnamese: sentence.vietnamese,
            mode: studyMode,
            wrongSample: wrongSample.slice(0, 220),
            count: 1,
            lastAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [],
  );

  const handleReviewAllMistakes = useCallback(() => {
    if (mistakes.length === 0) return;
    const sorted = [...mistakes].sort((a, b) => b.count - a.count || b.lastAt - a.lastAt);
    const tempLesson: Lesson = {
      id: 'review_mistakes_session',
      title: `Ôn tập ${sorted.length} câu hay sai`,
      language: 'en',
      createdAt: Date.now(),
      sentences: sorted.map((m) => ({
        id: m.sentenceId,
        english: m.english,
        vietnamese: m.vietnamese,
      })),
      vocabulary: [],
    };
    setReviewLesson(tempLesson);
    setInitialSentenceId(null);
    setMode('word');
    setActiveTab('typing');
    setTypingSubView('study');
  }, [mistakes]);

  const handlePracticeOneMistake = useCallback(
    (record: MistakeRecord) => {
      const foundLesson = lessons.find((l) => l.id === record.lessonId);
      const safeMode = normalizeStudyMode(record.mode as unknown as string);
      if (foundLesson) {
        setActiveLessonId(foundLesson.id);
        setReviewLesson(null);
        setInitialSentenceId(record.sentenceId);
        setMode(safeMode);
        setActiveTab('typing');
        setTypingSubView('study');
      } else {
        setReviewLesson({
          id: 'review_single_mistake',
          title: 'Luyện lại câu hay sai',
          language: 'en',
          createdAt: Date.now(),
          sentences: [
            {id: record.sentenceId, english: record.english, vietnamese: record.vietnamese},
          ],
          vocabulary: [],
        });
        setInitialSentenceId(null);
        setMode(safeMode);
        setActiveTab('typing');
        setTypingSubView('study');
      }
    },
    [lessons],
  );

  const mainTabs: {id: AppTab; label: string; shortLabel: string; icon: typeof Keyboard}[] = [
    {id: 'typing', label: 'Luyện gõ', shortLabel: 'Luyện gõ', icon: Keyboard},
    {id: 'formulas', label: 'Công thức 11', shortLabel: 'Công thức', icon: Sigma},
    {id: 'palace', label: 'Hồi hải mã', shortLabel: 'Hồi hải mã', icon: Compass},
    {id: 'recall', label: 'Đọc & Nhớ', shortLabel: 'Đọc & Nhớ', icon: Mic},
  ];

  const typingSubItems: {id: TypingSubView; label: string; icon: typeof Keyboard}[] = [
    {id: 'study', label: 'Luyện gõ', icon: Keyboard},
    {id: 'import', label: 'Nhập bài', icon: BookOpen},
    {id: 'library', label: 'Thư viện', icon: FolderOpen},
    {
      id: 'mistakes',
      label: mistakes.length > 0 ? `Sổ lỗi (${mistakes.length})` : 'Sổ lỗi',
      icon: AlertCircle,
    },
  ];

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {/* Crisp solid top bar (no backdrop blur so mobile & 120Hz stay locked) */}
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 md:h-16">
          <button
            type="button"
            onClick={() => switchTypingSubView('study')}
            className="text-base font-bold tracking-tight text-ink whitespace-nowrap shrink-0 md:text-lg"
          >
            Luyện câu
          </button>

          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-6 text-sm font-medium md:flex"
          >
            {mainTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-b-2 border-accent font-semibold text-ink'
                    : 'border-b-2 border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => {
                setEditingLesson(null);
                switchTypingSubView('import');
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 md:min-h-[36px] md:gap-1.5 md:px-3.5 md:py-2"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm bài
            </button>
          </div>
        </div>
      </header>

      <main className="pb-20 md:pb-10">
        {updateReady && (
          <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent-soft px-4 py-2.5 text-sm">
              <span className="font-medium text-ink">
                Đã có phiên bản mới với đầy đủ tính năng và bài học mới nhất.
              </span>
              <button
                type="button"
                onClick={handleApplyUpdate}
                className="min-h-[36px] rounded-lg bg-accent px-3.5 py-1 text-xs font-semibold text-white hover:bg-accent-hover whitespace-nowrap shrink-0"
              >
                Cập nhật ngay
              </button>
            </div>
          </div>
        )}

        {activeTab === 'typing' && (
          <>
            {/* Consolidated sub-toolbar inside Luyện gõ */}
            <div className="border-b border-line bg-surface">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {typingSubItems.map((item) => {
                    const Icon = item.icon;
                    const active = typingSubView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => switchTypingSubView(item.id)}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-accent-soft text-accent'
                            : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {typingSubView === 'study' && (
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5">
                      {(
                        [
                          {id: 'en', label: 'EN'},
                          {id: 'vi', label: 'VI'},
                        ] as {id: LessonLanguage; label: string}[]
                      ).map((lang) => (
                        <button
                          key={lang.id}
                          type="button"
                          onClick={() => handleQuickSwitchLanguage(lang.id)}
                          title={
                            lang.id === 'en' ? 'Chuyển sang bài Tiếng Anh' : 'Chuyển sang bài Tiếng Việt'
                          }
                          className={`min-h-[30px] rounded-md px-2.5 text-[11px] font-bold transition-colors ${
                            activeLanguage === lang.id
                              ? 'bg-surface text-accent shadow-xs'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {typingSubView === 'study' && activeLesson && (
              <StudyStage
                lesson={reviewLesson ?? activeLesson}
                isReviewSession={Boolean(reviewLesson)}
                reviewTitle={reviewLesson?.title}
                initialSentenceId={initialSentenceId}
                mode={mode}
                onModeChange={setMode}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                masteryMap={masteryMap}
                onRecordSuccess={handleRecordSuccess}
                onRecordMistake={handleRecordMistake}
                onExitReview={() => {
                  setReviewLesson(null);
                  setInitialSentenceId(null);
                }}
              />
            )}

            {typingSubView === 'import' && (
              <ImportView
                initialLesson={editingLesson}
                defaultLanguage={activeLanguage}
                onSaveAndStudy={handleSaveAndStudy}
                onCancelEdit={
                  editingLesson
                    ? () => {
                        setEditingLesson(null);
                        setTypingSubView('library');
                      }
                    : undefined
                }
              />
            )}

            {typingSubView === 'library' && (
              <LibraryView
                lessons={lessons}
                activeLessonId={activeLessonId}
                masteryMap={masteryMap}
                onSelectLesson={handleSelectLesson}
                onEditLesson={(lesson) => {
                  setEditingLesson(lesson);
                  setTypingSubView('import');
                }}
                onDeleteLesson={handleDeleteLesson}
                onOpenImport={() => {
                  setEditingLesson(null);
                  setTypingSubView('import');
                }}
              />
            )}

            {typingSubView === 'mistakes' && (
              <MistakesView
                mistakes={mistakes}
                onReviewAll={handleReviewAllMistakes}
                onPracticeOne={handlePracticeOneMistake}
                onRemoveMistake={(key) => setMistakes((prev) => prev.filter((m) => m.key !== key))}
                onClearAll={() => setMistakes([])}
              />
            )}
          </>
        )}

        {activeTab === 'formulas' && (
          <FormulaStudio
            formulas={formulas}
            onAddFormulas={handleAddFormulas}
            onDeleteFormula={handleDeleteFormula}
          />
        )}

        {activeTab === 'palace' && (
          <MemoryPalaceView
            lessons={lessons}
            formulas={formulas}
            houses={palaceHouses}
            onSaveHouses={setPalaceHouses}
          />
        )}

        {activeTab === 'recall' && <RecallView lessons={lessons} />}
      </main>

      {/* Mobile Bottom Thumb Navigation Bar (4 primary tabs) */}
      <nav
        aria-label="Điều hướng di động"
        className="safe-pb fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-surface md:hidden"
      >
        {mainTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 pt-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active ? 'font-semibold text-accent' : 'text-ink-subtle'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.25 : 1.75} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
