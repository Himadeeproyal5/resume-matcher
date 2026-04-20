// Import the inner module to avoid pdf-parse v1's debug block that tries to
// open a test PDF at import time (ENOENT ./test/data/05-versions-space.pdf).
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — no types for the internal path
import pdfParseLib from 'pdf-parse/lib/pdf-parse.js';

const pdfParse = pdfParseLib as unknown as (buffer: Buffer) => Promise<{ text: string }>;

/** Extract text locally from a PDF buffer (Textract replacement). */
export async function extractPdfText(bytes: Buffer): Promise<string> {
  const result = await pdfParse(bytes);
  return (result.text || '').trim();
}

/** Extract text from a plain-text / markdown buffer. */
export function extractPlainText(bytes: Buffer): string {
  return bytes.toString('utf-8').trim();
}
