import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
} from 'lucide-react';
import type {Lesson, RecallEvaluation} from '../types';
import {cleanCompare} from '../utils/text';

interface RecallViewProps {
  lessons: Lesson[];
}

type Stage = 'setup' | 'reading' | 'recite' | 'result';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function localCompareRecall(reference: string, attempt: string): RecallEvaluation {
  const refWords = reference
    .split(/\s+/)
    .map((w) => ({raw: w, key: cleanCompare(w)}))
    .filter((w) => w.key.length > 0);
  const attSet = new Set(
    attempt
      .split(/\s+/)
      .map((w) => cleanCompare(w))
      .filter(Boolean),
  );
  const matched = refWords.filter((w) => attSet.has(w.key));
  const missing = refWords.filter((w) => !attSet.has(w.key));
  const score = refWords.length > 0 ? Math.round((matched.length / refWords.length) * 100) : 0;

  // Group missing sentences
  const refSents = reference.split(/(?<=[.!?])\s+/).filter(Boolean);
  const missingSents = refSents.filter((s) => {
    const words = s.split(/\s+/).map(cleanCompare).filter(Boolean);
    const hits = words.filter((w) => attSet.has(w)).length;
    return words.length > 0 && hits / words.length < 0.45;
  });

  return {
    score,
    summary:
      score >= 85
        ? 'Bạn nhớ rất chắc gần như toàn bộ ý chính!'
        : score >= 60
          ? 'Bạn đã nắm phần lớn nội dung, còn sót một vài ý nhỏ.'
          : 'Nên đọc kỹ thêm 2–3 phút rồi thử đọc lại một lần nữa.',
    matchedPoints: [`Khớp ${matched.length}/${refWords.length} từ chính trong văn bản gốc.`],
    missingPoints:
      missingSents.length > 0
        ? missingSents.slice(0, 4)
        : missing.slice(0, 6).map((m) => m.raw),
    wrongPoints: [],
  };
}

