import type {GroupMode, SentencePair} from '../types';

const ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'vs', 'etc', 'eg', 'ie', 'no', 'vol', 'inc', 'ltd', 'co', 'approx', 'am', 'pm',
]);

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

/**
 * Normalize punctuation & whitespace for flexible comparison
 * (mirrors clean_compare from the original Python script).
 */
export function cleanCompare(text: string): string {
  return text
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normalizeQuotes(text: string): string {
  return text
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-');
}

export interface CharDiffItem {
  char: string;
  expected: string;
  status: 'correct' | 'wrong';
}

/**
 * Character-level diff matching Python's get_diff_highlight.
 */
export function getCharDiff(target: string, typed: string): CharDiffItem[] {
  const normTarget = normalizeQuotes(target);
  const normTyped = normalizeQuotes(typed);
  const items: CharDiffItem[] = [];
  for (let i = 0; i < normTyped.length; i++) {
    const ch = normTyped[i];
    const exp = normTarget[i] ?? '';
    const ok = i < normTarget.length && ch.toLowerCase() === exp.toLowerCase();
    items.push({char: ch, expected: exp, status: ok ? 'correct' : 'wrong'});
  }
  return items;
}

export interface WordDiffItem {
  word: string;
  expected?: string;
  status: 'correct' | 'wrong' | 'missing';
}

export function getWordDiff(target: string, typed: string): WordDiffItem[] {
  const targetWords = target.trim().split(/\s+/).filter(Boolean);
  const typedWords = typed.trim().split(/\s+/).filter(Boolean);
  const result: WordDiffItem[] = [];
  const maxLen = Math.max(targetWords.length, typedWords.length);
  for (let i = 0; i < maxLen; i++) {
    const tw = targetWords[i];
    const uw = typedWords[i];
    if (uw === undefined && tw !== undefined) {
      result.push({word: tw, status: 'missing'});
    } else if (tw === undefined && uw !== undefined) {
      result.push({word: uw, status: 'wrong'});
    } else if (cleanCompare(uw!) === cleanCompare(tw!)) {
      result.push({word: uw!, expected: tw, status: 'correct'});
    } else {
      result.push({word: uw!, expected: tw, status: 'wrong'});
    }
  }
  return result;
}

/**
 * Smart local sentence splitter that handles abbreviations, decimals,
 * ellipsis, line breaks, and optional grouping modes.
 */
export function smartSplitText(raw: string, groupMode: GroupMode = 'sentence'): string[] {
  const text = normalizeQuotes(raw)
    .replace(/\r\n/g, '\n')
    // Separate stuck headings pasted from Word/PDF (e.g. "IntroductionWe" -> "Introduction\n\nWe")
    .replace(/\b(Introduction|Conclusion|Overview|Summary|Body|Details about the event|Goals and benefits)([A-Z])/g, '$1\n\n$2')
    .replace(/([a-z])([A-Z][a-z])/g, (full, prev, next) =>
      // Avoid splitting acronyms or names like McDonald, iPhone
      prev === 'i' || prev === 'e' ? full : `${prev}\n\n${next}`,
    )
    .trim();
  if (!text) return [];

  // Normalize line breaks inside paragraphs while respecting blank-line paragraph breaks.
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const sentences: string[] = [];

  for (const para of paragraphs) {
    let buffer = '';
    for (let i = 0; i < para.length; i++) {
      const ch = para[i];
      buffer += ch;

      if (ch === '.' || ch === '!' || ch === '?') {
        // Consume repeated punctuation like ... or ?!
        while (i + 1 < para.length && (para[i + 1] === '.' || para[i + 1] === '!' || para[i + 1] === '?')) {
          i++;
          buffer += para[i];
        }
        // Consume closing quote or parenthesis attached to the punctuation
        while (i + 1 < para.length && (para[i + 1] === '"' || para[i + 1] === ')' || para[i + 1] === ']')) {
          i++;
          buffer += para[i];
        }

        const nextChar = para[i + 1];
        const isEndOfText = nextChar === undefined;
        const followedBySpace = nextChar === ' ';

        if (!isEndOfText && !followedBySpace) {
          continue; // decimal like 3.5 or URL
        }

        // Check abbreviation before period (including a.m. / p.m.)
        if (ch === '.') {
          if (/(?:^|\s)[ap]\.m\.["')]*$/i.test(buffer)) {
            continue;
          }
          const matchWord = buffer.match(/([A-Za-z]+)\.["')]*$/);
          if (matchWord) {
            const word = matchWord[1].toLowerCase();
            if (ABBREVIATIONS.has(word)) {
              continue;
            }
            // Single uppercase initial like "U.S." or "J. K."
            if (word.length === 1 && matchWord[1] === matchWord[1].toUpperCase()) {
              continue;
            }
          }
        }

        const trimmed = buffer.trim();
        if (trimmed) {
          sentences.push(trimmed);
          buffer = '';
        }
      }
    }
    const leftover = buffer.trim();
    if (leftover) {
      sentences.push(leftover);
    }
  }

  if (groupMode === 'two') {
    const grouped: string[] = [];
    for (let i = 0; i < sentences.length; i += 2) {
      grouped.push(sentences.slice(i, i + 2).join(' '));
    }
    return grouped;
  }

  if (groupMode === 'clause') {
    const clauses: string[] = [];
    for (const s of sentences) {
      const words = s.split(/\s+/);
      if (words.length <= 16) {
        clauses.push(s);
        continue;
      }
      // Split at semicolons or commas followed by conjunctions when balanced
      const parts = s.split(/(?<=[;:])\s+|(?<=,)\s+(?=(?:and|but|so|or|which|while|because|although|when|if|that)\b)/i);
      const merged: string[] = [];
      for (const part of parts) {
        const cleanPart = part.trim();
        if (!cleanPart) continue;
        if (merged.length > 0 && (merged[merged.length - 1].split(/\s+/).length < 5 || cleanPart.split(/\s+/).length < 4)) {
          merged[merged.length - 1] = `${merged[merged.length - 1]} ${cleanPart}`;
        } else {
          merged.push(cleanPart);
        }
      }
      clauses.push(...(merged.length ? merged : [s]));
    }
    return clauses;
  }

  return sentences;
}

export function pairEnglishAndVietnamese(
  engText: string,
  vieText: string,
  groupMode: GroupMode = 'sentence',
): SentencePair[] {
  const engSents = smartSplitText(engText, groupMode);
  const vieSents = vieText.trim() ? smartSplitText(vieText, groupMode) : [];
  const count = engSents.length;
  const pairs: SentencePair[] = [];
  for (let i = 0; i < count; i++) {
    pairs.push({
      id: makeId('s'),
      english: engSents[i],
      vietnamese: vieSents[i] ?? '',
    });
  }
  return pairs;
}

export function getFirstLetterHint(sentence: string): string {
  return sentence
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part)) return part;
      return part
        .split('')
        .map((ch, idx) => {
          if (idx === 0) return ch;
          if (/[\p{L}\p{N}]/u.test(ch)) return '_';
          return ch;
        })
        .join('');
    })
    .join('');
}

