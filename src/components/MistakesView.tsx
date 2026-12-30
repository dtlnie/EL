import {ArrowRight, RotateCcw, Trash2, Volume2} from 'lucide-react';
import type {MistakeRecord, StudyMode} from '../types';
import {formatRelativeDate, getCharDiff, speakEnglish} from '../utils/text';

interface MistakesViewProps {
  mistakes: MistakeRecord[];
  onReviewAll: () => void;
  onPracticeOne: (record: MistakeRecord) => void;
  onRemoveMistake: (key: string) => void;
  onClearAll: () => void;
}

const MODE_LABEL: Record<StudyMode, string> = {
  char: 'Ký tự',
  word: 'Từng từ',
  cloze: 'Điền từ',
  rewrite: 'Viết lại',
};

export function MistakesView({
  mistakes,
  onReviewAll,
  onPracticeOne,
  onRemoveMistake,
  onClearAll,
}: MistakesViewProps) {
  const sorted = [...mistakes].sort((a, b) => b.count - a.count || b.lastAt - a.lastAt);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Sổ tay câu hay sai
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Hệ thống tự ghi lại những câu bạn gõ nhầm để bạn tập trung ôn đúng chỗ yếu.
          </p>
        </div>

        {sorted.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0"
            >
              Xóa danh sách
            </button>
            <button
              type="button"
              onClick={onReviewAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Ôn tập {sorted.length} câu yếu
            </button>
          </div>
        )}
      </div>

      {sorted.length === 0 ? (
        <div className="mt-10 rounded-xl border border-line bg-surface p-10 text-center">
          <h2 className="text-lg font-semibold text-ink">Chưa có lỗi nào được ghi nhận</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Trong lúc luyện tập, bất kỳ câu nào gõ sai sẽ tự động xuất hiện tại đây để bạn ôn lại nhanh.
          </p>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
          {sorted.map((item) => {
            const diff = item.wrongSample ? getCharDiff(item.english, item.wrongSample) : [];
            return (
              <div key={item.key} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle tabular-nums">
                  <span>
                    {item.lessonTitle} · Chế độ {MODE_LABEL[item.mode]} · Sai {item.count} lần ·{' '}
                    {formatRelativeDate(item.lastAt)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speakEnglish(item.english)}
                      title="Nghe câu đúng"
                      className="rounded p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-accent"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveMistake(item.key)}
                      title="Đã thuộc, bỏ khỏi sổ lỗi"
                      className="rounded p-1.5 text-ink-subtle hover:bg-err-soft hover:text-err"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-2 font-serif text-lg text-ink">{item.english}</p>
                <p className="mt-1 text-sm text-ink-muted">{item.vietnamese}</p>

                {diff.length > 0 && (
                  <div className="mt-3 rounded-lg border border-line bg-canvas px-3 py-2 text-xs">
                    <span className="mr-2 font-medium text-ink-subtle">Lần gõ sai gần nhất:</span>
                    <span className="font-mono">
                      {diff.map((d, i) => (
                        <span
                          key={i}
                          className={
                            d.status === 'correct'
                              ? 'text-ok'
                              : 'rounded-[2px] bg-err-soft px-0.5 text-err underline decoration-err'
                          }
                        >
                          {d.char}
                        </span>
                      ))}
                    </span>
                  </div>
                )}

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => onPracticeOne(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                  >
                    Luyện lại câu này
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
