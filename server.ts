import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({limit: '15mb'}));
app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
    res.status(400).json({error: 'Dữ liệu gửi lên không hợp lệ hoặc quá lớn.'});
    return;
  }
  next(err);
});

// Shared Gemini client for text & multimodal extraction
const textAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
    })
  : null;

// Dedicated v1beta client for audio transcription (gemini-3.5-transcribe)
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
    })
  : null;

function getTextClient() {
  if (textAi) return textAi;
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function getAudioClient() {
  if (audioAi) return audioAi;
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    apiVersion: 'v1beta',
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function handleApiError(res: express.Response, err: unknown, fallbackMsg: string) {
  const message = err instanceof Error ? err.message : 'Lỗi không xác định';
  console.error('API error:', message);
  if (
    message.includes('403') ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('API_KEY_INVALID')
  ) {
    res.status(403).json({
      error: 'Khóa API chưa hợp lệ hoặc chưa có quyền. Vui lòng kiểm tra Settings > Secrets.',
    });
    return;
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'Đã chạm giới hạn lượt gọi tạm thời. Vui lòng thử lại sau ít phút.',
    });
    return;
  }
  res.status(500).json({error: fallbackMsg});
}

app.get('/api/health', (_req, res) => {
  res.json({ok: true});
});

/**
 * Split & translate English or segment Vietnamese passages (+ optional image input).
 */
app.post('/api/split-translate', async (req, res) => {
  const {
    englishText,
    vietnameseText,
    language = 'en',
    groupMode = 'sentence',
    imageBase64,
    imageMimeType,
  } = req.body ?? {};

  const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;
  const cleanedPrimary = typeof englishText === 'string' ? englishText.trim().slice(0, 15000) : '';
  const cleanedSecondary =
    typeof vietnameseText === 'string' ? vietnameseText.trim().slice(0, 15000) : '';

  if (!cleanedPrimary && !hasImage) {
    res.status(400).json({error: 'Vui lòng dán nội dung hoặc tải ảnh cần tách.'});
    return;
  }

  const ai = getTextClient();
  if (!ai) {
    res.status(503).json({
      error: 'Chưa tìm thấy khóa GEMINI_API_KEY ở máy chủ.',
    });
    return;
  }

  const isVi = language === 'vi';
  const groupingInstruction =
    groupMode === 'two'
      ? 'Group into chunks of 2 natural sentences.'
      : groupMode === 'clause'
        ? 'Split long sentences (>16 words) into shorter memorable clauses.'
        : 'Split cleanly into individual complete sentences, preserving abbreviations like Mr., Dr., a.m., p.m.';

  const promptText = isVi
    ? `Segment this Vietnamese study passage into clear sentences/key points so a student can memorize it by typing word-by-word or sentence-by-sentence. Put the clean Vietnamese sentence in "english" (target text to type) and put a concise memory cue / summary keyword phrase in Vietnamese inside "vietnamese" (so the student recalls the full sentence from the cue). Return 3-6 key terms in "vocabulary" and leave "glosses" empty [].\n\nGrouping rule: ${groupingInstruction}\n\nTEXT:\n${cleanedPrimary || '(Read all Vietnamese text accurately from the attached image.)'}`
    : cleanedSecondary
      ? `Segment the English passage and align it with the Vietnamese translation. Include concise Vietnamese glosses (1-4 words) for key words/phrases in each sentence.\n\nGrouping rule: ${groupingInstruction}\n\nENGLISH:\n${cleanedPrimary}\n\nVIETNAMESE:\n${cleanedSecondary}`
      : `Segment this English passage (or transcribe it from the attached image first) into clean sentences, translate each into natural Vietnamese, provide concise Vietnamese glosses (1-4 words) for key words/phrases in each sentence, and extract 4-8 key vocabulary phrases.\n\nGrouping rule: ${groupingInstruction}\n\nENGLISH:\n${cleanedPrimary || '(Transcribe all English text accurately from the attached image.)'}`;

  const inputPayload = hasImage
    ? [
        {
          type: 'image' as const,
          mime_type: typeof imageMimeType === 'string' && imageMimeType ? imageMimeType : 'image/jpeg',
          data: imageBase64,
        },
        {type: 'text' as const, text: promptText},
      ]
    : promptText;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are an expert Vietnamese & English study assistant. Keep source text faithful without hallucinating. Return strictly valid JSON matching the schema.',
      input: inputPayload,
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: {type: 'string'},
            pairs: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  english: {type: 'string'},
                  vietnamese: {type: 'string'},
                  glosses: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        phrase: {type: 'string'},
                        meaning: {type: 'string'},
                      },
                      required: ['phrase', 'meaning'],
                    },
                  },
                },
                required: ['english', 'vietnamese', 'glosses'],
              },
            },
            vocabulary: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  term: {type: 'string'},
                  meaning: {type: 'string'},
                  note: {type: 'string'},
                },
                required: ['term', 'meaning', 'note'],
              },
            },
          },
          required: ['title', 'pairs', 'vocabulary'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({error: 'Không nhận được kết quả hợp lệ từ máy chủ.'});
      return;
    }

    const parsed = JSON.parse(rawText);
    const pairs = Array.isArray(parsed.pairs)
      ? parsed.pairs
          .filter(
            (p: {english?: unknown; vietnamese?: unknown}) =>
              typeof p?.english === 'string' && p.english.trim().length > 0,
          )
          .map(
            (p: {
              english: string;
              vietnamese?: string;
              glosses?: Array<{phrase?: unknown; meaning?: unknown}>;
            }) => ({
              english: p.english.trim(),
              vietnamese:
                typeof p.vietnamese === 'string' && p.vietnamese.trim()
                  ? p.vietnamese.trim()
                  : 'Gợi ý ghi nhớ',
              glosses: Array.isArray(p.glosses)
                ? p.glosses
                    .filter(
                      (g): g is {phrase: string; meaning: string} =>
                        typeof g?.phrase === 'string' &&
                        typeof g?.meaning === 'string' &&
                        g.phrase.trim().length > 0 &&
                        g.meaning.trim().length > 0,
                    )
                    .map((g) => ({phrase: g.phrase.trim(), meaning: g.meaning.trim()}))
                : [],
            }),
          )
      : [];

    if (pairs.length === 0) {
      res.status(502).json({error: 'Không tách được câu từ nội dung đã gửi.'});
      return;
    }

    const vocabulary = Array.isArray(parsed.vocabulary)
      ? parsed.vocabulary
          .filter(
            (v: {term?: unknown; meaning?: unknown}) =>
              typeof v?.term === 'string' && typeof v?.meaning === 'string',
          )
          .slice(0, 10)
          .map((v: {term: string; meaning: string; note?: string}) => ({
            term: v.term.trim(),
            meaning: v.meaning.trim(),
            note: typeof v.note === 'string' ? v.note.trim() : '',
          }))
      : [];

    res.json({
      title:
        typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Bài học mới',
      pairs,
      vocabulary,
    });
  } catch (err) {
    handleApiError(res, err, 'Không thể tách và dịch tự động lúc này.');
  }
});

