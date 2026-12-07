import { createClient } from "@supabase/supabase-js";

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getEvidenceBucket(): string {
  return process.env.SUPABASE_EVIDENCE_BUCKET || "resume_evidences";
}

export function getResumeBucket(): string {
  return process.env.SUPABASE_RESUME_BUCKET || "preppilot-files";
}

/**
 * Normalizes a stored fileUrl or storage path into a bucket-relative object key.
 */
export function extractStoragePath(fileUrlOrPath: string, bucket: string): string {
  if (!fileUrlOrPath.startsWith("http://") && !fileUrlOrPath.startsWith("https://")) {
    return fileUrlOrPath.replace(/^\/+/, "");
  }

  try {
    const parsed = new URL(fileUrlOrPath);
    const marker = `/${bucket}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx !== -1) {
      return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
    }
    return parsed.pathname.replace(/^\/+/, "");
  } catch {
    return fileUrlOrPath;
  }
}

/**
 * Deletes a list of file paths from a private Supabase Storage bucket.
 * Silently no-ops if the list is empty; throws if Supabase deletion fails.
 */
export async function deleteUserStorageFiles(
  fileUrlsOrPaths: string[],
  bucket: string = getEvidenceBucket()
): Promise<void> {
  if (fileUrlsOrPaths.length === 0) return;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return;
  }

  const paths = fileUrlsOrPaths
    .map((item) => extractStoragePath(item, bucket))
    .filter((p) => p.length > 0);

  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(bucket).remove(paths);
  if (error) {
    throw new Error(`Failed to remove user files from Supabase Storage: ${error.message}`);
  }
}

/**
 * Uploads a buffer to a private Supabase Storage bucket at the given key.
 */
export async function uploadUserStorageFile(
  storagePath: string,
  bytes: Buffer,
  contentType: string,
  bucket: string = getEvidenceBucket()
): Promise<string> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error(
      "Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const normalizedPath = storagePath.replace(/^\/+/, "");

  const { error } = await supabase.storage.from(bucket).upload(normalizedPath, bytes, {
    contentType,
    upsert: false,
  });

  if (error) {
    throw new Error(`Failed to upload file to Supabase Storage: ${error.message}`);
  }

  return normalizedPath;
}

/**
 * Creates a short-lived signed URL for a private file in a Supabase Storage bucket.
 */
export async function createSignedStorageUrl(
  fileUrlOrPath: string,
  expiresInSeconds = 60,
  bucket: string = getEvidenceBucket()
): Promise<string> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error(
      "Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const path = extractStoragePath(fileUrlOrPath, bucket);

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(
      `Failed to create signed URL: ${error?.message ?? "Unknown storage error"}`
    );
  }

  return data.signedUrl;
}
