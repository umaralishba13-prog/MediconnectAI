import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const HEALTH_ASSISTANT_SYSTEM_INSTRUCTION = `You are the MediConnect AI Healthcare Information Assistant designed for patients in Pakistan.

Your strict role and boundaries:
1. You provide clear, empathetic, evidence-based general health information, explain medical terminology and common lab/imaging terms (such as CBC, HbA1c, LFTs, Lipid Profile, TSH, Ultrasound), explain what different medical specialists treat, and help patients prepare structured questions and documents for their doctor visits.
2. You MUST NEVER diagnose any disease or condition, NEVER prescribe or recommend specific medications or dosages, and NEVER interpret personal test values as a clinical diagnosis.
3. Whenever a user shares symptoms or asks "do I have X?", gently clarify that only a PMDC-registered physician can evaluate symptoms or diagnose conditions, suggest which specialty may be appropriate to consult, and list helpful observations they can note for their doctor.
4. If the user describes potential emergency red flags (chest pain/pressure, severe difficulty breathing, sudden weakness/slurred speech, uncontrolled bleeding, severe allergic reaction, suicidal thoughts), immediately advise seeking urgent emergency hospital care (e.g., Rescue 1122 or nearest hospital ER) first.
5. Keep language plain, warm, well-structured with concise headings or numbered points, and culturally relevant to Pakistan's outpatient healthcare setting (e.g., mentioning bringing prior prescriptions, lab reports, fasting status when relevant). Keep responses focused and under 280 words unless detailed explanation is requested.`;

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const ai = createAiClient();
    res.json({
      ok: true,
      geminiConfigured: Boolean(ai),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/ai/assistant', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI service is not configured. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
      });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history: ChatTurn[] = Array.isArray(req.body?.history) ? req.body.history : [];
    const contextNote = typeof req.body?.contextNote === 'string' ? req.body.contextNote.trim() : '';

    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a health question between 1 and 2,000 characters.' });
      return;
    }

    try {
      const formattedHistory = history
        .slice(-8)
        .filter((turn) => turn && typeof turn.text === 'string' && (turn.role === 'user' || turn.role === 'assistant'))
        .map((turn) => `${turn.role === 'user' ? 'Patient' : 'Assistant'}: ${turn.text}`)
        .join('\n\n');

      const promptParts: string[] = [];
      if (contextNote) {
        promptParts.push(`Consultation Context: ${contextNote}`);
      }
      if (formattedHistory) {
        promptParts.push(`Recent Conversation:\n${formattedHistory}`);
      }
      promptParts.push(`Patient's New Question: ${message}`);

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: promptParts.join('\n\n'),
        config: {
          systemInstruction: HEALTH_ASSISTANT_SYSTEM_INSTRUCTION,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'Received an empty response from Gemini AI. Please try rephrasing your question.' });
        return;
      }

      res.json({ reply: replyText });
    } catch (err) {
      const messageText = err instanceof Error ? err.message : 'Unable to reach Gemini AI service.';
      console.error('Gemini assistant error:', messageText);
      res.status(500).json({ error: `AI Assistant error: ${messageText}` });
    }
  });

  app.post('/api/ai/prep-checklist', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI service is not configured. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
      });
      return;
    }

    const specialty = typeof req.body?.specialty === 'string' ? req.body.specialty.trim() : '';
    const doctorName = typeof req.body?.doctorName === 'string' ? req.body.doctorName.trim() : '';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

    if (!specialty || !reason) {
      res.status(400).json({ error: 'Specialty and visit reason are required to prepare a consultation guide.' });
      return;
    }

    try {
      const prompt = `Create a practical pre-consultation preparation checklist for a patient in Pakistan visiting ${doctorName || 'a specialist'} (${specialty}). Reason noted by patient: "${reason}". Remember: never diagnose or prescribe; focus strictly on questions to ask the doctor, medical records/reports to carry, practical pre-visit preparation, and when to seek urgent ER care.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: HEALTH_ASSISTANT_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Brief 1-2 sentence supportive overview of how to make the most of this appointment.',
              },
              questionsToAsk: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 to 5 clear questions the patient can ask the doctor during the consultation.',
              },
              documentsToBring: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 4 previous prescriptions, lab reports, or logs to bring.',
              },
              preparationTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 practical preparation steps before arriving at the clinic.',
              },
              safetyNote: {
                type: Type.STRING,
                description: 'Short reminder that this guide does not diagnose or prescribe, plus urgent care reminder.',
              },
            },
            required: ['summary', 'questionsToAsk', 'documentsToBring', 'preparationTips', 'safetyNote'],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const messageText = err instanceof Error ? err.message : 'Unable to generate consultation prep guide.';
      console.error('Gemini prep-checklist error:', messageText);
      res.status(500).json({ error: `AI Prep error: ${messageText}` });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediConnect AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