export function RecallView({lessons}: RecallViewProps) {
  const sortedLessons = useMemo(
    () =>
      [...lessons].sort((a, b) => {
        if ((a.language ?? 'en') === 'vi' && (b.language ?? 'en') !== 'vi') return -1;
        if ((a.language ?? 'en') !== 'vi' && (b.language ?? 'en') === 'vi') return 1;
        return 0;
      }),
    [lessons],
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string>(sortedLessons[0]?.id ?? 'custom');
  const [customText, setCustomText] = useState('');
  const [minutes, setMinutes] = useState(5);
  const [stage, setStage] = useState<Stage>('setup');
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [typedAttempt, setTypedAttempt] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [transcript, setTranscript] = useState('');
  const [evaluation, setEvaluation] = useState<RecallEvaluation | null>(null);
  const [peekOriginal, setPeekOriginal] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const activeLesson = sortedLessons.find((l) => l.id === selectedLessonId);
  const language: 'vi' | 'en' =
    selectedLessonId === 'custom' ? 'vi' : (activeLesson?.language ?? 'en');
  const referenceText =
    selectedLessonId === 'custom'
      ? customText.trim()
      : (activeLesson?.sentences.map((s) => s.english).join(' ') ?? '');

  // Countdown timer for Reading phase
  useEffect(() => {
    if (stage !== 'reading' || !timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      setStage('recite');
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [stage, timerRunning, secondsLeft]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  function startReading() {
    if (!referenceText.trim()) {
      setErrorMsg('Hãy chọn bài có sẵn hoặc dán đoạn văn cần đọc.');
      return;
    }
    setErrorMsg('');
    setEvaluation(null);
    setTranscript('');
    setTypedAttempt('');
    setAudioBase64(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setSecondsLeft(minutes * 60);
    setTimerRunning(true);
    setStage('reading');
  }

  async function startRecording() {
    setErrorMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(
        'Trình duyệt không hỗ trợ ghi âm trực tiếp. Bạn có thể dùng nút micro trên bàn phím điện thoại gõ vào ô bên dưới.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : 'audio/webm';

      const recorder = new MediaRecorder(stream, {mimeType});
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {type: mimeType});
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob));
        setAudioMimeType(mimeType);
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          const m = dataUrl.match(/^data:[^;]+;base64,(.+)$/);
          if (m) setAudioBase64(m[1]);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
    } catch {
      setErrorMsg(
        'Chưa được cấp quyền Micro. Hãy bấm cho phép Micro hoặc dùng bàn phím giọng nói gõ vào ô bên dưới.',
      );
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }

  async function submitAudioCheck() {
    if (!audioBase64) return;
    setErrorMsg('');
    setIsChecking(true);
    try {
      const resp = await fetch('/api/transcribe-and-check', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify({
          audioBase64,
          audioMimeType,
          referenceText,
          language,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await resp.json() : null;
      if (!resp.ok || !data) {
        setErrorMsg(data?.error || 'Không chấm được file ghi âm lúc này.');
        return;
      }
      setTranscript(data.transcript || '');
      setEvaluation(data.evaluation || localCompareRecall(referenceText, data.transcript || ''));
      setStage('result');
    } catch {
      setErrorMsg('Không kết nối được máy chủ chấm ghi âm. Hãy kiểm tra mạng hoặc thử gõ lại ở ô bên dưới.');
    } finally {
      setIsChecking(false);
    }
  }

  async function submitTypedCheck() {
    if (!typedAttempt.trim()) {
      setErrorMsg('Hãy đọc/nhập lại đoạn bạn nhớ được vào ô trước khi chấm.');
      return;
    }
    setErrorMsg('');
    setIsChecking(true);
    setTranscript(typedAttempt.trim());
    try {
      const resp = await fetch('/api/check-recall', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify({referenceText, attemptText: typedAttempt.trim()}),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await resp.json() : null;
      if (resp.ok && data && typeof data.score === 'number') {
        setEvaluation(data);
      } else {
        setEvaluation(localCompareRecall(referenceText, typedAttempt.trim()));
      }
    } catch {
      setEvaluation(localCompareRecall(referenceText, typedAttempt.trim()));
    } finally {
      setIsChecking(false);
      setStage('result');
    }
  }

  // Word-level highlight of original text vs recalled transcript
  const refWordMatches = useMemo(() => {
    const attSet = new Set(
      transcript
        .split(/\s+/)
        .map((w) => cleanCompare(w))
        .filter(Boolean),
    );
    return referenceText.split(/(\s+)/).map((part, i) => {
      if (/^\s+$/.test(part)) return {id: i, text: part, kind: 'space' as const};
      const k = cleanCompare(part);
      const hit = !k || attSet.has(k);
      return {id: i, text: part, kind: hit ? ('hit' as const) : ('miss' as const)};
    });
  }, [referenceText, transcript]);

  return (
    <div className="mx-auto max-w-4xl px-3.5 py-5 sm:px-6 lg:py-7">
      <div className="border-b border-line pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          Đọc 5–10 phút & Kiểm tra đọc lại
        </h1>
        <p className="mt-1 text-xs text-ink-muted sm:text-sm">
          Ưu tiên tiếng Việt và hỗ trợ cả tiếng Anh: đọc hết giờ tự ẩn chữ, ghi âm đọc lại để xem đúng, sai hay thiếu đoạn nào.
        </p>
      </div>

      {/* STEP 1: SETUP */}
      {stage === 'setup' && (
        <section className="mt-5 space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div>
            <label htmlFor="recall-source" className="text-sm font-semibold text-ink">
              Chọn nội dung cần đọc thuộc
            </label>
            <select
              id="recall-source"
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {sortedLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.language === 'vi' ? '[Tiếng Việt] ' : '[Tiếng Anh] '}
                  {l.title}
                </option>
              ))}
              <option value="custom">Tự dán đoạn văn bản mới</option>
            </select>
          </div>

          {selectedLessonId === 'custom' && (
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              rows={5}
              placeholder="Dán đoạn tiếng Việt hoặc tiếng Anh bạn muốn đọc nhớ..."
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-base leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          )}

          <div>
            <span className="text-sm font-semibold text-ink">Thời gian đọc</span>
            <div className="mt-2 flex gap-2">
              {[3, 5, 10].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutes(m)}
                  className={`min-h-[42px] flex-1 rounded-lg border text-sm font-semibold transition-colors ${
                    minutes === m
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  {m} phút
                </button>
              ))}
            </div>
          </div>

          {errorMsg && <p className="text-xs font-medium text-err">{errorMsg}</p>}

          <button
            type="button"
            onClick={startReading}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <Timer className="h-4 w-4" />
            Bắt đầu đọc ({minutes} phút)
          </button>
        </section>
      )}

      {/* STEP 2: TIMED READING */}
      {stage === 'reading' && (
        <section className="mt-5 space-y-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-2xl font-semibold text-accent tabular-nums">
                {formatTimer(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-line px-3 text-xs font-medium text-ink hover:bg-surface-subtle"
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {timerRunning ? 'Tạm dừng' : 'Tiếp tục'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setStage('recite');
              }}
              className="min-h-[38px] rounded-lg bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
            >
              Đã nhớ — Đọc lại ngay
            </button>
          </div>

          <p className="font-serif text-lg leading-[1.85] text-ink sm:text-xl whitespace-pre-wrap">
            {referenceText}
          </p>
        </section>
      )}

      {/* STEP 3: RECITE / RECORD AUDIO */}
      {stage === 'recite' && (
        <section className="mt-5 space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Đọc lại nội dung ({language === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh'})
              </h2>
              <p className="text-xs text-ink-muted">
                Văn bản gốc đã được ẩn. Bấm ghi âm để đọc lại, hoặc dùng bàn phím micro gõ bên dưới.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="text-xs font-medium text-ink-muted hover:text-ink"
            >
              Đổi bài
            </button>
          </div>

          {/* Real Audio Recorder */}
          <div className="rounded-xl border border-line bg-canvas p-5 text-center">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                className="mx-auto inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <Mic className="h-5 w-5" />
                {audioUrl ? 'Ghi âm lại' : 'Bắt đầu ghi âm đọc lại'}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="font-mono text-2xl font-semibold text-err tabular-nums">
                  {formatTimer(recordSeconds)}
                </div>
                <button
                  type="button"
                  onClick={stopRecording}
                  className="mx-auto inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-err px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
                >
                  <Square className="h-4 w-4 fill-current" />
                  Dừng ghi âm
                </button>
              </div>
            )}

            {audioUrl && !isRecording && (
              <div className="mt-4 space-y-3">
                <audio controls src={audioUrl} className="mx-auto w-full max-w-md" />
                <button
                  type="button"
                  disabled={isChecking || !audioBase64}
                  onClick={submitAudioCheck}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-ok px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {isChecking && <Loader2 className="h-4 w-4 animate-spin" />}
                  Chấm bản ghi âm ngay
                </button>
              </div>
            )}
          </div>

          {/* Fallback / Offline Dictation */}
          <div className="border-t border-line pt-4">
            <label htmlFor="recall-typed" className="text-xs font-semibold text-ink-muted">
              Hoặc gõ / đọc bằng nút Micro trên bàn phím điện thoại:
            </label>
            <textarea
              id="recall-typed"
              value={typedAttempt}
              onChange={(e) => setTypedAttempt(e.target.value)}
              rows={4}
              placeholder="Nội dung bạn nhớ được..."
              className="mt-2 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-base leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
            <button
              type="button"
              disabled={isChecking || !typedAttempt.trim()}
              onClick={submitTypedCheck}
              className="mt-2.5 inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-50"
            >
              {isChecking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Kiểm tra phần đã nhập
            </button>
          </div>

          {errorMsg && <p className="text-xs font-medium text-err">{errorMsg}</p>}
        </section>
      )}

      {/* STEP 4: EVALUATION RESULT */}
      {stage === 'result' && evaluation && (
        <section className="mt-5 space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <div className="text-xs text-ink-subtle">Mức độ nhớ nội dung</div>
              <div className="font-mono text-3xl font-semibold text-ink tabular-nums">
                {evaluation.score}%
              </div>
              <p className="mt-1 text-sm text-ink-muted">{evaluation.summary}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startReading}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Đọc & thử lại
              </button>
            </div>
          </div>

          {evaluation.missingPoints.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-warn-soft p-4">
              <h3 className="text-xs font-semibold text-warn">Phần bị thiếu / bỏ sót</h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-ink">
                {evaluation.missingPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.wrongPoints.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-err-soft p-4">
              <h3 className="text-xs font-semibold text-err">Chỗ đọc lệch / chưa chính xác</h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-ink">
                {evaluation.wrongPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.matchedPoints.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-ok-soft p-4">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-ok">
                <Check className="h-3.5 w-3.5" />
                Ý đã nhớ chính xác
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-ink">
                {evaluation.matchedPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-ink-subtle">Nội dung bạn vừa đọc</h3>
              <button
                type="button"
                onClick={() => setPeekOriginal((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                {peekOriginal ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {peekOriginal ? 'Ẩn đối chiếu bản gốc' : 'Đối chiếu từng chữ với bản gốc'}
              </button>
            </div>
            <p className="mt-1.5 rounded-xl border border-line bg-canvas p-3.5 text-sm leading-relaxed text-ink">
              {transcript}
            </p>
            {peekOriginal && (
              <p className="mt-2.5 rounded-xl border border-line bg-canvas p-3.5 font-serif text-sm leading-relaxed">
                {refWordMatches.map((tok) =>
                  tok.kind === 'space' ? (
                    <span key={tok.id}>{tok.text}</span>
                  ) : (
                    <span
                      key={tok.id}
                      className={
                        tok.kind === 'hit'
                          ? 'text-ok'
                          : 'rounded-[2px] bg-amber-100 px-0.5 text-warn'
                      }
                    >
                      {tok.text}
                    </span>
                  ),
                )}
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
