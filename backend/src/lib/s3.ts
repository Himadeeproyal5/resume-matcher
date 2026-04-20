import { S3Client, PutObjectCommand, GetObjectCommand, HeadBucketCommand, CreateBucketCommand, PutBucketCorsCommand } from '@aws-sdk/client-s3';
import { config } from './config.js';

export const s3 = new S3Client({ region: config.region });

/** Upload a file buffer to S3 under the given key. Returns s3:// URI. */
export async function uploadToS3(key: string, body: Buffer, contentType: string): Promise<string> {
  await s3.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
  return `s3://${config.bucket}/${key}`;
}

/** Ensure the bucket exists; create it (private) if it doesn't. Idempotent. */
export async function ensureBucket(): Promise<void> {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: config.bucket }));
    return;
  } catch (err: any) {
    if (err.$metadata?.httpStatusCode !== 404 && err.name !== 'NotFound') {
      // Might be 403 (exists but not ours) or network error; rethrow so caller sees it.
      if (err.$metadata?.httpStatusCode !== 403) throw err;
      return; // bucket exists (owned by us or elsewhere); skip create
    }
  }
  await s3.send(new CreateBucketCommand({ Bucket: config.bucket }));
  await s3.send(new PutBucketCorsCommand({
    Bucket: config.bucket,
    CORSConfiguration: {
      CORSRules: [{
        AllowedHeaders: ['*'],
        AllowedMethods: ['GET', 'PUT', 'POST'],
        AllowedOrigins: ['*'],
        MaxAgeSeconds: 3000,
      }],
    },
  }));
}

/** Download an S3 object as a Buffer. */
export async function downloadFromS3(key: string): Promise<Buffer> {
  const res = await s3.send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
  const chunks: Buffer[] = [];
  // Body is a Readable stream in Node.js.
  const stream = res.Body as NodeJS.ReadableStream;
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export { GetObjectCommand };
