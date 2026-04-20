import { downloadFromS3 } from '../lib/s3.js';
import { extractPdfText, extractPlainText } from '../lib/pdfText.js';
import { saveSession } from '../lib/dynamodb.js';

export interface ParseInput {
  sessionId: string;
  s3Key: string;
}

export interface ParseResult {
  sessionId: string;
  text: string;
  charCount: number;
}

/**
 * Lambda: parseResume
 * Downloads the resume from S3 and extracts text locally (PDF via pdf-parse,
 * otherwise as UTF-8 plain text). Textract is skipped because AISPL accounts
 * don't have access to it.
 */
export async function parseResume(input: ParseInput): Promise<ParseResult> {
  const bytes = await downloadFromS3(input.s3Key);
  const ext = input.s3Key.toLowerCase().split('.').pop() || '';

  let text = '';
  if (ext === 'pdf') {
    text = await extractPdfText(bytes);
  } else if (ext === 'txt' || ext === 'md') {
    text = extractPlainText(bytes);
  } else {
    // Try PDF first; if that fails, fall back to plain text.
    try {
      text = await extractPdfText(bytes);
    } catch {
      text = extractPlainText(bytes);
    }
  }

  if (text.length < 20) {
    throw new Error('Could not extract enough text from the resume. Try a PDF or TXT file.');
  }

  await saveSession(input.sessionId, { resumeText: text, status: 'parsed' }).catch(() => {});
  return { sessionId: input.sessionId, text, charCount: text.length };
}
