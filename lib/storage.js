// Provider-agnostic file storage. 

import { getDefaultClient, STORAGE_BUCKET } from "@/lib/providers/supabase/client";

// Resolve a stored file name to a public URL, or null if there's no file.
export function getPublicUrl(fileName) {
  if (!fileName) {
    return null;
  }

  const { data } = getDefaultClient().storage.from(STORAGE_BUCKET).getPublicUrl(fileName);
  return data?.publicUrl || null;
}

// Upload a file to `path`. Never overwrites an existing object. Returns { error }.
export async function uploadFile(path, file) {
  const { error } = await getDefaultClient()
    .storage.from(STORAGE_BUCKET)
    .upload(path, file, { upsert: false });
  return { error };
}

// Remove one or more files by path. Returns { error }.
export async function removeFiles(paths) {
  const { error } = await getDefaultClient().storage.from(STORAGE_BUCKET).remove(paths);
  return { error };
}
