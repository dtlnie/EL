import {useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Wand2,
  X,
} from 'lucide-react';
import roomIllustration from '../assets/images/memory_palace_bedroom_1798632071871.jpg';
import type {FormulaItem, Lesson, PalaceSlot} from '../types';
import {smartSplitText} from '../utils/text';

interface RoomAnchor {
  id: string;
  order: number;
  name: string;
  x: number; // coordinates in 600x450 (4:3) room illustration
  y: number;
  labelOffsetY: number;
  labelWidth: number;
}

const ROOM_W = 600;
const ROOM_H = 450;

const ROOM_ANCHORS: RoomAnchor[] = [
  {id: 'door', order: 1, name: 'Cửa ra vào', x: 135, y: 380, labelOffsetY: -33, labelWidth: 74},
  {id: 'shoes', order: 2, name: 'Giá giày', x: 111, y: 236, labelOffsetY: 33, labelWidth: 62},
  {id: 'bookshelf', order: 3, name: 'Kệ sách', x: 102, y: 122, labelOffsetY: 33, labelWidth: 60},
  {id: 'chair', order: 4, name: 'Ghế đọc', x: 219, y: 119, labelOffsetY: 33, labelWidth: 62},
  {id: 'desk', order: 5, name: 'Bàn học', x: 330, y: 113, labelOffsetY: 35, labelWidth: 60},
  {id: 'lamp', order: 6, name: 'Đèn bàn', x: 426, y: 97, labelOffsetY: 33, labelWidth: 62},
  {id: 'window', order: 7, name: 'Cửa sổ', x: 519, y: 212, labelOffsetY: 33, labelWidth: 56},
  {id: 'bed', order: 8, name: 'Giường ngủ', x: 450, y: 295, labelOffsetY: 33, labelWidth: 76},
  {id: 'wardrobe', order: 9, name: 'Tủ quần áo', x: 336, y: 369, labelOffsetY: -33, labelWidth: 74},
  {id: 'clock', order: 10, name: 'Đồng hồ', x: 231, y: 387, labelOffsetY: -33, labelWidth: 62},
];

interface MemoryPalaceViewProps {
  lessons: Lesson[];
  formulas: FormulaItem[];
  slots: PalaceSlot[];
  onSaveSlots: (slots: PalaceSlot[]) => void;
}

