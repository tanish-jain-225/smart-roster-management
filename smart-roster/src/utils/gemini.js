import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-2.5-flash";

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

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: [
      "You are an operations scheduling assistant. Explain the roster conflict concisely and suggest practical resolution options.",
      JSON.stringify(conflictContext, null, 2),
    ].join("\n\n"),
  });

  return response.text;
}
