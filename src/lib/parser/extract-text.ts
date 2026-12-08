import { extractText } from "unpdf";
import mammoth from "mammoth";

export const PDF_MIME_TYPE = "application/pdf";
export const DOCX_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function normalizeResumeText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function detectScannedText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 40) return true;
  const alphaWords = trimmed.match(/[A-Za-z]{2,}/g) ?? [];
  return alphaWords.length < 8;
}

export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<{ text: string; isScanned: boolean }> {
  let rawText = "";

  if (mimeType === PDF_MIME_TYPE) {
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    rawText = Array.isArray(result.text) ? result.text.join("\n") : result.text;
  } else if (mimeType === DOCX_MIME_TYPE) {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value ?? "";
  } else {
    throw new Error("Unsupported file type. Upload a PDF or DOCX resume.");
  }

  const normalized = normalizeResumeText(rawText);
  const isScanned = detectScannedText(normalized);

  return {
    text: normalized,
    isScanned,
  };
}
