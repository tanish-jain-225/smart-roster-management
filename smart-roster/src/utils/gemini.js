import { GoogleGenAI } from "@google/genai";

const MODEL_CANDIDATES = [
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
];

/**
 * Returns a configured server-side Gemini client, or null if GEMINI_API_KEY is unset.
 */
export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * Generates a concise explanation/recommendation for a scheduling conflict.
 */
export async function explainConflictWithGemini(conflictContext) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const prompt = [
    "You are an operations scheduling assistant. Explain the roster conflict concisely in 2-3 sentences and suggest practical resolution steps.",
    JSON.stringify(conflictContext, null, 2),
  ].join("\n\n");

  let lastError;
  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });
      if (response?.text) {
        return response.text;
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("No Gemini model was able to respond.");
}
