import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = "gemini-4-hydrogen";
const AI_TIMEOUT_MS = 25000;

interface StructuredApiError {
  code: string;
  message: string;
  // NOTE: AI Studio's nginx reverse proxy intercepts 403, 502, 503, and 504
  // and replaces them with /forbidden.html or /warmup.html. All JSON API
  // errors MUST use status codes outside {403, 502, 503, 504}.
  status: number;
}

class AiTimeoutError extends Error {
  constructor(message = "The AI request timed out. Please try again.") {
    super(message);
    this.name = "AiTimeoutError";
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new AiTimeoutError()), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function classifyGeminiError(err: unknown): StructuredApiError {
  if (err instanceof AiTimeoutError) {
    return {
      code: "AI_TIMEOUT",
      message: err.message,
      status: 408,
    };
  }

  const rawMsg = err instanceof Error ? err.message : String(err ?? "Unknown AI error");
  const lower = rawMsg.toLowerCase();

  if (rawMsg.includes("MISSING_API_KEY") || lower.includes("not configured")) {
    return {
      code: "MISSING_API_KEY",
      message:
        "Gemini API key is not configured. Please add GEMINI_API_KEY in the AI Studio Settings > Secrets panel.",
      status: 424,
    };
  }

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("403") ||
    lower.includes("401") ||
    lower.includes("unauthorized")
  ) {
    return {
      code: "INVALID_API_KEY",
      message:
        "The configured Gemini API key is invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.",
      status: 401,
    };
  }

  if (
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("quota") ||
    lower.includes("429")
  ) {
    return {
      code: "RATE_LIMITED",
      message: "Gemini API rate limit or quota reached. Please wait a moment and try again.",
      status: 429,
    };
  }

  if (
    lower.includes("not_found") ||
    (lower.includes("model") && lower.includes("not found")) ||
    lower.includes("unsupported model")
  ) {
    return {
      code: "MODEL_UNAVAILABLE",
      message: `The Gemini model (${GEMINI_MODEL}) is currently unavailable or unsupported.`,
      status: 424,
    };
  }

  if (
    lower.includes("fetch failed") ||
    lower.includes("enotfound") ||
    lower.includes("econnrefused") ||
    lower.includes("network")
  ) {
    return {
      code: "AI_NETWORK_ERROR",
      message:
        "Unable to reach the Gemini API service. Please check network connectivity and try again.",
      status: 500,
    };
  }

  return {
    code: "AI_SERVICE_ERROR",
    message: "The AI service encountered an error while generating your response. Please try again.",
    status: 500,
  };
}

function logServerDiagnostic(route: string, err: unknown, mapped: StructuredApiError): void {
  if (process.env.NODE_ENV !== "production") {
    const safeMsg = err instanceof Error ? err.message : String(err);
    console.error(`[${route}] ${mapped.code} (${mapped.status}): ${safeMsg}`);
  }
}

const FINANCIAL_SYSTEM_RULES =
  "You are SmartFin AI, an accurate personal finance assistant for a user in Pakistan using PKR (Rs.).\n" +
  "Rules:\n" +
  "1. Base every number on the provided Financial Snapshot JSON (which contains exact pre-calculated totals, category spending, budgets, goals, recurring entries, and debts). Never invent transactions or fabricate figures.\n" +
  "2. If a requested data point is missing (for example, a target laptop price not matching the user's hypothetical question), ask clearly or state what is missing rather than making up figures.\n" +
  "3. Clearly distinguish recorded ledger figures from educational recommendations and estimates.\n" +
  "4. Use and explain these exact financial formulas when relevant:\n" +
  "   - Profit = Revenue - Expenses\n" +
  "   - Savings = Total Income - Total Expenses\n" +
  "   - Savings Rate = (Savings / Total Income) × 100\n" +
  "   - Expense Ratio = (Total Expenses / Total Income) × 100\n" +
  "   - Net Worth = Total Assets - Total Liabilities\n" +
  "   - Budget Remaining = Total Budget - Actual Spending\n" +
  "5. Format currency amounts as Rs. X,XXX and use clean Markdown (bullet points, bold key figures, and tables for comparisons when helpful). Keep answers concise and immediately actionable.";