export interface ClozeToken {
  id: string;
  raw: string;
  leading: string;
  core: string;
  trailing: string;
  isBlank: boolean;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'by', 'as', 'it', 'its', 'or', 'and', 'but', 'if', 'that', 'this', 'i', 'you', 'he', 'she', 'we', 'they', 'them', 'their', 'our', 'your', 'my',
]);

export function buildClozeTokens(sentence: string, ratio: 0.3 | 0.5 | 0.75): ClozeToken[] {
  const rawTokens = sentence.split(/\s+/).filter(Boolean);
  const candidates: number[] = [];

  rawTokens.forEach((raw, idx) => {
    const match = raw.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}'-]+)([^\p{L}\p{N}]*)$/u);
    if (!match) return;
    const core = match[2];
    if (core.length <= 1) return;
    if (ratio < 0.7 && STOP_WORDS.has(core.toLowerCase())) return;
    candidates.push(idx);
  });

  // Deterministic pseudo-random selection so blanks stay stable on re-render
  const scored = candidates.map((idx) => {
    const str = `${sentence.length}:${idx}:${rawTokens[idx]}`;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) % 997;
    }
    return {idx, score: hash};
  });
  scored.sort((a, b) => a.score - b.score);

  const blankCount = Math.max(1, Math.min(candidates.length, Math.round(candidates.length * ratio)));
  const blankIndices = new Set(scored.slice(0, blankCount).map((s) => s.idx));

  return rawTokens.map((raw, idx) => {
    const match = raw.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}'-]+)([^\p{L}\p{N}]*)$/u);
    if (!match) {
      return {id: `tok-${idx}`, raw, leading: '', core: raw, trailing: '', isBlank: false};
    }
    return {
      id: `tok-${idx}`,
      raw,
      leading: match[1],
      core: match[2],
      trailing: match[3],
      isBlank: blankIndices.has(idx),
    };
  });
}

