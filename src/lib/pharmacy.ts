export async function broadcastRequest({
  medicines,
  sourceUrl,
}: {
  medicines: Array<{ name: string; dosage: string }>;
  sourceUrl: string;
}): Promise<void> {
  // TODO: integrate real pharmacy API (e.g., Uber‑Mode partner endpoint).
  // For now we just log the payload – this will appear in the dev console.
  console.log("🔔 Broadcasting prescription to pharmacies", { sourceUrl, medicines });
  // Simulate network latency
  await new Promise((r) => setTimeout(r, 500));
}
