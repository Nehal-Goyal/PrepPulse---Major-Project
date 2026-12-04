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

export function getStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET || "preppilot-files";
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
 * Deletes a list of file paths from the private Supabase Storage bucket.
 * Silently no-ops if the list is empty; throws if Supabase deletion fails.
 */
export async function deleteUserStorageFiles(fileUrlsOrPaths: string[]): Promise<void> {
  if (fileUrlsOrPaths.length === 0) return;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    // Storage env vars not configured yet (e.g., Phase 0 local test without storage)
    return;
  }

  const bucket = getStorageBucket();
  const paths = fileUrlsOrPaths
    .map((item) => extractStoragePath(item, bucket))
    .filter((p) => p.length > 0);

  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(bucket).remove(paths);
  if (error) {
    throw new Error(`Failed to remove user files from Supabase Storage: ${error.message}`);
  }
}