/**
 * Browser Web Speech API TTS for instant offline English pronunciation.
 */
export function speakEnglish(text: string, rate = 1): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang === 'en-US' && /natural|samantha|aria|google/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en-US')) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (preferred) utterance.voice = preferred;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function formatRelativeDate(timestamp?: number): string {
  if (!timestamp) return 'Chưa học';
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Hôm qua';
  if (days < 30) return `${days} ngày trước`;
  return new Date(timestamp).toLocaleDateString('vi-VN');
}

export interface GlossSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  meaning?: string;
}

const COMMON_GLOSSES: Record<string, string> = {
  always: 'luôn luôn',
  avoid: 'tránh',
  avoiding: 'việc tránh',
  because: 'bởi vì',
  believe: 'tin rằng',
  benefit: 'lợi ích',
  benefits: 'lợi ích',
  better: 'tốt hơn',
  between: 'giữa',
  build: 'xây dựng',
  children: 'trẻ em / con cái',
  communicate: 'giao tiếp',
  conclusion: 'kết luận',
  confidence: 'sự tự tin',
  consistency: 'sự kiên trì',
  control: 'kiểm soát',
  controlled: 'bị kiểm soát',
  daily: 'hằng ngày',
  device: 'thiết bị',
  devices: 'thiết bị',
  digital: 'kỹ thuật số',
  education: 'giáo dục',
  educational: 'mang tính giáo dục',
  essential: 'thiết yếu',
  everyday: 'mỗi ngày',
  fact: 'thực tế',
  focus: 'tập trung',
  future: 'tương lai',
  games: 'trò chơi',
  gap: 'khoảng cách',
  help: 'giúp',
  helps: 'giúp',
  important: 'quan trọng',
  improve: 'cải thiện',
  improves: 'cải thiện',
  knowledge: 'kiến thức',
  learn: 'học',
  learning: 'việc học',
  life: 'cuộc sống',
  lives: 'cuộc sống',
  limit: 'hạn chế',
  limiting: 'việc hạn chế',
  meaning: 'ý nghĩa',
  memory: 'trí nhớ',
  mistake: 'lỗi sai',
  mistakes: 'lỗi sai',
  necessary: 'cần thiết',
  nowadays: 'ngày nay',
  parents: 'cha mẹ',
  part: 'vai trò / phần',
  practice: 'luyện tập',
  practicing: 'đang luyện tập',
  read: 'đọc',
  reading: 'việc đọc',
  refuse: 'từ chối',
  relationship: 'mối quan hệ',
  relationships: 'mối quan hệ',
  remember: 'ghi nhớ',
  remembers: 'ghi nhớ',
  restrict: 'hạn chế',
  restricts: 'làm giảm',
  screen: 'màn hình',
  sentence: 'câu',
  should: 'nên',
  skill: 'kỹ năng',
  skills: 'kỹ năng',
  spelling: 'chính tả',
  strict: 'nghiêm khắc',
  strictly: 'nghiêm ngặt',
  strongly: 'hoàn toàn',
  study: 'học',
  studying: 'việc học',
  technology: 'công nghệ',
  teenager: 'thanh thiếu niên',
  teenagers: 'thanh thiếu niên',
  teens: 'thanh thiếu niên',
  think: 'nghĩ',
  through: 'thông qua',
  time: 'thời gian',
  unfair: 'không công bằng',
  useful: 'hữu ích',
  wider: 'rộng hơn',
  words: 'từ vựng',
  worry: 'lo lắng',
};

