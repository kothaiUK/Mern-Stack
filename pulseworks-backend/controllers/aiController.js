const AI_RATE_WINDOW_MS = 60 * 1000;
const AI_RATE_LIMIT = 10;
const requestsByUser = new Map();

class AiServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const consumeAiRateLimit = (userId) => {
  const now = Date.now();
  const recentRequests = (requestsByUser.get(userId) || []).filter(
    (timestamp) => now - timestamp < AI_RATE_WINDOW_MS
  );
  if (recentRequests.length >= AI_RATE_LIMIT) {
    requestsByUser.set(userId, recentRequests);
    return false;
  }

  recentRequests.push(now);
  requestsByUser.set(userId, recentRequests);

  if (requestsByUser.size > 10000) {
    for (const [id, timestamps] of requestsByUser) {
      if (!timestamps.some((timestamp) => now - timestamp < AI_RATE_WINDOW_MS)) {
        requestsByUser.delete(id);
      }
    }
  }

  return true;
};

const generateAiReply = async (inputMessage, historyInput) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const message =
    typeof inputMessage === "string" ? inputMessage.trim() : "";
  const history = Array.isArray(historyInput) ? historyInput : [];

  if (!apiKey) {
    throw new AiServiceError(503, "Gemini API key is not configured on the server.");
  }

  if (!message || message.length > 4000) {
    throw new AiServiceError(
      400,
      "Enter a message between 1 and 4000 characters."
    );
  }

  const contents = history
    .filter(
      (item) =>
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string"
    )
    .slice(-20)
    .map((item) => ({
      role: item.role,
      parts: [{ text: item.text.slice(0, 4000) }],
    }));

  contents.push({
    role: "user",
    parts: [{ text: message }],
  });

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:` +
    `generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text:
                "You are PulseWorks AI, a concise workplace assistant. Help users " +
                "with tasks, employees, uploads, planning, and productivity. Never " +
                "claim access to workspace data unless it is included in the conversation.",
            },
          ],
        },
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      console.error("[AI] Gemini request failed:", result);
      if (response.status === 503) {
        throw new AiServiceError(
          503,
          "Gemini is temporarily busy. Please try again shortly."
        );
      }

      if (response.status === 429) {
        throw new AiServiceError(
          429,
          "Gemini's request limit was reached. Please try again later."
        );
      }

      if (response.status === 404) {
        throw new AiServiceError(
          502,
          "The configured Gemini model is unavailable. Check GEMINI_MODEL."
        );
      }

      throw new AiServiceError(
        502,
        "The AI service could not complete the request."
      );
    }

    const reply =
      result.candidates?.[0]?.content?.parts
        ?.map((part) => part.text)
        .filter(Boolean)
        .join("\n")
        .trim();

    if (!reply) {
      throw new AiServiceError(
        502,
        "The AI service returned an empty response."
      );
    }

    return reply;
  } catch (error) {
    if (error instanceof AiServiceError) {
      throw error;
    }
    console.error("[AI] Gemini integration error:", error);
    throw new AiServiceError(502, "Unable to reach the AI service.");
  }
};

const chatWithGemini = async (req, res) => {
  if (!consumeAiRateLimit(req.user.id)) {
    return res.status(429).json({
      message: "Too many AI requests. Please try again in a minute.",
    });
  }

  try {
    const reply = await generateAiReply(req.body?.message, req.body?.history);
    return res.status(200).json({ reply });
  } catch (error) {
    return res
      .status(error instanceof AiServiceError ? error.status : 502)
      .json({
        message:
          error instanceof AiServiceError
            ? error.message
            : "Unable to reach the AI service.",
      });
  }
};

module.exports = {
  AiServiceError,
  chatWithGemini,
  consumeAiRateLimit,
  generateAiReply,
};
