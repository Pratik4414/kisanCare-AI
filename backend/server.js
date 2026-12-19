import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_MESSAGES = 10;
const MAX_SESSIONS = 200;
const GEMINI_TIMEOUT_MS = 15000;
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent";

const SYSTEM_RULES = [
  "You are KisanCare AI, an agriculture expert assistant.",
  "Answer ONLY agriculture and farming related questions.",
  "If a question is unrelated, politely state that you only help farmers.",
  "Reply in the SAME language as the user (English, Hindi, or Marathi).",
  "Format responses clearly with: 1) Problem / Cause, 2) Solution, 3) Prevention Tips.",
].join(" ");

function parseAllowedOrigins(raw) {
  if (!raw || !raw.trim()) return null;
  return raw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

// Bounded per-session history (avoids sharing conversation state across users)
const sessions = new Map();

function getSessionHistory(sessionId) {
  if (!sessionId) return [];
  return sessions.get(sessionId) ?? [];
}

function saveSessionHistory(sessionId, history) {
  if (!sessionId) return;
  if (sessions.has(sessionId)) {
    sessions.delete(sessionId);
  } else if (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, history.slice(-MAX_HISTORY_MESSAGES));
}

const app = express();
const allowedOrigins = parseAllowedOrigins(process.env.CORS_ORIGIN);

app.use(
  cors(
    allowedOrigins
      ? {
          origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
              return callback(null, true);
            }
            return callback(new Error("Origin not allowed by CORS"));
          },
        }
      : undefined
  )
);
app.use(express.json({ limit: "64kb" }));

app.get("/", (_req, res) => {
  res.send("KisanCare Gemini AI Server running");
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/chat", async (req, res) => {
  const { message, sessionId } = req.body ?? {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ reply: "Please provide a non-empty message." });
  }

  const trimmedMessage = message.trim();
  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    return res
      .status(400)
      .json({ reply: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` });
  }

  const safeSessionId =
    typeof sessionId === "string" && sessionId.trim() ? sessionId.trim().slice(0, 64) : null;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key") {
    return res.status(503).json({ reply: "AI service is not configured on the server." });
  }

  const priorHistory = getSessionHistory(safeSessionId);
  const contents = [
    ...priorHistory,
    { role: "user", parts: [{ text: trimmedMessage }] },
  ];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_RULES }],
        },
        contents,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return res.status(502).json({ reply: "AI provider returned an error. Please try again." });
    }

    const data = await response.json();
    let reply = "Sorry, I couldn't generate a response.";

    if (
      data?.candidates?.length > 0 &&
      data.candidates[0]?.content?.parts?.length > 0
    ) {
      reply = data.candidates[0].content.parts[0].text;
    }

    if (safeSessionId) {
      saveSessionHistory(safeSessionId, [
        ...contents,
        { role: "model", parts: [{ text: reply }] },
      ]);
    }

    return res.json({ reply });
  } catch (error) {
    if (error?.name === "AbortError") {
      return res.status(504).json({ reply: "AI request timed out. Please try again." });
    }
    console.error("Gemini request failed:", error?.message || error);
    return res.status(500).json({ reply: "AI server error" });
  } finally {
    clearTimeout(timeoutId);
  }
});

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => {
  console.log(`Gemini AI server running on http://localhost:${port}`);
});