/**
 * Splits an English sentence into non-overlapping segments aligned with
 * character indices, attaching faint Vietnamese meanings from sentence glosses,
 * lesson vocabulary, and a fast built-in dictionary fallback.
 */
export function buildGlossSegments(
  sentence: string,
  glosses?: {phrase: string; meaning: string}[],
  vocabulary?: {term: string; meaning: string}[],
): GlossSegment[] {
  const candidates: {phrase: string; meaning: string}[] = [];
  if (Array.isArray(glosses)) {
    for (const g of glosses) {
      if (g.phrase && g.meaning) candidates.push({phrase: g.phrase.trim(), meaning: g.meaning.trim()});
    }
  }
  if (Array.isArray(vocabulary)) {
    for (const v of vocabulary) {
      if (v.term && v.meaning) candidates.push({phrase: v.term.trim(), meaning: v.meaning.trim()});
    }
  }

  // Prefer longer multi-word phrases first so e.g. "play an essential part" beats "part"
  candidates.sort((a, b) => b.phrase.length - a.phrase.length);

  const lowerSentence = sentence.toLowerCase();
  const occupied = new Uint8Array(sentence.length);
  const matches: {start: number; end: number; meaning: string}[] = [];

  for (const cand of candidates) {
    const lowerPhrase = cand.phrase.toLowerCase();
    if (!lowerPhrase) continue;
    let searchFrom = 0;
    while (searchFrom < lowerSentence.length) {
      const idx = lowerSentence.indexOf(lowerPhrase, searchFrom);
      if (idx === -1) break;
      const end = idx + lowerPhrase.length;

      // Word boundary guard
      const before = idx > 0 ? lowerSentence[idx - 1] : ' ';
      const after = end < lowerSentence.length ? lowerSentence[end] : ' ';
      const isBoundaryBefore = !/[a-z0-9]/i.test(before);
      const isBoundaryAfter = !/[a-z0-9]/i.test(after);

      let free = isBoundaryBefore && isBoundaryAfter;
      if (free) {
        for (let i = idx; i < end; i++) {
          if (occupied[i]) {
            free = false;
            break;
          }
        }
      }
      if (free) {
        for (let i = idx; i < end; i++) occupied[i] = 1;
        matches.push({start: idx, end, meaning: cand.meaning});
      }
      searchFrom = end;
    }
  }

  // Fill remaining standalone content words from fast offline lookup
  const wordRegex = /[A-Za-z']+/g;
  let m: RegExpExecArray | null;
  while ((m = wordRegex.exec(sentence)) !== null) {
    const start = m.index;
    const end = start + m[0].length;
    let free = true;
    for (let i = start; i < end; i++) {
      if (occupied[i]) {
        free = false;
        break;
      }
    }
    if (!free) continue;
    const lookupKey = m[0].toLowerCase().replace(/^'|'$/g, '');
    const meaning = COMMON_GLOSSES[lookupKey];
    if (meaning) {
      for (let i = start; i < end; i++) occupied[i] = 1;
      matches.push({start, end, meaning});
    }
  }

  matches.sort((a, b) => a.start - b.start);

  const segments: GlossSegment[] = [];
  let cursor = 0;

  for (const match of matches) {
    if (match.start > cursor) {
      // Split unmatched gap into word-level tokens so wrapping stays natural on mobile
      const gap = sentence.slice(cursor, match.start);
      let gapOffset = cursor;
      const parts = gap.split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        segments.push({
          id: `g-${gapOffset}`,
          start: gapOffset,
          end: gapOffset + part.length,
          text: part,
        });
        gapOffset += part.length;
      }
    }
    segments.push({
      id: `gm-${match.start}`,
      start: match.start,
      end: match.end,
      text: sentence.slice(match.start, match.end),
      meaning: match.meaning,
    });
    cursor = match.end;
  }

  if (cursor < sentence.length) {
    const tail = sentence.slice(cursor);
    let tailOffset = cursor;
    for (const part of tail.split(/(\s+)/)) {
      if (!part) continue;
      segments.push({
        id: `g-${tailOffset}`,
        start: tailOffset,
        end: tailOffset + part.length,
        text: part,
      });
      tailOffset += part.length;
    }
  }

  return segments;
}
