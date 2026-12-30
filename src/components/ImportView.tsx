import {useRef, useState} from 'react';
import {
  ArrowRight,
  Camera,
  GitMerge,
  Loader2,
  Plus,
  Scissors,
  Trash2,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import type {GroupMode, Lesson, LessonLanguage, SentencePair, VocabItem} from '../types';
import {makeId, pairEnglishAndVietnamese, speakEnglish} from '../utils/text';

interface ImportViewProps {
  initialLesson?: Lesson | null;
  defaultLanguage?: LessonLanguage;
  onSaveAndStudy: (lesson: Lesson) => void;
  onCancelEdit?: () => void;
}

const SAMPLE_ENGLISH = `Reading books every morning sharpens focus and reduces stress. For example, Dr. Sarah notes that even fifteen minutes of quiet reading improves vocabulary rapidly. If you summarize one paragraph in your own words, you will remember the ideas twice as long.`;

const SAMPLE_VIETNAMESE = `Đọc sách mỗi sáng giúp rèn luyện sự tập trung và giảm căng thẳng hiệu quả. Theo nghiên cứu tâm lý, chỉ cần mười lăm phút đọc yên tĩnh cũng cải thiện vốn từ và tư duy mạch lạc. Nếu biết tóm tắt lại một đoạn bằng lời của chính mình, bạn sẽ ghi nhớ ý chính lâu gấp đôi.`;

export function ImportView({
  initialLesson,
  defaultLanguage = 'en',
  onSaveAndStudy,
  onCancelEdit,
}: ImportViewProps) {
  const [language, setLanguage] = useState<LessonLanguage>(
    initialLesson?.language ?? defaultLanguage,
  );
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
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [showVieInput, setShowVieInput] = useState(Boolean(initialLesson));

  // Optional image upload for OCR / splitting
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>('');

  const isVi = language === 'vi';

  function clearImage() {
    setImageBase64(null);
    setImagePreviewUrl(null);
    setImageFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Ảnh quá lớn (tối đa 10 MB). Hãy chụp lại hoặc nén nhỏ hơn.');
      return;
    }
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx < 0) {
        setErrorMsg('Không đọc được ảnh vừa chọn. Vui lòng thử ảnh khác.');
        return;
      }
      setImagePreviewUrl(result);
      setImageMimeType(file.type || 'image/jpeg');
      setImageBase64(result.slice(commaIdx + 1));
      setImageFileName(file.name);
    };
    reader.readAsDataURL(file);
  }

  function buildLocalCue(text: string): string {
    const words = text.trim().split(/\s+/);
    if (words.length <= 5) return words.join(' ');
    return `${words.slice(0, 5).join(' ')}...`;
  }

  function handleLocalSplit() {
    setErrorMsg('');
    if (!englishRaw.trim()) {
      setErrorMsg(
        isVi
          ? 'Hãy dán đoạn văn tiếng Việt trước khi tách câu (hoặc tải ảnh rồi bấm "Tách tự động").'
          : 'Hãy dán đoạn văn tiếng Anh trước khi tách câu (hoặc tải ảnh rồi bấm "Tách tự động").',
      );
      return;
    }
    const nextPairs = pairEnglishAndVietnamese(englishRaw, vietnameseRaw, groupMode).map((p) =>
      isVi && !p.vietnamese.trim()
        ? {...p, vietnamese: `Gợi ý: ${buildLocalCue(p.english)}`}
        : p,
    );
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
      isVi
        ? `Đã tách ${nextPairs.length} câu tiếng Việt tại máy. Bạn có thể sửa gợi ý nhớ ngắn rồi lưu ngay.`
        : missingVie > 0
          ? `Đã tách ${nextPairs.length} câu tại máy. Bạn có thể tự điền nghĩa tiếng Việt hoặc bấm "Tách & dịch tự động".`
          : `Đã tách và ghép cặp ${nextPairs.length} câu thành công.`,
    );
  }

  async function handleAISplitTranslate() {
    setErrorMsg('');
    setInfoMsg('');
    if (!englishRaw.trim() && !imageBase64) {
      setErrorMsg(
        isVi
          ? 'Hãy dán đoạn tiếng Việt hoặc tải ảnh chụp trang sách/vở trước.'
          : 'Hãy dán đoạn tiếng Anh hoặc tải ảnh chụp trang sách/vở trước.',
      );
      return;
    }

    setIsSplittingAI(true);
    setElapsedSec(0);
    const tickId = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setErrorMsg(
          'Thiết bị đang ngoại tuyến (mất mạng). Hãy bật Wi‑Fi/4G để tách tự động, hoặc dùng "Tách nhanh tại máy".',
        );
        return;
      }

      const resp = await fetch('/api/split-translate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify({
          englishText: englishRaw,
          vietnameseText: vietnameseRaw,
          language,
          groupMode,
          ...(imageBase64 ? {imageBase64, imageMimeType} : {}),
        }),
        signal: controller.signal,
      });

      if (resp.redirected) {
        setErrorMsg(
          'Phiên đăng nhập không hợp lệ trong app đã cài (bị chuyển hướng). Hãy mở lại link chính thức trên trình duyệt hoặc dùng "Tách nhanh tại máy".',
        );
        return;
      }

      const contentType = resp.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await resp.json() : null;
      if (!resp.ok || !data) {
        const statusInfo = resp.status ? ` (mã ${resp.status})` : '';
        setErrorMsg(
          data?.error ||
            (resp.status === 404
              ? 'Không tìm thấy API máy chủ (mã 404). Hãy bấm Publish lại để chạy đầy đủ backend, hoặc dùng "Tách nhanh tại máy".'
              : `Máy chủ chưa phản hồi đúng${statusInfo}. Bạn có thể bấm "Tách nhanh tại máy" để học ngay.`),
        );
        return;
      }

      const nextPairs: SentencePair[] = (data.pairs || []).map(
        (p: {english: string; vietnamese: string; glosses?: {phrase: string; meaning: string}[]}) => ({
          id: makeId('s'),
          english: p.english,
          vietnamese: p.vietnamese,
          glosses: !isVi && Array.isArray(p.glosses) ? p.glosses : undefined,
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
        isVi
          ? `Đã tự động tách thành ${nextPairs.length} câu tiếng Việt và tạo gợi ý nhớ ngắn${
              data.vocabulary?.length ? ` kèm ${data.vocabulary.length} từ khóa chính.` : '.'
            }`
          : `Đã tự động tách thành ${nextPairs.length} câu, dịch nghĩa tiếng Việt${
              data.vocabulary?.length ? ` và trích xuất ${data.vocabulary.length} cụm từ vựng.` : '.'
            }`,
      );
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const detail = err instanceof Error ? err.message : '';
      setErrorMsg(
        isTimeout
          ? 'Yêu cầu quá thời gian chờ (90 giây). Bạn có thể thử lại hoặc bấm "Tách nhanh tại máy".'
          : `Không kết nối được tới máy chủ${
              detail ? ` (${detail})` : ''
            }. Nếu bạn mở từ app đã cài ở bản xem trước, hãy mở trực tiếp trên trình duyệt hoặc bấm "Tách nhanh tại máy".`,
      );
    } finally {
      window.clearTimeout(timeoutId);
      window.clearInterval(tickId);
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
        vietnamese:
          p.vietnamese.trim() ||
          (isVi ? `Gợi ý: ${buildLocalCue(p.english)}` : 'Chưa có bản dịch tiếng Việt'),
      }))
      .filter((p) => p.english.length > 0);

    if (validPairs.length === 0) {
      setErrorMsg(
        isVi
          ? 'Cần ít nhất 1 câu tiếng Việt hợp lệ để lưu bài học.'
          : 'Cần ít nhất 1 câu tiếng Anh hợp lệ để lưu bài học.',
      );
      return;
    }

    const lesson: Lesson = {
      id: initialLesson?.id ?? makeId(isVi ? 'lesson_vi' : 'lesson'),
      language,
      title: title.trim() || `Bài luyện ngày ${new Date().toLocaleDateString('vi-VN')}`,
      description: `${validPairs.length} câu · ${isVi ? 'Tiếng Việt' : 'Tiếng Anh'}`,
      createdAt: initialLesson?.createdAt ?? Date.now(),
      lastStudiedAt: initialLesson?.lastStudiedAt,
      isBuiltin: false,
      sentences: validPairs,
      vocabulary,
    };

    onSaveAndStudy(lesson);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {initialLesson ? 'Chỉnh sửa bài học' : 'Nhập bài mới (dán chữ hoặc tải ảnh)'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Hỗ trợ cả bài <strong>Tiếng Anh</strong> (tự dịch + nghĩa mờ trên đầu từ) và{' '}
            <strong>Tiếng Việt</strong> (tự tách câu + tạo gợi ý nhớ).
          </p>
        </div>
        {onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="min-h-[40px] rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0"
          >
            Hủy chỉnh sửa
          </button>
        )}
      </div>

      {/* Language selector */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-surface-subtle p-1">
          {[
            {id: 'en' as LessonLanguage, label: 'Bài Tiếng Anh'},
            {id: 'vi' as LessonLanguage, label: 'Bài Tiếng Việt'},
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setLanguage(opt.id);
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`min-h-[36px] rounded-md px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                language === opt.id
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
          >
            <Camera className="h-4 w-4 text-accent" />
            {imageBase64 ? 'Đổi ảnh trang sách' : 'Tải ảnh trang sách/vở'}
          </button>
        </div>
      </div>

      {imagePreviewUrl && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent-soft px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={imagePreviewUrl}
              alt="Ảnh đã chọn"
              className="h-12 w-12 rounded-lg border border-line object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{imageFileName || 'Ảnh đã tải lên'}</p>
              <p className="text-xs text-ink-muted">
                Bấm “{isVi ? 'Đọc ảnh & tách câu' : 'Tách & dịch tự động'}” để nhận diện chữ từ ảnh.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearImage}
            title="Xóa ảnh"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface hover:text-err shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="primary-input" className="text-sm font-semibold text-ink">
                {isVi ? 'Đoạn văn tiếng Việt cần học thuộc' : 'Đoạn văn tiếng Anh'}
              </label>
              <button
                type="button"
                onClick={() => {
                  setEnglishRaw(isVi ? SAMPLE_VIETNAMESE : SAMPLE_ENGLISH);
                  setErrorMsg('');
                }}
                className="text-xs font-medium text-accent hover:underline whitespace-nowrap shrink-0"
              >
                Dùng đoạn mẫu thử
              </button>
            </div>
            <textarea
              id="primary-input"
              value={englishRaw}
              onChange={(e) => setEnglishRaw(e.target.value)}
              rows={7}
              placeholder={
                isVi
                  ? 'Dán đoạn văn Ngữ văn, Lịch sử, Địa lý, Lý thuyết Lý/Hóa... vào đây'
                  : 'Dán đoạn văn tiếng Anh của bạn vào đây (bài luận, IELTS, email, tin tức...)'
              }
              className={`mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 text-base leading-relaxed text-ink placeholder:font-sans placeholder:text-ink-subtle focus:border-accent focus:outline-none ${
                isVi ? 'font-sans' : 'font-serif'
              }`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowVieInput((prev) => !prev)}
                className="text-sm font-medium text-ink-muted hover:text-ink"
              >
                {showVieInput
                  ? isVi
                    ? 'Ẩn ô gợi ý riêng'
                    : 'Ẩn ô dán bản dịch tiếng Việt'
                  : isVi
                    ? '+ Nhập sẵn gợi ý nhớ cho từng câu (tùy chọn)'
                    : '+ Dán sẵn bản dịch tiếng Việt (tùy chọn)'}
              </button>
              <span className="text-xs text-ink-subtle">Bỏ trống để tự tạo</span>
            </div>
            {showVieInput && (
              <textarea
                id="secondary-input"
                value={vietnameseRaw}
                onChange={(e) => setVietnameseRaw(e.target.value)}
                rows={4}
                placeholder={
                  isVi
                    ? 'Dán các gợi ý ngắn tương ứng từng câu (cách nhau bằng dấu chấm)...'
                    : 'Dán bản dịch tiếng Việt tương ứng nếu bạn đã có sẵn...'
                }
                className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 text-base leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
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
                className="mt-2 w-full rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-base text-ink placeholder:text-ink-subtle focus:border-accent focus:bg-surface focus:outline-none"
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
                    className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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
                  'Giữ nguyên từng câu hoàn chỉnh, xử lý tốt chữ viết tắt như Mr., Dr., a.m., p.m. và số thập phân.'}
                {groupMode === 'clause' &&
                  'Tự chia nhỏ câu dài thành từng vế ngắn để dễ học thuộc nhanh hơn.'}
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
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {isSplittingAI ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              {isSplittingAI
                ? `Đang xử lý... (${elapsedSec}s)`
                : imageBase64
                  ? isVi
                    ? 'Đọc ảnh & tách câu tự động'
                    : 'Đọc ảnh, tách & dịch'
                  : isVi
                    ? 'Tách câu & tạo gợi ý nhớ'
                    : 'Tách & dịch tự động'}
            </button>

            <button
              type="button"
              onClick={handleLocalSplit}
              disabled={isSplittingAI}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
            >
              <Scissors className="h-4 w-4 text-ink-muted" />
              Tách nhanh tại máy (không cần mạng)
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-err-soft px-4 py-3 text-sm font-medium text-err"
        >
          <span className="min-w-0 flex-1">{errorMsg}</span>
          {englishRaw.trim() && (
            <button
              type="button"
              onClick={handleLocalSplit}
              className="min-h-[36px] rounded-lg border border-red-300 bg-surface px-3 py-1 text-xs font-semibold text-err hover:bg-red-50 whitespace-nowrap shrink-0"
            >
              Tách tại máy ngay
            </button>
          )}
        </div>
      )}

      {infoMsg && (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-ok-soft px-4 py-3 text-sm font-medium text-ok">
          {infoMsg}
        </div>
      )}

      {pairs.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex items-baseline gap-2.5">
              <h3 className="text-lg font-semibold text-ink">Xem trước & tinh chỉnh</h3>
              <span className="text-xs font-medium text-ink-subtle tabular-nums">
                {pairs.length} câu
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addEmptyPair}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm câu
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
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
                    {!isVi && (
                      <button
                        type="button"
                        onClick={() => speakEnglish(pair.english)}
                        title="Nghe câu này"
                        className="rounded p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-accent"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => splitPairInTwo(idx)}
                      title="Tách đôi câu"
                      className="rounded p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                    </button>
                    {idx < pairs.length - 1 && (
                      <button
                        type="button"
                        onClick={() => mergeWithNext(idx)}
                        title="Gộp với câu tiếp theo"
                        className="rounded p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                      >
                        <GitMerge className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removePair(idx)}
                      title="Xóa câu"
                      className="rounded p-1.5 text-ink-subtle hover:bg-err-soft hover:text-err"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1 md:col-span-6">
                  <label className="text-[11px] font-medium text-ink-subtle">
                    {isVi ? 'Câu tiếng Việt cần nhớ' : 'Tiếng Anh'}
                  </label>
                  <textarea
                    value={pair.english}
                    onChange={(e) => updatePair(pair.id, 'english', e.target.value)}
                    rows={2}
                    className={`w-full rounded-lg border border-line bg-canvas px-3 py-2 text-base leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none ${
                      isVi ? 'font-sans' : 'font-serif'
                    }`}
                  />
                </div>

                <div className="space-y-1 md:col-span-5">
                  <label className="text-[11px] font-medium text-ink-subtle">
                    {isVi ? 'Gợi ý nhớ ngắn' : 'Nghĩa tiếng Việt'}
                  </label>
                  <textarea
                    value={pair.vietnamese}
                    onChange={(e) => updatePair(pair.id, 'vietnamese', e.target.value)}
                    rows={2}
                    placeholder={isVi ? 'Từ khóa gợi nhớ...' : 'Nhập nghĩa tiếng Việt...'}
                    className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-base leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {vocabulary.length > 0 && (
            <div className="mt-6 rounded-xl border border-line bg-surface p-5">
              <h4 className="text-sm font-semibold text-ink">
                {isVi ? 'Từ khóa trọng tâm đã trích xuất' : 'Cụm từ vựng chính đã trích xuất'}
              </h4>
              <div className="mt-3 divide-y divide-line">
                {vocabulary.map((item, i) => (
                  <div
                    key={`${item.term}-${i}`}
                    className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm"
                  >
                    <div className="flex items-baseline gap-2.5">
                      {!isVi ? (
                        <button
                          type="button"
                          onClick={() => speakEnglish(item.term)}
                          className="font-serif font-semibold text-accent hover:underline"
                        >
                          {item.term}
                        </button>
                      ) : (
                        <span className="font-semibold text-accent">{item.term}</span>
                      )}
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
