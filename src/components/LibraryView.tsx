import {useState} from 'react';
import {ArrowRight, Pencil, Plus, RefreshCw, Trash2, Volume2} from 'lucide-react';
import type {Lesson, SentenceMastery} from '../types';
import {formatRelativeDate, speakEnglish} from '../utils/text';

interface LibraryViewProps {
  lessons: Lesson[];
  activeLessonId: string;
  masteryMap: Record<string, SentenceMastery>;
  onSelectLesson: (lessonId: string) => void;
  onEditLesson: (lesson: Lesson) => void;
  onDeleteLesson: (lessonId: string) => void;
  onOpenImport: () => void;
}

export function LibraryView({
  lessons,
  activeLessonId,
  masteryMap,
  onSelectLesson,
  onEditLesson,
  onDeleteLesson,
  onOpenImport,
}: LibraryViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedVocabId, setExpandedVocabId] = useState<string | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);

  async function handleForceUpdate() {
    setIsCheckingUpdate(true);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore
    } finally {
      window.location.reload();
    }
  }

  function getLessonStats(lesson: Lesson) {
    let stagesDone = 0;
    const totalStages = lesson.sentences.length * 3;
    let fullyMemorized = 0;
    for (const s of lesson.sentences) {
      const m = masteryMap[`${lesson.id}::${s.id}`];
      if (!m) continue;
      const done = [m.word, m.cloze, m.rewrite].filter(Boolean).length;
      stagesDone += done;
      if (m.rewrite) fullyMemorized++;
    }
    const percent = totalStages > 0 ? Math.round((stagesDone / totalStages) * 100) : 0;
    return {percent, fullyMemorized};
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Thư viện bài học
          </h2>
          <p className="mt-1 text-xs text-ink-muted sm:text-sm">
            Gồm cả bài Tiếng Anh và Tiếng Việt — lưu tự động trên thiết bị.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleForceUpdate}
            disabled={isCheckingUpdate}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
            Cập nhật app
          </button>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Thêm bài mới
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {lessons.map((lesson) => {
          const {percent, fullyMemorized} = getLessonStats(lesson);
          const isActive = lesson.id === activeLessonId;
          const showVocab = expandedVocabId === lesson.id;

          return (
            <article
              key={lesson.id}
              className={`flex flex-col justify-between rounded-xl border bg-surface p-5 transition-colors ${
                isActive ? 'border-accent' : 'border-line hover:border-line-strong'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle tabular-nums">
                  <span>
                    {lesson.language === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh'} ·{' '}
                    {lesson.sentences.length} câu · {formatRelativeDate(lesson.lastStudiedAt)}
                  </span>
                  {isActive && <span className="font-semibold text-accent">Đang học</span>}
                </div>

                <h2 className="mt-2 text-lg font-semibold leading-snug text-ink">
                  {lesson.title}
                </h2>
                {lesson.description && (
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {lesson.description}
                  </p>
                )}

                <p className="mt-3 line-clamp-2 font-serif text-sm italic text-ink-subtle">
                  “{lesson.sentences[0]?.english}”
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
                    <span>Mức độ thành thạo</span>
                    <span>
                      {fullyMemorized}/{lesson.sentences.length} câu thuộc hẳn · {percent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full rounded-full bg-accent transition-transform duration-300 origin-left"
                      style={{transform: `scaleX(${Math.max(percent, 0) / 100})`}}
                    />
                  </div>
                </div>

                {showVocab && lesson.vocabulary.length > 0 && (
                  <div className="mt-4 divide-y divide-line border-t border-line pt-2 animate-fade-up">
                    {lesson.vocabulary.map((v, i) => (
                      <div key={i} className="flex items-baseline justify-between gap-2 py-2 text-xs">
                        <div className="flex items-baseline gap-1.5">
                          <button
                            type="button"
                            onClick={() => speakEnglish(v.term)}
                            className="inline-flex items-center gap-1 font-serif font-semibold text-accent hover:underline"
                          >
                            <Volume2 className="h-3 w-3" />
                            {v.term}
                          </button>
                          <span className="text-ink">— {v.meaning}</span>
                        </div>
                        {v.note && <span className="text-ink-subtle">{v.note}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectLesson(lesson.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {isActive ? 'Tiếp tục học' : 'Học ngay'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {lesson.vocabulary.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedVocabId(showVocab ? null : lesson.id)}
                      className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0"
                    >
                      {showVocab ? 'Ẩn từ vựng' : 'Từ vựng'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditLesson(lesson)}
                    title="Chỉnh sửa bài học"
                    className="rounded-lg p-2 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {lessons.length > 1 && (
                    confirmDeleteId === lesson.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteLesson(lesson.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded bg-err px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded px-2 py-1 text-xs text-ink-muted hover:bg-surface-subtle"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(lesson.id)}
                        title="Xóa bài học"
                        className="rounded-lg p-2 text-ink-subtle hover:bg-err-soft hover:text-err"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
