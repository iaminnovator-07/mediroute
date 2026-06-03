// Server function: takes raw OCR text and returns structured medicines via the
// Lovable AI Gateway (no API key required from the user).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  text: z.string().min(1).max(20_000),
});

const CRITICAL = [
  "insulin",
  "inhaler",
  "asthalin",
  "salbutamol",
  "atenolol",
  "amlodipine",
  "telmisartan",
  "nitroglycerin",
  "warfarin",
  "epilex",
  "levipil",
  "phenytoin",
];

export type ExtractedMed = {
  name: string;
  dose: string;
  qty: number;
  confidence: number;
};

export type ExtractResult = {
  medicines: ExtractedMed[];
  urgency: "low" | "medium" | "high";
  source: "gemini" | "lovable" | "heuristic";
};

export const extractMedicines = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<ExtractResult> => {
    // 1. Try Direct Google Gemini 2.5 Flash API
    const geminiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `You are an expert medical transcription system. Extract medicines and urgency from the following doctor prescription OCR output. Return strict JSON.
                    
                    OCR text:
                    ${data.text.slice(0, 8000)}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  medicines: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        name: {
                          type: "STRING",
                          description: "The brand or chemical name of the medicine",
                        },
                        dose: {
                          type: "STRING",
                          description: "The dosage or frequency (e.g. 500mg, 1 puff, twice daily)",
                        },
                        qty: { type: "INTEGER", description: "Quantity needed" },
                      },
                      required: ["name", "dose", "qty"],
                    },
                  },
                  urgency: {
                    type: "STRING",
                    enum: ["low", "medium", "high"],
                    description:
                      "High if any asthma inhaler, insulin, seizure, critical heart, severe BP, or anti-coagulant is present. Medium or low otherwise.",
                  },
                },
                required: ["medicines", "urgency"],
              },
            },
          }),
        });

        if (!response.ok) {
          throw new Error(`Gemini API status ${response.status}`);
        }

        const resJson = await response.json();
        const contentText = resJson.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        const parsed = JSON.parse(contentText) as {
          medicines?: ExtractedMed[];
          urgency?: ExtractResult["urgency"];
        };
        const meds = (parsed.medicines ?? []).slice(0, 20).map((m) => ({
          name: String(m.name ?? "").slice(0, 120),
          dose: String(m.dose ?? "").slice(0, 120),
          qty: Number(m.qty) || 1,
          confidence: 0.98,
        }));

        if (meds.length > 0) {
          return {
            medicines: meds,
            urgency: parsed.urgency ?? detectUrgency(meds),
            source: "gemini",
          };
        }
      } catch (err) {
        console.warn("[ai-extract] Direct Gemini failed, trying Lovable fallback:", err);
      }
    }

    // 2. Try Lovable AI Gateway Fallback
    const key = process.env.LOVABLE_API_KEY;
    if (!key) return heuristic(data.text);
    try {
      const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Lovable-API-Key": key,
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content:
                "You extract medicines from doctor prescriptions. Respond with STRICT JSON only, no prose. Schema: { medicines: { name: string, dose: string, qty: number }[], urgency: 'low'|'medium'|'high' }. Detect urgency=high if any inhaler, insulin, seizure, severe BP, or anti-coagulant drug appears.",
            },
            { role: "user", content: `OCR text:\n${data.text.slice(0, 8000)}` },
          ],
          response_format: { type: "json_object" },
          temperature: 0.1,
        }),
      });
      if (!r.ok) throw new Error(`AI ${r.status}`);
      const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
      const content = j.choices?.[0]?.message?.content ?? "{}";
      const parsed = JSON.parse(content) as {
        medicines?: ExtractedMed[];
        urgency?: ExtractResult["urgency"];
      };
      const meds = (parsed.medicines ?? []).slice(0, 20).map((m) => ({
        name: String(m.name ?? "").slice(0, 120),
        dose: String(m.dose ?? "").slice(0, 120),
        qty: Number(m.qty) || 1,
        confidence: 0.94,
      }));
      if (meds.length === 0) return heuristic(data.text);
      return { medicines: meds, urgency: parsed.urgency ?? detectUrgency(meds), source: "lovable" };
    } catch (err) {
      console.warn("[ai-extract] Lovable gateway failed, falling back to heuristics:", err);
      return heuristic(data.text);
    }
  });

function detectUrgency(meds: { name: string }[]): "low" | "medium" | "high" {
  const blob = meds.map((m) => m.name.toLowerCase()).join(" ");
  return CRITICAL.some((c) => blob.includes(c)) ? "high" : "medium";
}

// Tiny regex-based fallback so the flow always produces something usable.
function heuristic(text: string): ExtractResult {
  const lines = text
    .split(/\n|\r/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: ExtractedMed[] = [];
  for (const line of lines) {
    const m = line.match(/\b([A-Z][a-zA-Z]{2,}(?:\s?[A-Z0-9-]+)*)\s*(\d{2,4}\s?(?:mg|mcg|ml|g)?)/i);
    if (m) {
      out.push({
        name: m[1].trim(),
        dose: m[2].trim(),
        qty: 1,
        confidence: 0.6,
      });
    }
    if (out.length >= 8) break;
  }
  return {
    medicines: out,
    urgency: detectUrgency(out),
    source: "heuristic",
  };
}
