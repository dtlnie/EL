import {useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import bedroomImg from '../assets/images/memory_palace_bedroom_1798632071871.jpg';
import libraryImg from '../assets/images/memory_palace_library_1798642779983.jpg';
import livingImg from '../assets/images/memory_palace_living_1798642778068.jpg';
import type {FormulaItem, Lesson, PalaceHouse, PalaceSlot, PalaceTheme} from '../types';
import {makeId, smartSplitText} from '../utils/text';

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

const THEME_CONFIG: Record<
  PalaceTheme,
  {label: string; image: string; anchors: RoomAnchor[]}
> = {
  bedroom: {
    label: 'Phòng học',
    image: bedroomImg,
    anchors: [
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
    ],
  },
  living: {
    label: 'Phòng khách',
    image: livingImg,
    anchors: [
      {id: 'lv_door', order: 1, name: 'Cửa chính', x: 135, y: 378, labelOffsetY: -32, labelWidth: 66},
      {id: 'lv_plant', order: 2, name: 'Chậu cây', x: 105, y: 262, labelOffsetY: 34, labelWidth: 62},
      {id: 'lv_tv', order: 3, name: 'Kệ tivi', x: 120, y: 180, labelOffsetY: -32, labelWidth: 52},
      {id: 'lv_painting', order: 4, name: 'Tranh tường', x: 184, y: 84, labelOffsetY: 34, labelWidth: 78},
      {id: 'lv_sofa', order: 5, name: 'Ghế sofa', x: 318, y: 148, labelOffsetY: 36, labelWidth: 60},
      {id: 'lv_teatable', order: 6, name: 'Bàn trà nhỏ', x: 424, y: 148, labelOffsetY: 34, labelWidth: 72},
      {id: 'lv_window', order: 7, name: 'Cửa sổ', x: 506, y: 224, labelOffsetY: 34, labelWidth: 56},
      {id: 'lv_armchair', order: 8, name: 'Ghế bành', x: 458, y: 334, labelOffsetY: -32, labelWidth: 64},
      {id: 'lv_cabinet', order: 9, name: 'Tủ trưng bày', x: 330, y: 360, labelOffsetY: -32, labelWidth: 78},
      {id: 'lv_fan', order: 10, name: 'Quạt đứng', x: 240, y: 342, labelOffsetY: -32, labelWidth: 68},
    ],
  },
  library: {
    label: 'Thư viện',
    image: libraryImg,
    anchors: [
      {id: 'lb_door', order: 1, name: 'Cửa vòm', x: 136, y: 378, labelOffsetY: -32, labelWidth: 60},
      {id: 'lb_globe', order: 2, name: 'Quả địa cầu', x: 112, y: 228, labelOffsetY: 34, labelWidth: 78},
      {id: 'lb_bookcase', order: 3, name: 'Tủ sách lớn', x: 128, y: 88, labelOffsetY: 34, labelWidth: 70},
      {id: 'lb_poster', order: 4, name: 'Tranh lá', x: 218, y: 74, labelOffsetY: 34, labelWidth: 60},
      {id: 'lb_table', order: 5, name: 'Bàn đọc', x: 330, y: 112, labelOffsetY: 34, labelWidth: 60},
      {id: 'lb_lamp', order: 6, name: 'Đèn đồng', x: 438, y: 108, labelOffsetY: 34, labelWidth: 64},
      {id: 'lb_window', order: 7, name: 'Cửa sổ vườn', x: 516, y: 212, labelOffsetY: 34, labelWidth: 76},
      {id: 'lb_bench', order: 8, name: 'Ghế xanh', x: 454, y: 356, labelOffsetY: -32, labelWidth: 62},
      {id: 'lb_tea', order: 9, name: 'Bàn trà', x: 354, y: 356, labelOffsetY: -32, labelWidth: 56},
      {id: 'lb_board', order: 10, name: 'Bảng ghim', x: 238, y: 368, labelOffsetY: -32, labelWidth: 68},
    ],
  },
};

const THEME_CYCLE: PalaceTheme[] = ['bedroom', 'living', 'library'];

interface MemoryPalaceViewProps {
  lessons: Lesson[];
  formulas: FormulaItem[];
  houses: PalaceHouse[];
  onSaveHouses: (houses: PalaceHouse[]) => void;
}

export function MemoryPalaceView({
  lessons,
  formulas,
  houses,
  onSaveHouses,
}: MemoryPalaceViewProps) {
  const [activeHouseId, setActiveHouseId] = useState<string>(houses[0]?.id ?? '');
  const activeHouse = houses.find((h) => h.id === activeHouseId) ?? houses[0];
  const themeCfg = THEME_CONFIG[activeHouse?.theme ?? 'bedroom'];
  const anchors = themeCfg.anchors;
  const slots = activeHouse?.slots ?? [];

  const [selectedAnchorId, setSelectedAnchorId] = useState<string>(anchors[0].id);
  const [quizMode, setQuizMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [swapSourceId, setSwapSourceId] = useState<string | null>(null);
  const [sourceId, setSourceId] = useState<string>(lessons[0]?.id ?? 'formulas');
  const [quickText, setQuickText] = useState('');
  const [isGeneratingHooks, setIsGeneratingHooks] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [imgFailedMap, setImgFailedMap] = useState<Record<string, boolean>>({});

  const slotMap = useMemo(() => {
    const map: Record<string, PalaceSlot> = {};
    for (const s of slots) map[s.anchorId] = s;
    return map;
  }, [slots]);

  const activeIndex = Math.max(
    0,
    anchors.findIndex((a) => a.id === selectedAnchorId),
  );
  const activeAnchor = anchors[activeIndex] ?? anchors[0];
  const activeSlot = slotMap[activeAnchor.id];

  const filledCount = slots.filter((s) => s.text.trim()).length;
  const recalledCount = slots.filter((s) => s.recalled).length;
  const imgFailed = Boolean(imgFailedMap[activeHouse?.theme ?? 'bedroom']);

  function updateActiveHouseSlots(nextSlots: PalaceSlot[]) {
    if (!activeHouse) return;
    onSaveHouses(houses.map((h) => (h.id === activeHouse.id ? {...h, slots: nextSlots} : h)));
  }

  function handleSelectHouse(house: PalaceHouse) {
    setActiveHouseId(house.id);
    const nextAnchors = THEME_CONFIG[house.theme].anchors;
    setSelectedAnchorId(nextAnchors[0].id);
    setRevealedIds([]);
    setSwapSourceId(null);
    setStatusMsg('');
  }

  function handleAddEmptyHouse() {
    const nextNum = houses.length + 1;
    const nextTheme = THEME_CYCLE[(nextNum - 1) % THEME_CYCLE.length];
    const newHouse: PalaceHouse = {
      id: makeId('house'),
      name: `Nhà ${nextNum} · ${THEME_CONFIG[nextTheme].label}`,
      theme: nextTheme,
      slots: [],
      isBuiltin: false,
    };
    onSaveHouses([...houses, newHouse]);
    handleSelectHouse(newHouse);
    setStatusMsg(`Đã tạo thêm "${newHouse.name}". Bạn có thể chọn bài để tự xếp vào!`);
  }

  function handleDeleteHouse(id: string) {
    const target = houses.find((h) => h.id === id);
    if (!target || target.isBuiltin || houses.length <= 1) return;
    const remaining = houses.filter((h) => h.id !== id);
    onSaveHouses(remaining);
    if (activeHouse?.id === id) {
      handleSelectHouse(remaining[0]);
    }
  }

  /**
   * Smart auto-place: if content has <= 10 items, fill the current house.
   * If > 10 items, split automatically across multiple houses (10 items each) so nothing is dropped!
   */
  function placeItemsIntoHouses(rawItems: {text: string; cue?: string}[], baseTitle: string) {
    if (rawItems.length === 0) return;

    if (rawItems.length <= 10 && activeHouse) {
      const next: PalaceSlot[] = rawItems.map((item, i) => ({
        anchorId: anchors[i].id,
        text: item.text.trim(),
        cue: item.cue?.trim(),
        hook: undefined,
        recalled: false,
      }));
      updateActiveHouseSlots(next);
      setSelectedAnchorId(anchors[0].id);
      setRevealedIds([]);
      setQuizMode(false);
      setStatusMsg(
        `Đã tự xếp ${next.length} ý vào "${activeHouse.name}". Bấm "Tạo mẹo liên tưởng" để gắn hình ảnh vui!`,
      );
      return;
    }

    // Automatically chunk into houses of 10
    const createdHouses: PalaceHouse[] = [];
    const totalParts = Math.ceil(rawItems.length / 10);
    for (let part = 0; part < totalParts; part++) {
      const chunk = rawItems.slice(part * 10, part * 10 + 10);
      const theme = THEME_CYCLE[part % THEME_CYCLE.length];
      const partAnchors = THEME_CONFIG[theme].anchors;
      createdHouses.push({
        id: makeId('house'),
        name: `${baseTitle} (${part + 1}/${totalParts})`,
        theme,
        isBuiltin: false,
        slots: chunk.map((item, i) => ({
          anchorId: partAnchors[i].id,
          text: item.text.trim(),
          cue: item.cue?.trim(),
          recalled: false,
        })),
      });
    }
    onSaveHouses([...houses, ...createdHouses]);
    handleSelectHouse(createdHouses[0]);
    setStatusMsg(
      `Nội dung có ${rawItems.length} ý nên đã tự chia nhỏ thành ${createdHouses.length} ngôi nhà mới (mỗi nhà tối đa 10 đồ vật)!`,
    );
  }

  function handleAutoPlaceFromSource() {
    if (quickText.trim()) {
      const lines = quickText
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean);
      const chunks = lines.length >= 2 ? lines : smartSplitText(quickText, 'sentence');
      if (chunks.length === 0) return;
      placeItemsIntoHouses(
        chunks.map((c) => ({text: c})),
        'Ghi chú mới',
      );
      setQuickText('');
      return;
    }

    if (sourceId === 'formulas') {
      placeItemsIntoHouses(
        formulas.map((f) => ({
          text: `${f.name}: ${f.formula}`,
          cue: f.missingHint,
        })),
        'Công thức 11',
      );
      return;
    }

    const foundLesson = lessons.find((l) => l.id === sourceId);
    if (!foundLesson) return;
    placeItemsIntoHouses(
      foundLesson.sentences.map((s) => ({
        text: s.english,
        cue: s.vietnamese,
      })),
      foundLesson.title.split('—')[0].trim() || foundLesson.title.slice(0, 18),
    );
  }

  async function handleGenerateHooks() {
    const filled = slots.filter((s) => s.text.trim());
    if (filled.length === 0) return;
    setIsGeneratingHooks(true);
    setStatusMsg('');
    try {
      const payload = filled.map((s) => {
        const anchor = anchors.find((a) => a.id === s.anchorId);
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
      updateActiveHouseSlots(next);
      setStatusMsg('Đã gắn hình ảnh liên tưởng hài hước cho từng đồ vật trong căn nhà này!');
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
      updateActiveHouseSlots(next);
      setSwapSourceId(null);
      setSelectedAnchorId(anchorId);
      setStatusMsg('Đã đổi chỗ 2 vị trí đồ vật!');
      return;
    }
    setSelectedAnchorId(anchorId);
  }

  function stepAnchor(delta: number) {
    const nextIdx = (activeIndex + delta + anchors.length) % anchors.length;
    setSelectedAnchorId(anchors[nextIdx].id);
  }

  function markRecalled(anchorId: string, recalled: boolean) {
    const next = slots.map((s) => (s.anchorId === anchorId ? {...s, recalled} : s));
    updateActiveHouseSlots(next);
    const currIdx = anchors.findIndex((a) => a.id === anchorId);
    for (let step = 1; step <= anchors.length; step++) {
      const nextAnchor = anchors[(currIdx + step) % anchors.length];
      if (slotMap[nextAnchor.id]?.text) {
        setSelectedAnchorId(nextAnchor.id);
        break;
      }
    }
  }

  const isCurrentRevealed = !quizMode || revealedIds.includes(activeAnchor.id);

  const pathPoints = anchors
    .filter((a) => slotMap[a.id]?.text)
    .map((a) => `${a.x},${a.y}`)
    .join(' ');

  const zoomW = 200;
  const zoomH = 110;
  const zoomX = Math.max(0, Math.min(ROOM_W - zoomW, activeAnchor.x - zoomW / 2));
  const zoomY = Math.max(0, Math.min(ROOM_H - zoomH, activeAnchor.y - zoomH / 2));

  return (
    <div className="mx-auto max-w-6xl px-3.5 py-5 sm:px-6 lg:py-7">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Cung điện trí nhớ ({houses.length} ngôi nhà)
          </h1>
          <p className="mt-1 text-xs text-ink-muted sm:text-sm">
            Đã chia sẵn trọn bộ <strong>Sinh học 11</strong> thành 3 căn nhà dễ nhớ (Phòng học · Phòng khách · Thư viện). Bài dài hơn 10 ý sẽ tự động tạo thêm nhà mới.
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

      {/* Multi-House Switcher */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {houses.map((h) => {
          const isAct = h.id === activeHouse?.id;
          const done = h.slots.filter((s) => s.recalled).length;
          const total = h.slots.filter((s) => s.text.trim()).length;
          return (
            <div key={h.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => handleSelectHouse(h)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isAct
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-surface text-ink hover:border-accent hover:text-accent'
                }`}
              >
                <span className="max-w-[200px] truncate">{h.name}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isAct ? 'text-white/85' : 'text-ink-subtle'
                  }`}
                >
                  {done}/{total}
                </span>
              </button>
              {!h.isBuiltin && houses.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteHouse(h.id)}
                  title="Xóa nhà này"
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded-md text-ink-subtle hover:bg-err-soft hover:text-err"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={handleAddEmptyHouse}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-dashed border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink-muted hover:border-accent hover:text-accent whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm nhà mới
        </button>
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
            <option value="formulas">Kho công thức Toán · Lý · Hóa 11 ({formulas.length} mục)</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.language === 'vi' ? '[VI] ' : '[EN] '}
                {l.title} ({l.sentences.length} ý
                {l.sentences.length > 10 ? ` → tự chia ${Math.ceil(l.sentences.length / 10)} nhà` : ''})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAutoPlaceFromSource}
            className="min-h-[42px] rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            Tự xếp vào nhà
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
          placeholder="Hoặc dán nhanh 1 đoạn dài (bỏ trống nếu lấy từ bài đã chọn; quá 10 ý sẽ tự tạo thêm nhà mới)..."
          className="mt-2.5 min-h-[40px] w-full rounded-lg border border-line bg-canvas px-3 text-base text-ink placeholder:text-xs placeholder:text-ink-subtle focus:border-accent focus:bg-surface focus:outline-none"
        />

        {statusMsg && <p className="mt-2 text-xs font-medium text-accent">{statusMsg}</p>}
      </section>

      {/* Main Illustrated Room Map + Active Anchor Card */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="rounded-2xl border border-line bg-surface p-3 sm:p-4 lg:col-span-7">
          <div className="mb-2 flex items-center justify-between text-xs text-ink-subtle tabular-nums">
            <span>
              {themeCfg.label} · {activeHouse?.name}
            </span>
            <span>
              Đã nhớ {recalledCount}/{filledCount} điểm
            </span>
          </div>

          <svg
            viewBox={`0 0 ${ROOM_W} ${ROOM_H}`}
            className="h-auto w-full overflow-hidden rounded-xl border border-line bg-[#f8fafc] touch-manipulation"
            role="img"
            aria-label={`Minh họa ${themeCfg.label} cung điện trí nhớ gồm 10 đồ vật`}
          >
            <rect
              x="24"
              y="24"
              width="552"
              height="402"
              rx="18"
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeWidth="4"
            />
            <rect
              x="200"
              y="168"
              width="200"
              height="114"
              rx="10"
              fill="#ffffff"
              stroke="#e2e8f0"
              strokeWidth="2"
            />

            {!imgFailed && (
              <image
                href={themeCfg.image}
                x="0"
                y="0"
                width={ROOM_W}
                height={ROOM_H}
                preserveAspectRatio="xMidYMid slice"
                onError={() =>
                  setImgFailedMap((prev) => ({...prev, [activeHouse?.theme ?? 'bedroom']: true}))
                }
              />
            )}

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

            {anchors.map((anchor) => {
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

        {/* Active Anchor Detail Card */}
        <section className="overflow-hidden rounded-2xl border border-line bg-surface lg:col-span-5">
          {!imgFailed && (
            <div className="relative border-b border-line bg-canvas">
              <svg
                viewBox={`${zoomX} ${zoomY} ${zoomW} ${zoomH}`}
                className="block h-36 w-full object-cover sm:h-40"
                aria-hidden="true"
              >
                <image
                  href={themeCfg.image}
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
                  {themeCfg.label} · Điểm {String(activeAnchor.order).padStart(2, '0')} / 10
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
                    onClick={() => updateActiveHouseSlots(slots.map((s) => ({...s, recalled: false})))}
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
                Vị trí này chưa có kiến thức. Chọn một bài ở trên và bấm{' '}
                <strong>Tự xếp vào nhà</strong>.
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
                        {activeSlot.cue || 'Kiến thức gắn tại đây'}
                      </div>
                      <p className="mt-1.5 font-serif text-base leading-relaxed text-ink">
                        {activeSlot.text}
                      </p>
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
