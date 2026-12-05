import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, Type} from '@google/genai';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

interface SanitizedBriefingInput {
  summary: {
    totalSkusTracked: number;
    totalUnitsInNetwork: number;
    criticalCount: number;
    warningCount: number;
    expiryRiskBatchCount: number;
    totalUnitsAtExpiryRisk: number;
    activeTransferProposals: number;
    pendingReorderCount: number;
  };
  simulation: {
    demandSurgePercent: number;
    leadTimeShiftDays: number;
    maxTransferDistanceKm: number;
  };
  topDecisions: Array<{
    severity: string;
    title: string;
    whyHappening: string;
    recommendedAction: string;
    expectedImpact: string;
  }>;
  topTransfers: Array<{
    medicineDisplayName: string;
    donorFacilityName: string;
    recipientFacilityName: string;
    recommendedUnits: number;
    expiryUnitsSaved: number;
    distanceKm: number;
  }>;
}

function sanitizeString(value: unknown, maxLen = 220): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeFiniteNumber(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.min(max, Math.max(min, value));
}

function validateBriefingPayload(body: unknown): SanitizedBriefingInput | null {
  if (!body || typeof body !== 'object') {
    return null;
  }
  const raw = body as Record<string, unknown>;
  if (!raw.summary || typeof raw.summary !== 'object' || !raw.simulation || typeof raw.simulation !== 'object') {
    return null;
  }

  const s = raw.summary as Record<string, unknown>;
  const sim = raw.simulation as Record<string, unknown>;

  const totalSkusTracked = sanitizeFiniteNumber(s.totalSkusTracked, 0, 10000);
  const totalUnitsInNetwork = sanitizeFiniteNumber(s.totalUnitsInNetwork, 0, 10000000);
  const criticalCount = sanitizeFiniteNumber(s.criticalCount, 0, 10000);
  const warningCount = sanitizeFiniteNumber(s.warningCount, 0, 10000);
  const expiryRiskBatchCount = sanitizeFiniteNumber(s.expiryRiskBatchCount, 0, 10000);
  const totalUnitsAtExpiryRisk = sanitizeFiniteNumber(s.totalUnitsAtExpiryRisk, 0, 10000000);
  const activeTransferProposals = sanitizeFiniteNumber(s.activeTransferProposals, 0, 10000);
  const pendingReorderCount = sanitizeFiniteNumber(s.pendingReorderCount, 0, 10000);

  const demandSurgePercent = sanitizeFiniteNumber(sim.demandSurgePercent, 0, 300);
  const leadTimeShiftDays = sanitizeFiniteNumber(sim.leadTimeShiftDays, -14, 60);
  const maxTransferDistanceKm = sanitizeFiniteNumber(sim.maxTransferDistanceKm, 1, 2000);

  if (
    totalSkusTracked === null ||
    totalUnitsInNetwork === null ||
    criticalCount === null ||
    warningCount === null ||
    expiryRiskBatchCount === null ||
    totalUnitsAtExpiryRisk === null ||
    activeTransferProposals === null ||
    pendingReorderCount === null ||
    demandSurgePercent === null ||
    leadTimeShiftDays === null ||
    maxTransferDistanceKm === null
  ) {
    return null;
  }

  const rawDecisions = Array.isArray(raw.topDecisions) ? raw.topDecisions.slice(0, 6) : [];
  const topDecisions = rawDecisions
    .filter((d): d is Record<string, unknown> => Boolean(d && typeof d === 'object'))
    .map((d) => ({
      severity: sanitizeString(d.severity, 20),
      title: sanitizeString(d.title, 160),
      whyHappening: sanitizeString(d.whyHappening, 280),
      recommendedAction: sanitizeString(d.recommendedAction, 220),
      expectedImpact: sanitizeString(d.expectedImpact, 220),
    }));

  const rawTransfers = Array.isArray(raw.topTransfers) ? raw.topTransfers.slice(0, 6) : [];
  const topTransfers = rawTransfers
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t) => ({
      medicineDisplayName: sanitizeString(t.medicineDisplayName, 100),
      donorFacilityName: sanitizeString(t.donorFacilityName, 100),
      recipientFacilityName: sanitizeString(t.recipientFacilityName, 100),
      recommendedUnits: sanitizeFiniteNumber(t.recommendedUnits, 0, 100000) ?? 0,
      expiryUnitsSaved: sanitizeFiniteNumber(t.expiryUnitsSaved, 0, 100000) ?? 0,
      distanceKm: sanitizeFiniteNumber(t.distanceKm, 0, 5000) ?? 0,
    }));

  return {
    summary: {
      totalSkusTracked,
      totalUnitsInNetwork,
      criticalCount,
      warningCount,
      expiryRiskBatchCount,
      totalUnitsAtExpiryRisk,
      activeTransferProposals,
      pendingReorderCount,
    },
    simulation: {
      demandSurgePercent,
      leadTimeShiftDays,
      maxTransferDistanceKm,
    },
    topDecisions,
    topTransfers,
  };
}

function getAiClient(): GoogleGenAI | null {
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '128kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok'});
  });

  app.post('/api/ai/briefing', async (req, res) => {
    const validated = validateBriefingPayload(req.body);
    if (!validated) {
      res.status(400).json({
        error: 'Invalid supply-chain briefing request payload.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate live AI briefings.',
      });
      return;
    }

    const prompt = [
      'Analyze the current healthcare supply-chain snapshot and produce an executive clinical briefing.',
      `Network Summary: ${JSON.stringify(validated.summary)}`,
      `Simulation Parameters: ${JSON.stringify(validated.simulation)}`,
      `Priority Decisions: ${JSON.stringify(validated.topDecisions)}`,
      `Recommended Transfers: ${JSON.stringify(validated.topTransfers)}`,
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a clinical hospital supply-chain director. Write crisp, factual, high-clarity guidance strictly grounded in the provided JSON metrics. Keep executiveSummary to 2-3 plain sentences, priorityActions to 3 concise actionable bullet strings naming exact facilities and medicines, and riskWatchout to 1-2 sentences highlighting secondary expiry or lead-time risk.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: {
                type: Type.STRING,
                description: '2-3 sentence executive summary of network stockout and expiry posture.',
              },
              priorityActions: {
                type: Type.ARRAY,
                items: {type: Type.STRING},
                description: 'Exactly 3 concrete supply-chain actions referencing specific facilities and medicines.',
              },
              riskWatchout: {
                type: Type.STRING,
                description: '1-2 sentence watchout on lead-time or expiry risks.',
              },
            },
            required: ['executiveSummary', 'priorityActions', 'riskWatchout'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The AI service returned an empty briefing response. Please retry.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        executiveSummary?: string;
        priorityActions?: unknown[];
        riskWatchout?: string;
      };

      res.json({
        executiveSummary: sanitizeString(parsed.executiveSummary, 800),
        priorityActions: Array.isArray(parsed.priorityActions)
          ? parsed.priorityActions
              .map((item) => sanitizeString(item, 280))
              .filter((item) => item.length > 0)
              .slice(0, 4)
          : [],
        riskWatchout: sanitizeString(parsed.riskWatchout, 500),
        generatedAtIso: new Date().toISOString(),
        model: MODEL_NAME,
      });
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to generate AI briefing from the upstream model.';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(status).json({
        error: `AI briefing failed: ${sanitizeString(message, 220)}`,
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    process.stdout.write(`MedLink server running on http://0.0.0.0:${PORT}\n`);
  });
}

startServer().catch((err) => {
  process.stderr.write(`Server startup error: ${String(err)}\n`);
  process.exit(1);
});
