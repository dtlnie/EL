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
app.use(express.json({limit: '2mb'}));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ok: true});
});

app.post('/api/split-translate', async (req, res) => {
  const {englishText, vietnameseText, groupMode = 'sentence'} = req.body ?? {};
  if (typeof englishText !== 'string' || !englishText.trim()) {
    res.status(400).json({error: 'Vui lòng nhập đoạn văn tiếng Anh cần tách.'});
    return;
  }

  const cleanedEnglish = englishText.trim().slice(0, 15000);
  const cleanedVietnamese =
    typeof vietnameseText === 'string' ? vietnameseText.trim().slice(0, 15000) : '';

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Chưa tìm thấy khóa GEMINI_API_KEY ở máy chủ. Bạn vẫn có thể dùng chế độ "Tách nhanh không cần AI" hoặc cấu hình khóa trong Settings > Secrets.',
    });
    return;
  }

  const groupingInstruction =
    groupMode === 'two'
      ? 'Group into short study chunks of 2 natural sentences per item (unless a paragraph only has 1 sentence).'
      : groupMode === 'clause'
        ? 'Split long complex sentences into natural memorable clauses when longer than ~18 words, preserving original words and punctuation.'
        : 'Split strictly into individual complete sentences while preserving abbreviations (Mr., e.g., i.e., U.S.) and decimals accurately.';

  const userPrompt = cleanedVietnamese
    ? `Segment the following English passage and align it accurately with the provided Vietnamese translation. If any English sentence lacks a matching Vietnamese sentence, translate it naturally into Vietnamese.\n\nGrouping rule: ${groupingInstruction}\n\nENGLISH:\n${cleanedEnglish}\n\nVIETNAMESE:\n${cleanedVietnamese}`
    : `Segment the following English passage for a Vietnamese learner trying to memorize it by typing sentence-by-sentence, translate every sentence accurately and naturally into Vietnamese, suggest a short Vietnamese title, and extract 4 to 8 key vocabulary words or collocations.\n\nGrouping rule: ${groupingInstruction}\n\nENGLISH:\n${cleanedEnglish}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are an expert English-Vietnamese language teacher. Segment English passages cleanly without dropping or hallucinating sentences. Keep English text faithful to the input (fix only missing spacing or broken line wraps). Provide accurate, natural, idiomatic Vietnamese translations suitable for memorizing the English structure. For each sentence, also return short Vietnamese glosses (1-4 words) for key words and meaningful phrases so they can be shown faintly above the English words. Return strictly valid JSON matching the schema.',
      input: userPrompt,
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Concise Vietnamese lesson title (3 to 8 words).',
            },
            pairs: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  english: {
                    type: 'string',
                    description: 'Clean English sentence or study segment.',
                  },
                  vietnamese: {
                    type: 'string',
                    description: 'Natural Vietnamese translation matching the English segment.',
                  },
                  glosses: {
                    type: 'array',
                    description: 'Key words or short meaningful phrases appearing verbatim inside this English sentence with concise Vietnamese meanings (1-4 words).',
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
                  term: {type: 'string', description: 'Key English word or collocation from the text.'},
                  meaning: {type: 'string', description: 'Concise Vietnamese meaning in context.'},
                  note: {type: 'string', description: 'Short usage tip or part of speech in Vietnamese.'},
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
      res.status(502).json({error: 'Không nhận được kết quả hợp lệ từ máy chủ dịch thuật.'});
      return;
    }

    const parsed = JSON.parse(rawText);
    const pairs = Array.isArray(parsed.pairs)
      ? parsed.pairs
          .filter(
            (p: {english?: unknown; vietnamese?: unknown}) =>
              typeof p?.english === 'string' &&
              p.english.trim().length > 0 &&
              typeof p?.vietnamese === 'string' &&
              p.vietnamese.trim().length > 0,
          )
          .map(
            (p: {
              english: string;
              vietnamese: string;
              glosses?: Array<{phrase?: unknown; meaning?: unknown}>;
            }) => ({
              english: p.english.trim(),
              vietnamese: p.vietnamese.trim(),
              glosses: Array.isArray(p.glosses)
                ? p.glosses
                    .filter(
                      (g): g is {phrase: string; meaning: string} =>
                        typeof g?.phrase === 'string' &&
                        g.phrase.trim().length > 0 &&
                        typeof g?.meaning === 'string' &&
                        g.meaning.trim().length > 0,
                    )
                    .map((g) => ({phrase: g.phrase.trim(), meaning: g.meaning.trim()}))
                : [],
            }),
          )
      : [];

    if (pairs.length === 0) {
      res.status(502).json({error: 'Không thể tách câu từ đoạn văn đã nhập. Hãy thử kiểm tra lại nội dung.'});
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
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Bài học mới',
      pairs,
      vocabulary,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    console.error('split-translate error:', message);
    if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(403).json({
        error: 'Khóa API chưa hợp lệ hoặc chưa có quyền. Vui lòng kiểm tra Settings > Secrets.',
      });
      return;
    }
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Đã chạm giới hạn lượt gọi tạm thời. Bạn có thể thử lại sau ít phút hoặc dùng "Tách nhanh".',
      });
      return;
    }
    res.status(500).json({
      error: 'Không thể tách và dịch tự động lúc này. Bạn có thể dùng nút "Tách nhanh" để học ngay.',
    });
  }
});

app.post('/api/explain-sentence', async (req, res) => {
  const {english, vietnamese} = req.body ?? {};
  if (typeof english !== 'string' || !english.trim()) {
    res.status(400).json({error: 'Thiếu câu tiếng Anh cần giải thích.'});
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY để phân tích cấu trúc câu.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are a concise Vietnamese English tutor. Break down the given English sentence into memorable grammar chunks, highlight tricky spelling or collocations, and give one short memorization tip in Vietnamese.',
      input: `Sentence: "${english.trim()}"\nVietnamese meaning: "${typeof vietnamese === 'string' ? vietnamese.trim() : ''}"`,
      store: false,
      generation_config: {thinking_level: 'minimal'},
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            structure: {
              type: 'string',
              description: 'Short grammar structure breakdown in Vietnamese using slash chunks.',
            },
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
            tip: {
              type: 'string',
              description: 'One practical memory tip in Vietnamese (max 2 sentences).',
            },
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
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    console.error('explain-sentence error:', message);
    res.status(500).json({error: 'Không thể phân tích câu lúc này. Vui lòng thử lại sau.'});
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