/**
 * Explain sentence structure for English or Vietnamese memorization.
 */
app.post('/api/explain-sentence', async (req, res) => {
  const {english, vietnamese} = req.body ?? {};
  if (typeof english !== 'string' || !english.trim()) {
    res.status(400).json({error: 'Thiếu câu cần phân tích.'});
    return;
  }

  const ai = getTextClient();
  if (!ai) {
    res.status(503).json({error: 'Chưa cấu hình GEMINI_API_KEY để phân tích câu.'});
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are a concise Vietnamese tutor. Break down the sentence into memorable chunks, highlight key collocations/keywords, and give one short memorization tip in Vietnamese.',
      input: `Sentence: "${english.trim()}"\nMeaning/cue: "${typeof vietnamese === 'string' ? vietnamese.trim() : ''}"`,
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            structure: {type: 'string'},
            highlights: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  phrase: {type: 'string'},
                  meaning: {type: 'string'},
                },
                required: ['phrase', 'meaning'],
              },
            },
            tip: {type: 'string'},
          },
          required: ['structure', 'highlights', 'tip'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({error: 'Không nhận được giải thích từ máy chủ.'});
      return;
    }
    res.json(JSON.parse(rawText));
  } catch (err) {
    handleApiError(res, err, 'Không thể phân tích câu lúc này.');
  }
});

/**
 * Extract Grade 11 Math/Physics/Chemistry formulas from text or uploaded image.
 */