export function MemoryPalaceView({
  lessons,
  formulas,
  slots,
  onSaveSlots,
}: MemoryPalaceViewProps) {
  const [selectedAnchorId, setSelectedAnchorId] = useState<string>(ROOM_ANCHORS[0].id);
  const [quizMode, setQuizMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [swapSourceId, setSwapSourceId] = useState<string | null>(null);
  const [sourceId, setSourceId] = useState<string>(lessons[0]?.id ?? 'formulas');
  const [quickText, setQuickText] = useState('');
  const [isGeneratingHooks, setIsGeneratingHooks] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const slotMap = useMemo(() => {
    const map: Record<string, PalaceSlot> = {};
    for (const s of slots) map[s.anchorId] = s;
    return map;
  }, [slots]);

  const activeIndex = Math.max(
    0,
    ROOM_ANCHORS.findIndex((a) => a.id === selectedAnchorId),
  );
  const activeAnchor = ROOM_ANCHORS[activeIndex];
  const activeSlot = slotMap[activeAnchor.id];

  const filledCount = slots.filter((s) => s.text.trim()).length;
  const recalledCount = slots.filter((s) => s.recalled).length;

  function placeItemsIntoRoom(rawItems: {text: string; cue?: string}[]) {
    const next: PalaceSlot[] = rawItems.slice(0, ROOM_ANCHORS.length).map((item, i) => ({
      anchorId: ROOM_ANCHORS[i].id,
      text: item.text.trim(),
      cue: item.cue?.trim(),
      hook: undefined,
      recalled: false,
    }));
    onSaveSlots(next);
    setSelectedAnchorId(ROOM_ANCHORS[0].id);
    setRevealedIds([]);
    setQuizMode(false);
    setStatusMsg(
      `Đã tự xếp ${next.length} ý vào căn phòng. Chạm "Tạo mẹo liên tưởng" nếu muốn gợi ý hình ảnh vui!`,
    );
    return next;
  }

  function handleAutoPlaceFromSource() {
    if (quickText.trim()) {
      const lines = quickText
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean);
      const chunks = lines.length >= 2 ? lines : smartSplitText(quickText, 'sentence');
      if (chunks.length === 0) return;
      placeItemsIntoRoom(chunks.map((c) => ({text: c})));
      setQuickText('');
      return;
    }

    if (sourceId === 'formulas') {
      placeItemsIntoRoom(
        formulas.slice(0, 10).map((f) => ({
          text: `${f.name}: ${f.formula}`,
          cue: f.missingHint,
        })),
      );
      return;
    }

    const foundLesson = lessons.find((l) => l.id === sourceId);
    if (!foundLesson) return;
    placeItemsIntoRoom(
      foundLesson.sentences.slice(0, 10).map((s) => ({
        text: s.english,
        cue: s.vietnamese,
      })),
    );
  }

  async function handleGenerateHooks() {
    const filled = slots.filter((s) => s.text.trim());
    if (filled.length === 0) return;
    setIsGeneratingHooks(true);
    setStatusMsg('');
    try {
      const payload = filled.map((s) => {
        const anchor = ROOM_ANCHORS.find((a) => a.id === s.anchorId);
        return {anchorName: anchor?.name ?? s.anchorId, text: s.text};
      });
      const resp = await fetch('/api/palace-hooks', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify({items: payload}),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await resp.json() : null;
      if (!resp.ok || !data || !Array.isArray(data.hooks)) {
        setStatusMsg(data?.error || 'Không tạo được gợi ý liên tưởng lúc này.');
        return;
      }
      const next = [...slots];
      for (const h of data.hooks as {idx: number; hook: string}[]) {
        const targetAnchorId = filled[h.idx]?.anchorId;
        const slotIndex = next.findIndex((x) => x.anchorId === targetAnchorId);
        if (slotIndex >= 0 && typeof h.hook === 'string') {
          next[slotIndex] = {...next[slotIndex], hook: h.hook.trim()};
        }
      }
      onSaveSlots(next);
      setStatusMsg('Đã gắn hình ảnh liên tưởng hài hước cho từng đồ vật trong phòng!');
    } catch {
      setStatusMsg('Không kết nối được máy chủ để tạo gợi ý liên tưởng.');
    } finally {
      setIsGeneratingHooks(false);
    }
  }

  function handleAnchorTap(anchorId: string) {
    if (swapSourceId && swapSourceId !== anchorId) {
      const a = slotMap[swapSourceId];
      const b = slotMap[anchorId];
      const rest = slots.filter((s) => s.anchorId !== swapSourceId && s.anchorId !== anchorId);
      const next = [...rest];
      if (a) next.push({...a, anchorId});
      if (b) next.push({...b, anchorId: swapSourceId});
      onSaveSlots(next);
      setSwapSourceId(null);
      setSelectedAnchorId(anchorId);
      setStatusMsg('Đã đổi chỗ 2 vị trí đồ vật!');
      return;
    }
    setSelectedAnchorId(anchorId);
  }

  function stepAnchor(delta: number) {
    const nextIdx = (activeIndex + delta + ROOM_ANCHORS.length) % ROOM_ANCHORS.length;
    setSelectedAnchorId(ROOM_ANCHORS[nextIdx].id);
  }

  function markRecalled(anchorId: string, recalled: boolean) {
    const next = slots.map((s) => (s.anchorId === anchorId ? {...s, recalled} : s));
    onSaveSlots(next);
    const currIdx = ROOM_ANCHORS.findIndex((a) => a.id === anchorId);
    for (let step = 1; step <= ROOM_ANCHORS.length; step++) {
      const nextAnchor = ROOM_ANCHORS[(currIdx + step) % ROOM_ANCHORS.length];
      if (slotMap[nextAnchor.id]?.text) {
        setSelectedAnchorId(nextAnchor.id);
        break;
      }
    }
  }

  const isCurrentRevealed = !quizMode || revealedIds.includes(activeAnchor.id);

  // Polyline path connecting populated anchors in order
  const pathPoints = ROOM_ANCHORS.filter((a) => slotMap[a.id]?.text)
    .map((a) => `${a.x},${a.y}`)
    .join(' ');

  // Safe clamped zoom viewBox for the selected furniture close-up preview
  const zoomW = 200;
  const zoomH = 110;
  const zoomX = Math.max(0, Math.min(ROOM_W - zoomW, activeAnchor.x - zoomW / 2));
  const zoomY = Math.max(0, Math.min(ROOM_H - zoomH, activeAnchor.y - zoomH / 2));

  return (
    <div className="mx-auto max-w-6xl px-3.5 py-5 sm:px-6 lg:py-7">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Cung điện trí nhớ (Phòng học minh họa)
          </h1>
          <p className="mt-1 text-xs text-ink-muted sm:text-sm">
            Không cần tự tưởng tượng hay tự gõ lại — chọn bài có sẵn để tự xếp vào 10 đồ vật trong phòng rồi chạm từng món để ôn lại.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-surface-subtle p-1">
          <button
            type="button"
            onClick={() => setQuizMode(false)}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              !quizMode ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Xem & liên tưởng
          </button>
          <button
            type="button"
            onClick={() => {
              setQuizMode(true);
              setRevealedIds([]);
            }}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              quizMode ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Tự kiểm tra (ẩn chữ)
          </button>
        </div>
      </div>

      {/* Zero-retyping Auto-Populate bar */}
      <section className="mt-4 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <select
            aria-label="Chọn bài để xếp vào phòng"
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="min-h-[42px] flex-1 rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="formulas">Kho công thức Toán · Lý · Hóa 11 (10 mục đầu)</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.language === 'vi' ? '[VI] ' : '[EN] '}
                {l.title} ({Math.min(l.sentences.length, 10)} ý)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAutoPlaceFromSource}
            className="min-h-[42px] rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            Tự xếp vào phòng
          </button>

          <button
            type="button"
            disabled={isGeneratingHooks || filledCount === 0}
            onClick={handleGenerateHooks}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isGeneratingHooks ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5 text-accent" />
            )}
            Tạo mẹo liên tưởng
          </button>
        </div>

        <input
          type="text"
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          placeholder="Hoặc dán nhanh 1 đoạn ghi chú (bỏ trống nếu muốn lấy từ bài đã chọn ở trên)..."
          className="mt-2.5 min-h-[40px] w-full rounded-lg border border-line bg-canvas px-3 text-base text-ink placeholder:text-xs placeholder:text-ink-subtle focus:border-accent focus:bg-surface focus:outline-none"
        />

        {statusMsg && <p className="mt-2 text-xs font-medium text-accent">{statusMsg}</p>}
      </section>

      {/* Main Illustrated Room Map + Active Anchor Card */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* Illustrated Room Map */}
        <div className="rounded-2xl border border-line bg-surface p-3 sm:p-4 lg:col-span-7">
          <div className="mb-2 flex items-center justify-between text-xs text-ink-subtle tabular-nums">
            <span>Phòng học của bạn (chạm từng số để đi vòng quanh phòng)</span>
            <span>
              Đã nhớ {recalledCount}/{filledCount} điểm
            </span>
          </div>

          <svg
            viewBox={`0 0 ${ROOM_W} ${ROOM_H}`}
            className="h-auto w-full overflow-hidden rounded-xl border border-line bg-[#f8fafc] touch-manipulation"
            role="img"
            aria-label="Minh họa phòng học cung điện trí nhớ gồm 10 đồ vật"
          >
            {/* Preload fallback geometric room behind illustration */}
            <rect x="24" y="24" width="552" height="402" rx="18" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="4" />
            <rect x="200" y="168" width="200" height="114" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />

            {/* High-resolution illustrated bedroom background */}
            {!imgFailed && (
              <image
                href={roomIllustration}
                x="0"
                y="0"
                width={ROOM_W}
                height={ROOM_H}
                preserveAspectRatio="xMidYMid slice"
                onError={() => setImgFailed(true)}
              />
            )}

            {/* Memory route dotted path */}
            {pathPoints && (
              <polyline
                points={pathPoints}
                fill="none"
                stroke="#0f5ca8"
                strokeOpacity="0.6"
                strokeWidth="3.2"
                strokeDasharray="7 6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Interactive Anchor Pins */}
            {ROOM_ANCHORS.map((anchor) => {
              const slot = slotMap[anchor.id];
              const isSelected = anchor.id === selectedAnchorId;
              const isSwapSource = anchor.id === swapSourceId;
              const isDone = Boolean(slot?.recalled);
              const hasItem = Boolean(slot?.text);

              const fill = isSelected
                ? '#0f5ca8'
                : isSwapSource
                  ? '#b45309'
                  : isDone
                    ? '#047857'
                    : hasItem
                      ? '#ffffff'
                      : 'rgba(255,255,255,0.92)';
              const stroke = isSelected
                ? '#ffffff'
                : isSwapSource
                  ? '#ffffff'
                  : isDone
                    ? '#ffffff'
                    : hasItem
                      ? '#0f5ca8'
                      : '#64748b';
              const textColor = isSelected || isSwapSource || isDone ? '#ffffff' : '#0f172a';
              const labelY = anchor.y + anchor.labelOffsetY;

              return (
                <g
                  key={anchor.id}
                  onClick={() => handleAnchorTap(anchor.id)}
                  style={{cursor: 'pointer'}}
                >
                  {/* Soft focus halo when selected */}
                  {isSelected && (
                    <circle
                      cx={anchor.x}
                      cy={anchor.y}
                      r="27"
                      fill="#0f5ca8"
                      fillOpacity="0.22"
                    />
                  )}
                  <circle
                    cx={anchor.x}
                    cy={anchor.y}
                    r={isSelected ? '20' : '18'}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? '3' : '2.2'}
                  />
                  <text
                    x={anchor.x}
                    y={anchor.y + 4.5}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={textColor}
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {String(anchor.order).padStart(2, '0')}
                  </text>

                  {/* High-contrast label plate for readability over artwork */}
                  <rect
                    x={anchor.x - anchor.labelWidth / 2}
                    y={labelY - 10}
                    width={anchor.labelWidth}
                    height="18"
                    rx="5"
                    fill={isSelected ? '#0f5ca8' : 'rgba(255,255,255,0.94)'}
                    stroke={isSelected ? '#0f5ca8' : 'rgba(15,23,42,0.14)'}
                    strokeWidth="1"
                  />
                  <text
                    x={anchor.x}
                    y={labelY + 2.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={isSelected ? '700' : '600'}
                    fill={isSelected ? '#ffffff' : '#0f172a'}
                    fontFamily="Be Vietnam Pro, sans-serif"
                  >
                    {anchor.name}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Quick walk navigation row */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => stepAnchor(-1)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-subtle"
            >
              <ChevronLeft className="h-4 w-4" />
              Đồ vật trước
            </button>
            <span className="text-xs font-medium text-ink-muted tabular-nums">
              {String(activeAnchor.order).padStart(2, '0')}/10 · {activeAnchor.name}
            </span>
            <button
              type="button"
              onClick={() => stepAnchor(1)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-subtle"
            >
              Đồ vật sau
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Anchor Detail Card with Zoomed Illustration Preview */}
        <section className="overflow-hidden rounded-2xl border border-line bg-surface lg:col-span-5">
          {/* Cropped zoomed-in view of the exact furniture object */}
          {!imgFailed && (
            <div className="relative border-b border-line bg-canvas">
              <svg
                viewBox={`${zoomX} ${zoomY} ${zoomW} ${zoomH}`}
                className="block h-36 w-full object-cover sm:h-40"
                aria-hidden="true"
              >
                <image
                  href={roomIllustration}
                  x="0"
                  y="0"
                  width={ROOM_W}
                  height={ROOM_H}
                  preserveAspectRatio="xMidYMid slice"
                />
                <circle
                  cx={activeAnchor.x}
                  cy={activeAnchor.y}
                  r="22"
                  fill="none"
                  stroke="#0f5ca8"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
              </svg>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent px-4 pb-2.5 pt-8">
                <div className="text-[11px] font-medium text-white/90 tabular-nums">
                  Điểm {String(activeAnchor.order).padStart(2, '0')} / 10
                </div>
                <h2 className="text-lg font-semibold leading-tight text-white">
                  {activeAnchor.name}
                </h2>
              </div>
            </div>
          )}

          <div className="p-5">
            <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
              {imgFailed ? (
                <h2 className="text-lg font-semibold text-ink">
                  {String(activeAnchor.order).padStart(2, '0')}. {activeAnchor.name}
                </h2>
              ) : (
                <span className="font-medium text-ink-muted">
                  {activeSlot?.recalled ? 'Đã nhớ chắc' : 'Chạm chọn hành động bên dưới'}
                </span>
              )}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSwapSourceId(swapSourceId === activeAnchor.id ? null : activeAnchor.id)
                  }
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    swapSourceId === activeAnchor.id
                      ? 'border-warn bg-warn-soft text-warn'
                      : 'border-line text-ink-muted hover:text-ink'
                  }`}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  {swapSourceId === activeAnchor.id ? 'Chọn điểm đổi' : 'Đổi chỗ'}
                </button>
                {filledCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onSaveSlots(slots.map((s) => ({...s, recalled: false})))}
                    title="Đặt lại trạng thái nhớ"
                    className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md border border-line text-ink-muted hover:text-ink"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {!activeSlot?.text ? (
              <p className="mt-4 rounded-xl border border-line bg-canvas p-4 text-sm text-ink-muted">
                Vị trí này chưa có kiến thức. Hãy chọn một bài ở phía trên và bấm{' '}
                <strong>Tự xếp vào phòng</strong>.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {quizMode && !isCurrentRevealed ? (
                  <div className="rounded-xl border border-dashed border-line-strong bg-canvas p-6 text-center">
                    <EyeOff className="mx-auto h-6 w-6 text-ink-subtle" />
                    <p className="mt-2 text-sm text-ink-muted">
                      Hãy nhìn kỹ <strong>{activeAnchor.name}</strong> trên hình và nhớ lại kiến thức gắn ở đây.
                    </p>
                    <button
                      type="button"
                      onClick={() => setRevealedIds((prev) => [...prev, activeAnchor.id])}
                      className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
                    >
                      <Eye className="h-4 w-4" />
                      Hiện đáp án
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="rounded-xl border border-line bg-canvas p-4">
                      <div className="text-[11px] font-medium text-ink-subtle">
                        Kiến thức gắn tại đây
                      </div>
                      <p className="mt-1.5 font-serif text-base leading-relaxed text-ink">
                        {activeSlot.text}
                      </p>
                      {activeSlot.cue && (
                        <p className="mt-2 border-t border-line pt-2 text-xs text-ink-muted">
                          {activeSlot.cue}
                        </p>
                      )}
                    </div>

                    {activeSlot.hook && (
                      <div className="rounded-xl border border-accent/20 bg-accent-soft p-3.5 text-sm leading-relaxed text-ink">
                        <span className="font-semibold text-accent">Hình ảnh liên tưởng: </span>
                        {activeSlot.hook}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => markRecalled(activeAnchor.id, false)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-err hover:bg-err-soft"
                      >
                        <X className="h-4 w-4" />
                        Chưa nhớ
                      </button>
                      <button
                        type="button"
                        onClick={() => markRecalled(activeAnchor.id, true)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-ok px-3 text-sm font-semibold text-white hover:bg-emerald-800"
                      >
                        <Check className="h-4 w-4" />
                        Đã nhớ
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
