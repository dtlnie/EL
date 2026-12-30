import {useState} from 'react';
import {
  ArrowRight,
  GitMerge,
  Loader2,
  Plus,
  Scissors,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import type {GroupMode, Lesson, SentencePair, VocabItem} from '../types';
import {makeId, pairEnglishAndVietnamese, speakEnglish} from '../utils/text';

interface ImportViewProps {
  initialLesson?: Lesson | null;
  onSaveAndStudy: (lesson: Lesson) => void;
  onCancelEdit?: () => void;
}

const SAMPLE_ENGLISH = `Reading books every morning sharpens focus and reduces stress. For example, Dr. Sarah notes that even fifteen minutes of quiet reading improves vocabulary rapidly. If you summarize one paragraph in your own words, you will remember the ideas twice as long.`;

export function ImportView({initialLesson, onSaveAndStudy, onCancelEdit}: ImportViewProps) {
  const [title, setTitle] = useState(initialLesson?.title ?? '');
  const [englishRaw, setEnglishRaw] = useState(
    initialLesson ? initialLesson.sentences.map((s) => s.english).join(' ') : '',
  );
  const [vietnameseRaw, setVietnameseRaw] = useState(
    initialLesson ? initialLesson.sentences.map((s) => s.vietnamese).join(' ') : '',
  );
  const [groupMode, setGroupMode] = useState<GroupMode>('sentence');
  const [pairs, setPairs] = useState<SentencePair[]>(initialLesson?.sentences ?? []);
  const [vocabulary, setVocabulary] = useState<VocabItem[]>(initialLesson?.vocabulary ?? []);
  const [isSplittingAI, setIsSplittingAI] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [showVieInput, setShowVieInput] = useState(Boolean(initialLesson));

  function handleLocalSplit() {
    setErrorMsg('');
    if (!englishRaw.trim()) {
      setErrorMsg('Hãy dán đoạn văn tiếng Anh trước khi tách câu.');
      return;
    }
    const nextPairs = pairEnglishAndVietnamese(englishRaw, vietnameseRaw, groupMode);
    if (nextPairs.length === 0) {
      setErrorMsg('Không tìm thấy câu hợp lệ trong đoạn văn vừa nhập.');
      return;
    }
    setPairs(nextPairs);
    if (!title.trim()) {
      const firstWords = nextPairs[0].english.split(/\s+/).slice(0, 6).join(' ');
      setTitle(firstWords.replace(/[.,!?;:]+$/, ''));
    }
    const missingVie = nextPairs.filter((p) => !p.vietnamese.trim()).length;
    setInfoMsg(
      missingVie > 0
        ? `Đã tách ${nextPairs.length} câu tại máy. Bạn có thể tự điền nghĩa tiếng Việt hoặc bấm "Tách & dịch tự động".`
        : `Đã tách và ghép cặp ${nextPairs.length} câu thành công.`,
    );
  }

  async function handleAISplitTranslate() {
    setErrorMsg('');
    setInfoMsg('');
    if (!englishRaw.trim()) {
      setErrorMsg('Hãy dán đoạn văn tiếng Anh trước khi tách và dịch.');
      return;
    }

    setIsSplittingAI(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    try {
      const resp = await fetch('/api/split-translate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          englishText: englishRaw,
          vietnameseText: vietnameseRaw,
          groupMode,
        }),
        signal: controller.signal,
      });
      const contentType = resp.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await resp.json() : null;
      if (!resp.ok || !data) {
        setErrorMsg(
          data?.error ||
            'Máy chủ dịch tạm thời chưa phản hồi. Bạn bấm "Tách nhanh tại máy" để chia câu ngay không cần mạng.',
        );
        return;
      }

      const nextPairs: SentencePair[] = (data.pairs || []).map(
        (p: {english: string; vietnamese: string; glosses?: {phrase: string; meaning: string}[]}) => ({
          id: makeId('s'),
          english: p.english,
          vietnamese: p.vietnamese,
          glosses: Array.isArray(p.glosses) ? p.glosses : undefined,
        }),
      );
      setPairs(nextPairs);
      if (Array.isArray(data.vocabulary)) {
        setVocabulary(data.vocabulary);
      }
      if (data.title && !title.trim()) {
        setTitle(data.title);
      }
      setInfoMsg(
        `Đã tự động tách thành ${nextPairs.length} câu, dịch nghĩa tiếng Việt${
          data.vocabulary?.length ? ` và trích xuất ${data.vocabulary.length} cụm từ vựng.` : '.'
        }`,
      );
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      setErrorMsg(
        isTimeout
          ? 'Yêu cầu dịch hơi lâu do mạng chậm. Bạn có thể bấm "Tách nhanh tại máy" để chia câu tức thì.'
          : 'Không kết nối được máy chủ dịch (kiểm tra mạng hoặc dùng "Tách nhanh tại máy" để học ngoại tuyến).',
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsSplittingAI(false);
    }
  }

  function updatePair(id: string, field: 'english' | 'vietnamese', value: string) {
    setPairs((prev) => prev.map((p) => (p.id === id ? {...p, [field]: value} : p)));
  }

  function splitPairInTwo(index: number) {
    const item = pairs[index];
    if (!item) return;
    const engWords = item.english.trim().split(/\s+/);
    if (engWords.length < 4) return;
    const mid = Math.ceil(engWords.length / 2);
    const eng1 = engWords.slice(0, mid).join(' ');
    const eng2 = engWords.slice(mid).join(' ');

    const vieWords = item.vietnamese.trim().split(/\s+/).filter(Boolean);
    const vieMid = vieWords.length >= 2 ? Math.ceil(vieWords.length / 2) : vieWords.length;
    const vie1 = vieWords.slice(0, vieMid).join(' ');
    const vie2 = vieWords.slice(vieMid).join(' ');

    setPairs((prev) => [
      ...prev.slice(0, index),
      {id: makeId('s'), english: eng1, vietnamese: vie1},
      {id: makeId('s'), english: eng2, vietnamese: vie2},
      ...prev.slice(index + 1),
    ]);
  }

  function mergeWithNext(index: number) {
    if (index >= pairs.length - 1) return;
    const curr = pairs[index];
    const next = pairs[index + 1];
    const merged: SentencePair = {
      id: curr.id,
      english: `${curr.english.trim()} ${next.english.trim()}`.trim(),
      vietnamese: `${curr.vietnamese.trim()} ${next.vietnamese.trim()}`.trim(),
    };
    setPairs((prev) => [...prev.slice(0, index), merged, ...prev.slice(index + 2)]);
  }

  function removePair(index: number) {
    setPairs((prev) => prev.filter((_, i) => i !== index));
  }

  function addEmptyPair() {
    setPairs((prev) => [...prev, {id: makeId('s'), english: '', vietnamese: ''}]);
  }

  function handleSave() {
    const validPairs = pairs
      .map((p) => ({
        ...p,
        english: p.english.trim(),
        vietnamese: p.vietnamese.trim() || 'Chưa có bản dịch tiếng Việt',
      }))
      .filter((p) => p.english.length > 0);

    if (validPairs.length === 0) {
      setErrorMsg('Cần ít nhất 1 câu tiếng Anh hợp lệ để lưu bài học.');
      return;
    }

    const lesson: Lesson = {
      id: initialLesson?.id ?? makeId('lesson'),
      title: title.trim() || `Bài luyện ngày ${new Date().toLocaleDateString('vi-VN')}`,
      description: `${validPairs.length} câu · Tự nhập và tách câu`,
      createdAt: initialLesson?.createdAt ?? Date.now(),
      lastStudiedAt: initialLesson?.lastStudiedAt,
      isBuiltin: false,
      sentences: validPairs,
      vocabulary,
    };

    onSaveAndStudy(lesson);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {initialLesson ? 'Chỉnh sửa bài học' : 'Nhập đoạn văn & tự động chia câu'}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Dán bất kỳ đoạn tiếng Anh nào. Hệ thống sẽ tự tách câu, dịch nghĩa tiếng Việt và rút ra từ vựng chính để bạn luyện gõ ngay.
          </p>
        </div>
        {onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0"
          >
            Hủy chỉnh sửa
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="english-input" className="text-sm font-semibold text-ink">
                Đoạn tiếng Anh
              </label>
              <button
                type="button"
                onClick={() => {
                  setEnglishRaw(SAMPLE_ENGLISH);
                  setErrorMsg('');
                }}
                className="text-xs font-medium text-accent hover:underline whitespace-nowrap shrink-0"
              >
                Dùng đoạn mẫu thử
              </button>
            </div>
            <textarea
              id="english-input"
              value={englishRaw}
              onChange={(e) => setEnglishRaw(e.target.value)}
              rows={7}
              placeholder="Dán đoạn văn tiếng Anh của bạn vào đây (bài luận, IELTS, email, tin tức...)"
              className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 font-serif text-[15px] leading-relaxed text-ink placeholder:font-sans placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowVieInput((prev) => !prev)}
                className="text-sm font-medium text-ink-muted hover:text-ink"
              >
                {showVieInput ? 'Ẩn ô dán bản dịch tiếng Việt' : '+ Dán sẵn bản dịch tiếng Việt (tùy chọn)'}
              </button>
              <span className="text-xs text-ink-subtle">Bỏ trống để tự động dịch</span>
            </div>
            {showVieInput && (
              <textarea
                id="vietnamese-input"
                value={vietnameseRaw}
                onChange={(e) => setVietnameseRaw(e.target.value)}
                rows={5}
                placeholder="Dán bản dịch tiếng Việt tương ứng nếu bạn đã có sẵn..."
                className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <label htmlFor="lesson-title" className="text-sm font-semibold text-ink">
                Tên bài học
              </label>
              <input
                id="lesson-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tự đặt tên nếu để trống"
                className="mt-2 w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>

            <div>
              <span className="text-sm font-semibold text-ink">Cách chia đoạn</span>
              <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-surface-subtle p-1">
                {[
                  {id: 'sentence' as GroupMode, label: 'Từng câu'},
                  {id: 'clause' as GroupMode, label: 'Cụm ngắn'},
                  {id: 'two' as GroupMode, label: 'Cặp 2 câu'},
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGroupMode(opt.id)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      groupMode === opt.id
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-subtle">
                {groupMode === 'sentence' &&
                  'Giữ nguyên từng câu hoàn chỉnh, xử lý tốt chữ viết tắt như Mr., Dr., e.g. và số thập phân.'}
                {groupMode === 'clause' &&
                  'Tự chia nhỏ câu dài hơn 16 từ theo dấu phẩy/liên từ để dễ thuộc lòng hơn.'}
                {groupMode === 'two' &&
                  'Gộp 2 câu liền kề thành một đoạn luyện gõ mạch lạc, hợp khi ôn bài luận.'}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={handleAISplitTranslate}
              disabled={isSplittingAI}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {isSplittingAI ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              {isSplittingAI ? 'Đang tách & dịch...' : 'Tách & dịch tự động'}
            </button>

            <button
              type="button"
              onClick={handleLocalSplit}
              disabled={isSplittingAI}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
            >
              <Scissors className="h-4 w-4 text-ink-muted" />
              Tách nhanh tại máy
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-err-soft px-4 py-3 text-sm font-medium text-err"
        >
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-ok-soft px-4 py-3 text-sm font-medium text-ok">
          {infoMsg}
        </div>
      )}

      {pairs.length > 0 && (
        <section className="mt-8 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-lg font-semibold text-ink">Xem trước & tinh chỉnh</h2>
              <span className="text-xs font-medium text-ink-subtle tabular-nums">
                {pairs.length} câu
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addEmptyPair}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm câu
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Lưu & bắt đầu học
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
            {pairs.map((pair, idx) => (
              <div key={pair.id} className="grid gap-3 p-4 md:grid-cols-12 md:items-start">
                <div className="flex items-center justify-between md:col-span-1 md:flex-col md:items-start md:pt-2">
                  <span className="font-mono text-xs font-semibold text-ink-subtle tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-1 md:mt-2 md:flex-col md:items-start">
                    <button
                      type="button"
                      onClick={() => speakEnglish(pair.english)}
                      title="Nghe câu này"
                      className="rounded p-1 text-ink-subtle hover:bg-surface-subtle hover:text-accent"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => splitPairInTwo(idx)}
                      title="Tách đôi câu"
                      className="rounded p-1 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                    </button>
                    {idx < pairs.length - 1 && (
                      <button
                        type="button"
                        onClick={() => mergeWithNext(idx)}
                        title="Gộp với câu tiếp theo"
                        className="rounded p-1 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                      >
                        <GitMerge className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removePair(idx)}
                      title="Xóa câu"
                      className="rounded p-1 text-ink-subtle hover:bg-err-soft hover:text-err"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1 md:col-span-6">
                  <label className="text-[11px] font-medium text-ink-subtle">Tiếng Anh</label>
                  <textarea
                    value={pair.english}
                    onChange={(e) => updatePair(pair.id, 'english', e.target.value)}
                    rows={2}
                    className="w-full rounded-lg border border-line bg-canvas px-3 py-2 font-serif text-sm leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none"
                  />
                </div>

                <div className="space-y-1 md:col-span-5">
                  <label className="text-[11px] font-medium text-ink-subtle">Nghĩa tiếng Việt</label>
                  <textarea
                    value={pair.vietnamese}
                    onChange={(e) => updatePair(pair.id, 'vietnamese', e.target.value)}
                    rows={2}
                    placeholder="Nhập nghĩa tiếng Việt..."
                    className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {vocabulary.length > 0 && (
            <div className="mt-6 rounded-xl border border-line bg-surface p-5">
              <h3 className="text-sm font-semibold text-ink">Cụm từ vựng chính đã trích xuất</h3>
              <div className="mt-3 divide-y divide-line">
                {vocabulary.map((item, i) => (
                  <div
                    key={`${item.term}-${i}`}
                    className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <button
                        type="button"
                        onClick={() => speakEnglish(item.term)}
                        className="font-serif font-semibold text-accent hover:underline"
                      >
                        {item.term}
                      </button>
                      <span className="text-ink">— {item.meaning}</span>
                    </div>
                    {item.note && <span className="text-xs text-ink-subtle">{item.note}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
