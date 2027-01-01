/**
 * File export, clipboard copy, and guarded file-import helpers.
 */

const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB safety cap

/**
 * Triggers a browser download for text content.
 * @param {string} filename
 * @param {string} content
 * @param {string} [mimeType='application/json;charset=utf-8']
 */
export function downloadTextFile(filename, content, mimeType = 'application/json;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Safely reads a user-selected text file with size enforcement.
 * @param {File} file
 * @returns {Promise<{ ok: boolean, content: string | null, errors: string[] }>}
 */
export async function readTextFile(file) {
  if (!file) {
    return { ok: false, content: null, errors: ['No file selected.'] };
  }
  if (file.size > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      content: null,
      errors: [`File exceeds maximum allowed size (${Math.round(MAX_IMPORT_BYTES / (1024 * 1024))} MB).`],
    };
  }
  try {
    const content = await file.text();
    return { ok: true, content, errors: [] };
  } catch (err) {
    return {
      ok: false,
      content: null,
      errors: [`Unable to read file: ${err instanceof Error ? err.message : String(err)}`],
    };
  }
}

/**
 * Copies text to clipboard safely.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