app.post('/api/extract-formulas', async (req, res) => {
  const {text, imageBase64, imageMimeType, defaultSubject = 'math'} = req.body ?? {};
  const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;
  const cleanedText = typeof text === 'string' ? text.trim().slice(0, 12000) : '';

  if (!cleanedText && !hasImage) {
    res.status(400).json({error: 'Vui lòng dán danh sách công thức hoặc tải ảnh đề cương.'});
    return;
  }

  const ai = getTextClient();
  if (!ai) {
    res.status(503).json({error: 'Chưa cấu hình GEMINI_API_KEY.'});
    return;
  }

  const prompt = `Extract Grade 11 Math/Physics/Chemistry formulas for fast mobile memorization (no LaTeX backslashes — use clean Unicode symbols like ², ³, √, π, ω, φ, Δ, →, ⇌, ≤, ≥, ·, /). For each formula provide:
- subject: "math", "physics", or "chemistry" (fallback "${defaultSubject}")
- topic: short Vietnamese chapter name
- name: short Vietnamese formula name
- formula: clean Unicode formula string
- tokens: 4 to 8 ordered clickable pieces that concatenate into the formula (e.g. ["v", "=", "v₀", "+", "a·t"])
- missingHint: one key symbol/unit/condition question in Vietnamese (e.g. "Đơn vị của ω là gì?" or "Điều kiện phản ứng là gì?")
- missingAnswer: short answer to missingHint
- scenario: a short 1-line problem cue in Vietnamese describing when to use this formula
\n${cleanedText ? `TEXT:\n${cleanedText}` : 'Read all formulas accurately from the attached image.'}`;

  const inputPayload = hasImage
    ? [
        {
          type: 'image' as const,
          mime_type: typeof imageMimeType === 'string' && imageMimeType ? imageMimeType : 'image/jpeg',
          data: imageBase64,
        },
        {type: 'text' as const, text: prompt},
      ]
    : prompt;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are a Vietnamese Grade 11 Math, Physics, and Chemistry teacher. Return strictly valid JSON with Unicode formulas (never raw LaTeX).',
      input: inputPayload,
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            formulas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subject: {type: 'string'},
                  topic: {type: 'string'},
                  name: {type: 'string'},
                  formula: {type: 'string'},
                  tokens: {type: 'array', items: {type: 'string'}},
                  missingHint: {type: 'string'},
                  missingAnswer: {type: 'string'},
                  scenario: {type: 'string'},
                },
                required: [
                  'subject',
                  'topic',
                  'name',
                  'formula',
                  'tokens',
                  'missingHint',
                  'missingAnswer',
                  'scenario',
                ],
              },
            },
          },
          required: ['formulas'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({error: 'Không nhận được công thức từ máy chủ.'});
      return;
    }
    res.json(JSON.parse(rawText));
  } catch (err) {
    handleApiError(res, err, 'Không thể trích xuất công thức lúc này.');
  }
});

/**
 * Generate vivid 1-line Vietnamese Memory Palace association hooks linking each room anchor to a knowledge item.
 */
app.post('/api/palace-hooks', async (req, res) => {
  const {items} = req.body ?? {};
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({error: 'Thiếu danh sách kiến thức để tạo gợi ý liên tưởng.'});
    return;
  }

  const ai = getTextClient();
  if (!ai) {
    res.status(503).json({error: 'Chưa cấu hình GEMINI_API_KEY.'});
    return;
  }

  const compact = items.slice(0, 12).map((it: {anchorName?: string; text?: string}, idx: number) => ({
    idx,
    anchorName: String(it.anchorName ?? ''),
    text: String(it.text ?? '').slice(0, 220),
  }));

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are a memory champion coach for Vietnamese high school students. For each room object (anchorName) and knowledge item (text), create ONE short vivid, funny, concrete Vietnamese visual mental image (max 18 words) linking the physical object directly to the meaning/keyword of the item.',
      input: JSON.stringify(compact),
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            hooks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  idx: {type: 'integer'},
                  hook: {type: 'string'},
                },
                required: ['idx', 'hook'],
              },
            },
          },
          required: ['hooks'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({error: 'Không tạo được gợi ý liên tưởng.'});
      return;
    }
    res.json(JSON.parse(rawText));
  } catch (err) {
    handleApiError(res, err, 'Không thể tạo gợi ý liên tưởng lúc này.');
  }
});

/**
 * Transcribe recorded audio with gemini-3.5-transcribe (v1beta) and compare it against the reference text.
 */
