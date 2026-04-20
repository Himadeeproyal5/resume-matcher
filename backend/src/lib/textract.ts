import { TextractClient, DetectDocumentTextCommand } from '@aws-sdk/client-textract';
import { config } from './config.js';

const textract = new TextractClient({ region: config.region });

/**
 * Extract text from a document stored in S3 using Textract DetectDocumentText.
 * Works for single-page PDFs and images. For multi-page PDFs use StartDocumentTextDetection
 * (async) — kept simple here for demo purposes.
 */
export async function extractText(s3Key: string): Promise<string> {
  const res = await textract.send(new DetectDocumentTextCommand({
    Document: { S3Object: { Bucket: config.bucket, Name: s3Key } },
  }));

  const lines = (res.Blocks || [])
    .filter((b) => b.BlockType === 'LINE' && b.Text)
    .map((b) => b.Text as string);

  return lines.join('\n');
}

/** Fallback: Textract on a raw bytes buffer (useful when S3 upload failed). */
export async function extractTextFromBytes(bytes: Buffer): Promise<string> {
  const res = await textract.send(new DetectDocumentTextCommand({
    Document: { Bytes: bytes },
  }));
  return (res.Blocks || [])
    .filter((b) => b.BlockType === 'LINE' && b.Text)
    .map((b) => b.Text as string)
    .join('\n');
}
