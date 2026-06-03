/**
 * Calls Gemini 1.5 Flash model to extract medication names and dosages from the given text.
 * Returns an array of objects with `name` and `dosage` fields.
 */
export async function extractDosagesFromText(
  ocrText: string,
): Promise<Array<{ name: string; dosage: string }>> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string;
  if (!apiKey) {
    throw new Error("Gemini API key not configured (VITE_GEMINI_API_KEY).");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const prompt = `Extract a list of medicines and their dosages from the following text. Return JSON in the format [{"name": "MedicineName", "dosage": "DosageInfo"}]. Only include medicines that have a dosage mentioned. Text:\n\n${ocrText}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  // The response schema: candidates[0].content.parts[0].text
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    // Ignore JSON parse errors and return empty array
  }
  // Fallback: return empty array if parsing fails
  return [];
}
