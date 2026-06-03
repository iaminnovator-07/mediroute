import React, { useEffect, useState } from "react";

/**
 * Component that triggers server processing for the uploaded prescription file and
 * displays a loading indicator while waiting for the result.
 *
 * @param fileId - The public URL of the uploaded prescription file (used as identifier).
 */
export function ExtractionProgress({ fileId }: { fileId: string }) {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<{ medicines: { name: string; dosage: string }[] } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const encoded = encodeURIComponent(fileId);
        const response = await fetch(`/api/process-prescription/${encoded}`);
        if (!response.ok) throw new Error(`Server error ${response.status}`);
        const data = await response.json();
        setResult(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [fileId]);

  if (loading) return <p className="text-white">Processing prescription…</p>;
  if (error) return <p className="text-red-500">Error: {error}</p>;
  if (!result) return null;

  return (
    <div className="mt-4">
      <h3 className="text-lg font-semibold text-white mb-2">Extracted Medicines</h3>
      <ul className="list-disc list-inside text-white">
        {result.medicines.map((med, i) => (
          <li key={i}>
            {med.name}: {med.dosage}
          </li>
        ))}
      </ul>
    </div>
  );
}
