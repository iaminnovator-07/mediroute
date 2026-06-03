// Real OCR via OCR.Space (free tier). Falls back to demo extraction if no key
// is configured, or if the API call fails.

const OCR_KEY = import.meta.env.VITE_OCR_SPACE_API_KEY as string | undefined;
export const hasOcrKey = () => Boolean(OCR_KEY);

export async function ocrFile(file: File): Promise<{ text: string; source: "ocr-space" | "demo" }> {
  if (!OCR_KEY) return { text: "", source: "demo" };
  const body = new FormData();
  body.append("file", file);
  body.append("language", "eng");
  body.append("isOverlayRequired", "false");
  body.append("OCREngine", "2");
  body.append("scale", "true");
  // OCR.Space accepts PDF if isCreateSearchablePdf=false (default).
  try {
    const r = await fetch("https://api.ocr.space/parse/image", {
      method: "POST",
      headers: { apikey: OCR_KEY },
      body,
    });
    if (!r.ok) throw new Error(`OCR ${r.status}`);
    const j = (await r.json()) as {
      ParsedResults?: { ParsedText: string }[];
      IsErroredOnProcessing?: boolean;
      ErrorMessage?: string | string[];
    };
    if (j.IsErroredOnProcessing) throw new Error(String(j.ErrorMessage ?? "OCR error"));
    const text = (j.ParsedResults ?? [])
      .map((x) => x.ParsedText)
      .join("\n")
      .trim();
    return { text, source: "ocr-space" };
  } catch (err) {
    console.warn("[ocr] falling back to demo:", err);
    return { text: "", source: "demo" };
  }
}
