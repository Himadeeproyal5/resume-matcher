/**
 * Local dev server — wraps the Lambda handlers in an Express app so the React
 * frontend can hit http://localhost:4000 during development.
 *
 * Each route is a thin shim around the handler that would run inside API Gateway.
 */
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { config } from '../lib/config.js';
import { ensureBucket } from '../lib/s3.js';
import { ensureTable } from '../lib/dynamodb.js';
import { uploadResume } from '../handlers/uploadResume.js';
import { parseResume } from '../handlers/parseResume.js';
import { matchJobs } from '../handlers/matchJobs.js';
import { getReferrals } from '../handlers/getReferrals.js';
import { generateMessage } from '../handlers/generateMessage.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.get('/health', (_req, res) => {
  res.json({ ok: true, region: config.region, bucket: config.bucket, model: config.bedrockModelId });
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file' });
    const result = await uploadResume({
      filename: req.file.originalname,
      contentType: req.file.mimetype,
      bytes: req.file.buffer,
    });
    res.json(result);
  } catch (err: any) {
    console.error('[upload]', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/parse', async (req, res) => {
  try {
    const { sessionId, s3Key } = req.body;
    if (!sessionId || !s3Key) return res.status(400).json({ error: 'sessionId and s3Key required' });
    const result = await parseResume({ sessionId, s3Key });
    res.json(result);
  } catch (err: any) {
    console.error('[parse]', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/match', async (req, res) => {
  try {
    const { sessionId, resumeText } = req.body;
    if (!sessionId || !resumeText) return res.status(400).json({ error: 'sessionId and resumeText required' });
    const result = await matchJobs({ sessionId, resumeText });
    res.json(result);
  } catch (err: any) {
    console.error('[match]', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/referrals/:company', async (req, res) => {
  try {
    const result = await getReferrals({ company: decodeURIComponent(req.params.company) });
    res.json(result);
  } catch (err: any) {
    console.error('[referrals]', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/message', async (req, res) => {
  try {
    const result = await generateMessage(req.body);
    res.json(result);
  } catch (err: any) {
    console.error('[message]', err);
    res.status(500).json({ error: err.message });
  }
});

async function bootstrap() {
  console.log(`[boot] region=${config.region} bucket=${config.bucket}`);
  try {
    await ensureBucket();
    console.log(`[boot] S3 bucket ready: ${config.bucket}`);
  } catch (err: any) {
    console.warn(`[boot] S3 bucket check failed: ${err.message}`);
  }
  try {
    await ensureTable();
    console.log(`[boot] DynamoDB table ready: ${config.dynamoTable}`);
  } catch (err: any) {
    console.warn(`[boot] DynamoDB check failed (non-fatal): ${err.message}`);
  }
  app.listen(config.port, () => {
    console.log(`[boot] Resume Matcher API on http://localhost:${config.port}`);
  });
}

bootstrap();