app.post('/api/transcribe-and-check', async (req, res) => {
  const {audioBase64, audioMimeType = 'audio/webm', referenceText, language = 'vi'} = req.body ?? {};
  if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
    res.status(400).json({error: 'Không nhận được dữ liệu ghi âm.'});
    return;
  }
  if (typeof referenceText !== 'string' || !referenceText.trim()) {
    res.status(400).json({error: 'Thiếu văn bản gốc để đối chiếu.'});
    return;
  }

  const aClient = getAudioClient();
  const tClient = getTextClient();
  if (!aClient || !tClient) {
    res.status(503).json({error: 'Chưa cấu hình GEMINI_API_KEY.'});
    return;
  }

  try {
    // Strip codec suffix like "audio/webm;codecs=opus" -> "audio/webm"
    const cleanMime = String(audioMimeType).split(';')[0].trim() || 'audio/webm';
    const transcribeRes = await aClient.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: cleanMime,
        },
        {
          type: 'text',
          text:
            language === 'en'
              ? 'Transcribe this English reading accurately verbatim.'
              : 'Chép lại chính xác nguyên văn đoạn đọc tiếng Việt này (giữ đúng dấu tiếng Việt).',
        },
      ],
      store: false,
    });

    const transcript = transcribeRes.output_text?.trim() || '';
    if (!transcript) {
      res.status(502).json({
        error: 'Không nghe rõ giọng nói trong bản ghi âm. Hãy thử ghi âm gần micro hơn.',
      });
      return;
    }

    const evalRes = await tClient.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are a strict but helpful Vietnamese teacher evaluating a student reading/reciting from memory. Compare the student transcript against the reference passage. Ignore minor filler words. Return a percentage score (0-100) for overall idea retention, exact list of correctly recalled points, missing ideas/phrases, and mistakes/distortions in Vietnamese.',
      input: `REFERENCE PASSAGE:\n${referenceText.trim()}\n\nSTUDENT TRANSCRIPT:\n${transcript}`,
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: {type: 'integer'},
            summary: {type: 'string'},
            matchedPoints: {type: 'array', items: {type: 'string'}},
            missingPoints: {type: 'array', items: {type: 'string'}},
            wrongPoints: {type: 'array', items: {type: 'string'}},
          },
          required: ['score', 'summary', 'matchedPoints', 'missingPoints', 'wrongPoints'],
        },
      },
    });

    const evalJson = evalRes.output_text?.trim() ? JSON.parse(evalRes.output_text.trim()) : null;
    res.json({
      transcript,
      evaluation: evalJson,
    });
  } catch (err) {
    handleApiError(res, err, 'Không thể nhận diện và chấm bài ghi âm lúc này.');
  }
});

/**
 * Evaluate a typed/dictated recall attempt against the reference text.
 */
app.post('/api/check-recall', async (req, res) => {
  const {referenceText, attemptText} = req.body ?? {};
  if (typeof referenceText !== 'string' || typeof attemptText !== 'string') {
    res.status(400).json({error: 'Thiếu văn bản gốc hoặc nội dung bạn nhớ lại.'});
    return;
  }

  const ai = getTextClient();
  if (!ai) {
    res.status(503).json({error: 'Chưa cấu hình GEMINI_API_KEY.'});
    return;
  }

  try {
    const evalRes = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are a concise Vietnamese teacher checking how accurately a student recalled a passage from memory. Return score (0-100), brief summary, matchedPoints, missingPoints, and wrongPoints in Vietnamese.',
      input: `REFERENCE PASSAGE:\n${referenceText.trim()}\n\nSTUDENT RECALL:\n${attemptText.trim()}`,
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: {type: 'integer'},
            summary: {type: 'string'},
            matchedPoints: {type: 'array', items: {type: 'string'}},
            missingPoints: {type: 'array', items: {type: 'string'}},
            wrongPoints: {type: 'array', items: {type: 'string'}},
          },
          required: ['score', 'summary', 'matchedPoints', 'missingPoints', 'wrongPoints'],
        },
      },
    });
    const raw = evalRes.output_text?.trim();
    if (!raw) {
      res.status(502).json({error: 'Không nhận được kết quả chấm bài.'});
      return;
    }
    res.json(JSON.parse(raw));
  } catch (err) {
    handleApiError(res, err, 'Không thể chấm bài tự động lúc này.');
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({error: 'Not found'});
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
