import { nanoid } from 'nanoid';
import { ensureBucket, uploadToS3 } from '../lib/s3.js';
import { saveSession } from '../lib/dynamodb.js';

export interface UploadInput {
  filename: string;
  contentType: string;
  bytes: Buffer;
}

export interface UploadResult {
  sessionId: string;
  s3Key: string;
  filename: string;
  size: number;
}

/**
 * Lambda: uploadResume
 * Stores the raw resume bytes in S3 under sessions/<sessionId>/<filename>.
 */
export async function uploadResume(input: UploadInput): Promise<UploadResult> {
  await ensureBucket();
  const sessionId = nanoid(10);
  const s3Key = `sessions/${sessionId}/${input.filename}`;
  await uploadToS3(s3Key, input.bytes, input.contentType);
  await saveSession(sessionId, {
    filename: input.filename,
    s3Key,
    size: input.bytes.length,
    status: 'uploaded',
  }).catch(() => { /* DynamoDB optional — don't fail upload if table missing */ });

  return { sessionId, s3Key, filename: input.filename, size: input.bytes.length };
}
