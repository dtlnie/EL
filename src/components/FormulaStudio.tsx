import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type {FormulaItem, FormulaSubject} from '../types';
import {makeId} from '../utils/text';

interface FormulaStudioProps {
  formulas: FormulaItem[];
  onAddFormulas: (items: FormulaItem[]) => void;
  onDeleteFormula: (id: string) => void;
}

type FormulaMode = 'assemble' | 'missing' | 'scenario';

const SUBJECT_LABEL: Record<FormulaSubject | 'all', string> = {
  all: 'Tất cả',
  math: 'Toán 11',
  physics: 'Vật lý 11',
  chemistry: 'Hóa học 11',
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function vibrateLight() {
  try {
    navigator.vibrate?.(14);
  } catch {
    // ignore
  }
}

export function FormulaStudio({formulas, onAddFormulas, onDeleteFormula}: FormulaStudioProps) {
  const [subjectFilter, setSubjectFilter] = useState<FormulaSubject | 'all'>('all');
  const [mode, setMode] = useState<FormulaMode>('assemble');
  const [idx, setIdx] = useState(0);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  // Quick Import panel
  const [showImport, setShowImport] = useState(false);
  const [rawText, setRawText] = useState('');
  const [importSubject, setImportSubject] = useState<FormulaSubject>('physics');
  const [isExtracting, setIsExtracting] = useState(false);
  const [importMsg, setImportMsg] = useState('');
  const [importErr, setImportErr] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () => (subjectFilter === 'all' ? formulas : formulas.filter((f) => f.subject === subjectFilter)),
    [formulas, subjectFilter],
  );

  const current = filtered[Math.min(idx, Math.max(0, filtered.length - 1))];

  useEffect(() => {
    setIdx(0);
    setPickedIndices([]);
    setSelectedChoice(null);
    setFeedback(null);
  }, [subjectFilter, mode]);

  useEffect(() => {
    setPickedIndices([]);
    setSelectedChoice(null);
    setFeedback(null);
  }, [idx, current?.id]);

  // Shuffled token bank for assemble mode
  const shuffledTokens = useMemo(() => {
    if (!current) return [];
    const base = current.tokens.map((t, i) => ({text: t, origIdx: i}));
    // Add 1-2 subtle distractors from other formulas in same subject
    return shuffleArray(base);
  }, [current]);

  // Multiple choice options for 'missing' mode
  const missingChoices = useMemo(() => {
    if (!current) return [];
    const sameSubject = formulas.filter((f) => f.id !== current.id && f.subject === current.subject);
    const others = shuffleArray(sameSubject)
      .slice(0, 3)
      .map((f) => f.missingAnswer)
      .filter((a) => a && a !== current.missingAnswer);
    const unique = Array.from(new Set([current.missingAnswer, ...others])).slice(0, 4);
    while (unique.length < 4 && formulas.length > unique.length) {
      const candidate = formulas[unique.length]?.missingAnswer;
      if (candidate && !unique.includes(candidate)) unique.push(candidate);
      else break;
    }
    return shuffleArray(unique);
  }, [current, formulas]);

  // Multiple choice options for 'scenario' mode
  const scenarioChoices = useMemo(() => {
    if (!current) return [];
    const pool = formulas.filter((f) => f.id !== current.id);
    const sameSub = pool.filter((f) => f.subject === current.subject);
    const source = sameSub.length >= 3 ? sameSub : pool;
    const distractors = shuffleArray(source)
      .slice(0, 3)
      .map((f) => f.formula);
    return shuffleArray(Array.from(new Set([current.formula, ...distractors])).slice(0, 4));
  }, [current, formulas]);

  function handlePickToken(bankIdx: number) {
    if (feedback === 'correct' || !current) return;
    if (pickedIndices.includes(bankIdx)) return;

    const nextPicked = [...pickedIndices, bankIdx];
    const nextPos = nextPicked.length - 1;
    const chosenText = shuffledTokens[bankIdx].text;
    const expectedText = current.tokens[nextPos];

    if (chosenText === expectedText) {
      setPickedIndices(nextPicked);
      setFeedback(null);
      if (nextPicked.length === current.tokens.length) {
        setFeedback('correct');
        setMasteredIds((m) => (m.includes(current.id) ? m : [...m, current.id]));
      }
    } else {
      vibrateLight();
      setFeedback('wrong');
      window.setTimeout(() => {
        setFeedback((curr) => (curr === 'wrong' ? null : curr));
      }, 450);
    }
  }

  function handlePickChoice(choice: string, expected: string) {
    if (!current) return;
    setSelectedChoice(choice);
    if (choice === expected) {
      setFeedback('correct');
      setMasteredIds((m) => (m.includes(current.id) ? m : [...m, current.id]));
    } else {
      vibrateLight();
      setFeedback('wrong');
    }
  }

  async function extractFromPayload(payload: {text?: string; imageBase64?: string; imageMimeType?: string}) {
    setImportErr('');
    setImportMsg('');
    setIsExtracting(true);
    try {
      const resp = await fetch('/api/extract-formulas', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify({...payload, defaultSubject: importSubject}),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await resp.json() : null;
      if (!resp.ok || !data || !Array.isArray(data.formulas) || data.formulas.length === 0) {
        setImportErr(
          data?.error || 'Không trích xuất được công thức. Hãy thử dán chữ rõ hơn hoặc chụp ảnh nét hơn.',
        );
        return;
      }
      const normalized: FormulaItem[] = data.formulas.map((f: Partial<FormulaItem>) => ({
        id: makeId('f'),
        subject:
          f.subject === 'physics' || f.subject === 'chemistry' || f.subject === 'math'
            ? f.subject
            : importSubject,
        topic: (f.topic || 'Đề cương của tôi').trim(),
        name: (f.name || 'Công thức mới').trim(),
        formula: (f.formula || '').trim(),
        tokens: Array.isArray(f.tokens) && f.tokens.length >= 2 ? f.tokens : (f.formula || '').split(/\s+/).filter(Boolean),
        missingHint: (f.missingHint || 'Ý nghĩa / đơn vị của công thức này?').trim(),
        missingAnswer: (f.missingAnswer || 'Xem lại đề cương').trim(),
        scenario: (f.scenario || 'Áp dụng khi giải bài tập cùng dạng').trim(),
        isBuiltin: false,
      })).filter((f: FormulaItem) => f.formula.length > 0);

      if (normalized.length === 0) {
        setImportErr('Không tìm thấy công thức hợp lệ nào.');
        return;
      }
      onAddFormulas(normalized);
      setImportMsg(`Đã thêm ${normalized.length} công thức mới vào kho ôn tập!`);
      setRawText('');
    } catch {
      setImportErr('Không kết nối được máy chủ trích xuất công thức.');
    } finally {
      setIsExtracting(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const match = result.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        extractFromPayload({imageMimeType: match[1], imageBase64: match[2]});
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  return (
    <div className="mx-auto max-w-5xl px-3.5 py-5 sm:px-6 lg:py-7">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Công thức Toán · Lý · Hóa 11
          </h1>
          <p className="mt-1 text-xs text-ink-muted sm:text-sm">
            Không cần gõ ký hiệu khó — chỉ chạm ghép mảnh, chọn biến/đơn vị hoặc chọn theo dạng bài.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowImport((v) => !v)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm ảnh / văn bản
        </button>
      </div>

      {/* Quick Import Drawer (Text or Photo of exam sheet) */}
      {showImport && (
        <section className="mt-4 rounded-xl border border-line bg-surface p-4 sm:p-5 animate-fade-up">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Nạp công thức từ ảnh đề cương hoặc văn bản</h2>
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className="rounded p-1 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(['math', 'physics', 'chemistry'] as FormulaSubject[]).map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setImportSubject(sub)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  importSubject === sub
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'bg-surface-subtle text-ink-muted hover:text-ink'
                }`}
              >
                {SUBJECT_LABEL[sub]}
              </button>
            ))}
          </div>

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={3}
            placeholder="Dán các công thức cần học (mỗi dòng 1 công thức) hoặc bấm nút tải ảnh bên dưới..."
            className="mt-3 w-full rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-base text-ink placeholder:text-sm placeholder:text-ink-subtle focus:border-accent focus:bg-surface focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExtracting || !rawText.trim()}
              onClick={() => extractFromPayload({text: rawText})}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {isExtracting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
              Tách từ văn bản
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={isExtracting}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-50 whitespace-nowrap"
            >
              <Camera className="h-3.5 w-3.5 text-accent" />
              Tải ảnh đề cương
            </button>
          </div>

          {importErr && <p className="mt-2.5 text-xs font-medium text-err">{importErr}</p>}
          {importMsg && <p className="mt-2.5 text-xs font-medium text-ok">{importMsg}</p>}
        </section>
      )}

      {/* Filter & Mode bar */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex overflow-x-auto gap-1 rounded-lg bg-surface-subtle p-1">
          {(['all', 'math', 'physics', 'chemistry'] as const).map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubjectFilter(sub)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                subjectFilter === sub ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {SUBJECT_LABEL[sub]}
            </button>
          ))}
        </div>

        <div className="no-scrollbar flex overflow-x-auto gap-1 rounded-lg bg-surface-subtle p-1">
          {[
            {id: 'assemble' as FormulaMode, label: '1. Ghép mảnh'},
            {id: 'missing' as FormulaMode, label: '2. Biến & đơn vị'},
            {id: 'scenario' as FormulaMode, label: '3. Dạng bài'},
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === m.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Interactive Card */}
      {current ? (
        <section
          className={`mt-5 rounded-2xl border bg-surface p-5 sm:p-7 ${
            feedback === 'correct'
              ? 'border-emerald-300'
              : feedback === 'wrong'
                ? 'border-red-300'
                : 'border-line'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle tabular-nums">
            <span>
              {SUBJECT_LABEL[current.subject]} · {current.topic} · Công thức {idx + 1}/
              {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              {masteredIds.includes(current.id) && (
                <span className="font-semibold text-ok">Đã nhớ</span>
              )}
              {!current.isBuiltin && (
                <button
                  type="button"
                  onClick={() => onDeleteFormula(current.id)}
                  title="Xóa công thức tự thêm"
                  className="rounded p-1 text-ink-subtle hover:bg-err-soft hover:text-err"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <h2 className="mt-2 text-lg font-semibold text-ink sm:text-xl">{current.name}</h2>

          {/* Mode 1: Assemble pieces */}
          {mode === 'assemble' && (
            <div className="mt-4">
              <p className="text-sm text-ink-muted">Dạng bài: {current.scenario}</p>

              {/* Built formula slot */}
              <div className="mt-4 flex min-h-[72px] flex-wrap items-center gap-2 rounded-xl border border-line bg-canvas px-4 py-3">
                {pickedIndices.length === 0 ? (
                  <span className="text-sm text-ink-subtle">
                    Chạm theo đúng thứ tự các mảnh công thức bên dưới...
                  </span>
                ) : (
                  pickedIndices.map((bIdx) => (
                    <span
                      key={bIdx}
                      className="rounded-lg bg-ok-soft px-3 py-1.5 font-mono text-lg font-semibold text-ok sm:text-xl"
                    >
                      {shuffledTokens[bIdx]?.text}
                    </span>
                  ))
                )}
              </div>

              {/* Token bank */}
              <div className="mt-4 flex flex-wrap gap-2">
                {shuffledTokens.map((tok, bankIdx) => {
                  const used = pickedIndices.includes(bankIdx);
                  return (
                    <button
                      key={`${tok.origIdx}-${bankIdx}`}
                      type="button"
                      disabled={used}
                      onClick={() => handlePickToken(bankIdx)}
                      className={`min-h-[46px] rounded-xl border px-4 py-2 font-mono text-lg font-medium transition-colors ${
                        used
                          ? 'border-line bg-surface-subtle text-slate-300'
                          : 'border-line-strong bg-surface text-ink hover:border-accent hover:bg-accent-soft hover:text-accent active:scale-95'
                      }`}
                    >
                      {tok.text}
                    </button>
                  );
                })}
              </div>

              {feedback === 'wrong' && (
                <p className="mt-3 text-xs font-semibold text-err">
                  Chưa đúng thứ tự mảnh tiếp theo — thử mảnh khác!
                </p>
              )}
            </div>
          )}

          {/* Mode 2: Missing variable / unit / condition */}
          {mode === 'missing' && (
            <div className="mt-4">
              <div className="rounded-xl border border-line bg-canvas px-4 py-5 text-center font-mono text-2xl font-semibold text-ink sm:text-3xl">
                {current.formula}
              </div>
              <p className="mt-4 text-sm font-medium text-ink">{current.missingHint}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {missingChoices.map((choice) => {
                  const isSelected = selectedChoice === choice;
                  const isRight = choice === current.missingAnswer;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => handlePickChoice(choice, current.missingAnswer)}
                      className={`min-h-[48px] rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                        isSelected && isRight
                          ? 'border-ok bg-ok-soft text-ok'
                          : isSelected && !isRight
                            ? 'border-err bg-err-soft text-err'
                            : feedback === 'correct' && isRight
                              ? 'border-ok bg-ok-soft text-ok'
                              : 'border-line bg-surface text-ink hover:border-accent hover:bg-accent-soft'
                      }`}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mode 3: Scenario -> Pick formula */}
          {mode === 'scenario' && (
            <div className="mt-4">
              <div className="rounded-xl border border-line bg-canvas px-4 py-4">
                <div className="text-xs text-ink-subtle">Khi gặp yêu cầu:</div>
                <p className="mt-1 text-base font-medium text-ink">{current.scenario}</p>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {scenarioChoices.map((choice) => {
                  const isSelected = selectedChoice === choice;
                  const isRight = choice === current.formula;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => handlePickChoice(choice, current.formula)}
                      className={`min-h-[54px] rounded-xl border px-4 py-3 font-mono text-base font-semibold transition-colors sm:text-lg ${
                        isSelected && isRight
                          ? 'border-ok bg-ok-soft text-ok'
                          : isSelected && !isRight
                            ? 'border-err bg-err-soft text-err'
                            : feedback === 'correct' && isRight
                              ? 'border-ok bg-ok-soft text-ok'
                              : 'border-line bg-surface text-ink hover:border-accent hover:bg-accent-soft'
                      }`}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {feedback === 'correct' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-ok-soft px-4 py-2.5 animate-fade-up">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok">
                <Check className="h-4 w-4" />
                Chính xác: <span className="font-mono">{current.formula}</span>
              </span>
              <button
                type="button"
                onClick={() => setIdx((i) => (i + 1) % filtered.length)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-ok px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                Công thức tiếp
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
            <span className="text-xs text-ink-subtle tabular-nums">
              Đã nắm {masteredIds.filter((id) => filtered.some((f) => f.id === id)).length}/
              {filtered.length} công thức
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIdx((i) => (i - 1 + filtered.length) % filtered.length)}
                aria-label="Công thức trước"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPickedIndices([]);
                  setSelectedChoice(null);
                  setFeedback(null);
                }}
                aria-label="Làm lại"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIdx((i) => (i + 1) % filtered.length)}
                aria-label="Công thức tiếp"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="mt-6 rounded-xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
          Chưa có công thức nào trong mục này.
        </div>
      )}
    </div>
  );
}
