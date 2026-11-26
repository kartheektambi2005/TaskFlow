/** Imported files larger than this are rejected before being read. */
export const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB

/** Saves `data` as a pretty-printed JSON file using a temporary object URL. */
export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Revoke after the click has been handled so the download is not cancelled.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export type ReadFileResult = { ok: true; text: string } | { ok: false; error: string };

/** Reads a user-selected file as text, with basic type and size checks. */
export async function readJsonFile(file: File): Promise<ReadFileResult> {
  const looksLikeJson =
    file.type === 'application/json' || file.name.toLowerCase().endsWith('.json');
  if (!looksLikeJson)
    return { ok: false, error: 'Please choose a .json file exported from TaskFlow.' };
  if (file.size > MAX_IMPORT_BYTES)
    return { ok: false, error: 'That file is too large (max 1 MB).' };
  try {
    return { ok: true, text: await file.text() };
  } catch {
    return { ok: false, error: 'The file could not be read.' };
  }
}
