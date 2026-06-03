import { createClient } from "@supabase/supabase-js";

// Initialize Supabase client using environment variables.
// Ensure the following variables are set in your .env file:
// VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Upload a prescription file to Supabase storage.
 * Returns the public URL of the uploaded file.
 */
export async function uploadPrescriptionFile(file: File): Promise<string> {
  const fileName = `${Date.now()}_${file.name}`;
  const { data, error } = await supabase.storage.from("prescriptions").upload(fileName, file, {
    upsert: false,
    cacheControl: "3600",
    // Add any desired metadata here.
  });
  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }
  // Get public URL
  const { data: publicData } = supabase.storage.from("prescriptions").getPublicUrl(data.path);
  return publicData.publicUrl;
}