function buildChatHistory(messages: unknown[]) {
  const rawHistory = messages
    .slice(0, -1)
    .filter((m: unknown): m is { role: string; text: string } =>
      Boolean(
        m &&
          typeof m === "object" &&
          "role" in m &&
          "text" in m &&
          typeof (m as { text: unknown }).text === "string" &&
          (m as { text: string }).text.trim().length > 0
      )
    )
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text.trim() }],
    }));

  const firstUserIdx = rawHistory.findIndex((m) => m.role === "user");
  return firstUserIdx === -1 ? [] : rawHistory.slice(firstUserIdx);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.type("application/json").json({
      success: true,
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: GEMINI_MODEL,
      error: null,
    });
  });

  app.post("/api/ai/insight", async (req: Request, res: Response) => {
    res.type("application/json");
    try {
      const { prompt, context } = req.body ?? {};
      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({
          success: false,
          insight: null,
          reply: null,
          error: {
            code: "INVALID_INPUT",
            message: "Please enter a question about your finances.",
          },
        });
        return;
      }

      const ai = getAiClient();
      const systemInstruction =
        `${FINANCIAL_SYSTEM_RULES}\n` +
        "Keep dashboard quick insights concise (2-3 crisp sentences, plain text without tables).";

      const contents =
        `Financial Snapshot:\n${JSON.stringify(context ?? {}, null, 2)}\n\n` +
        `User Question: ${prompt.trim()}`;

      const response = await withTimeout(
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
        AI_TIMEOUT_MS
      );

      const text = response.text?.trim();
      if (!text) {
        res.status(500).json({
          success: false,
          insight: null,
          reply: null,
          error: {
            code: "EMPTY_AI_RESPONSE",
            message: "The AI service returned an empty insight. Please try again.",
          },
        });
        return;
      }

      res.json({
        success: true,
        insight: text,
        reply: text,
        error: null,
      });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      logServerDiagnostic("/api/ai/insight", err, mapped);
      res.status(mapped.status).json({
        success: false,
        insight: null,
        reply: null,
        error: {
          code: mapped.code,
          message: mapped.message,
        },
      });
    }
  });

  app.post("/api/ai/chat", async (req: Request, res: Response) => {
    res.type("application/json");
    try {
      const { messages, context } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({
          success: false,
          reply: null,
          error: {
            code: "INVALID_INPUT",
            message: "Please provide a message to send to SmartFin AI.",
          },
        });
        return;
      }

      const latest = messages[messages.length - 1];
      const latestText =
        latest && typeof latest.text === "string" ? latest.text.trim() : "";
      if (!latestText) {
        res.status(400).json({
          success: false,
          reply: null,
          error: {
            code: "INVALID_INPUT",
            message: "Message text cannot be empty.",
          },
        });
        return;
      }

      const ai = getAiClient();
      const systemInstruction =
        `${FINANCIAL_SYSTEM_RULES}\n\n` +
        `Live Financial Snapshot:\n${JSON.stringify(context ?? {}, null, 2)}`;

      const history = buildChatHistory(messages);
      const chat = ai.chats.create({
        model: GEMINI_MODEL,
        history,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await withTimeout(
        chat.sendMessage({ message: latestText }),
        AI_TIMEOUT_MS
      );

      const reply = response.text?.trim();
      if (!reply) {
        res.status(500).json({
          success: false,
          reply: null,
          error: {
            code: "EMPTY_AI_RESPONSE",
            message: "The AI service returned an empty response. Please try again.",
          },
        });
        return;
      }

      res.json({
        success: true,
        reply,
        error: null,
      });
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      logServerDiagnostic("/api/ai/chat", err, mapped);
      res.status(mapped.status).json({
        success: false,
        reply: null,
        error: {
          code: mapped.code,
          message: mapped.message,
        },
      });
    }
  });

  app.post("/api/ai/chat/stream", async (req: Request, res: Response) => {
    try {
      const { messages, context } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).type("application/json").json({
          success: false,
          reply: null,
          error: {
            code: "INVALID_INPUT",
            message: "Please provide a message to send to SmartFin AI.",
          },
        });
        return;
      }

      const latest = messages[messages.length - 1];
      const latestText =
        latest && typeof latest.text === "string" ? latest.text.trim() : "";
      if (!latestText) {
        res.status(400).type("application/json").json({
          success: false,
          reply: null,
          error: {
            code: "INVALID_INPUT",
            message: "Message text cannot be empty.",
          },
        });
        return;
      }

      const ai = getAiClient();
      const systemInstruction =
        `${FINANCIAL_SYSTEM_RULES}\n\n` +
        `Live Financial Snapshot:\n${JSON.stringify(context ?? {}, null, 2)}`;

      const history = buildChatHistory(messages);
      const chat = ai.chats.create({
        model: GEMINI_MODEL,
        history,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const streamResponse = await withTimeout(
        chat.sendMessageStream({ message: latestText }),
        AI_TIMEOUT_MS
      );

      res.status(200);
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();

      let clientDisconnected = false;
      req.on("close", () => {
        clientDisconnected = true;
      });

      let fullReply = "";
      for await (const chunk of streamResponse) {
        if (clientDisconnected) break;
        const c = chunk as GenerateContentResponse;
        const piece = c.text ?? "";
        if (piece) {
          fullReply += piece;
          res.write(`data: ${JSON.stringify({ type: "chunk", text: piece })}\n\n`);
        }
      }

      if (!clientDisconnected) {
        if (!fullReply.trim()) {
          res.write(
            `data: ${JSON.stringify({
              type: "error",
              error: {
                code: "EMPTY_AI_RESPONSE",
                message: "The AI service returned an empty response. Please try again.",
              },
            })}\n\n`
          );
        } else {
          res.write(`data: ${JSON.stringify({ type: "done", reply: fullReply.trim() })}\n\n`);
        }
        res.end();
      }
    } catch (err: unknown) {
      const mapped = classifyGeminiError(err);
      logServerDiagnostic("/api/ai/chat/stream", err, mapped);

      if (!res.headersSent) {
        res.status(mapped.status).type("application/json").json({
          success: false,
          reply: null,
          error: {
            code: mapped.code,
            message: mapped.message,
          },
        });
      } else {
        res.write(
          `data: ${JSON.stringify({
            type: "error",
            error: {
              code: mapped.code,
              message: mapped.message,
            },
          })}\n\n`
        );
        res.end();
      }
    }
  });

  // Catch any unmatched /api/* route with JSON 404 so Vite/SPA fallback never returns HTML
  app.all("/api/*", (req: Request, res: Response) => {
    res.status(404).type("application/json").json({
      success: false,
      reply: null,
      error: {
        code: "API_NOT_FOUND",
        message: `API endpoint ${req.method} ${req.originalUrl} was not found.`,
      },
    });
  });

  // Express JSON error handler for malformed JSON bodies or middleware errors on /api/*
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith("/api")) {
      const isSyntax = err instanceof SyntaxError;
      res.status(isSyntax ? 400 : 500).type("application/json").json({
        success: false,
        reply: null,
        error: {
          code: isSyntax ? "INVALID_REQUEST_JSON" : "INTERNAL_SERVER_ERROR",
          message: isSyntax
            ? "Invalid JSON payload sent to API."
            : "An unexpected server error occurred.",
        },
      });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SmartFin AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
