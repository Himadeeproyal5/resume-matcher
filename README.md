# Resume Matcher

An AWS-native resume-to-job matching demo. Upload a resume → S3 → Textract extracts the text → Bedrock Claude scores it against a pool of jobs → pick a company → Bedrock drafts a personalised outreach message for a referral contact.

```
┌──────────┐   PDF    ┌────────┐   key    ┌──────────┐   text   ┌──────────┐
│ Frontend │ ───────► │   S3   │ ───────► │ Textract │ ───────► │ Bedrock  │
│ (React)  │          └────────┘          └──────────┘          │  Claude  │
└────▲─────┘                                                    └────┬─────┘
     │                                                               │
     │                     match scores + outreach message           │
     └───────────────────────────────────────────────────────────────┘
```

## Stack

| Layer        | Service |
|--------------|---------|
| Resume store | **S3** |
| Text extract | **Textract** |
| AI reasoning | **Bedrock** (Claude Sonnet) |
| API          | **API Gateway + Lambda** (via AWS SAM) |
| Session data | **DynamoDB** |
| Frontend     | React + Vite + Tailwind |

## Folder layout

```
resume-matcher/
├── backend/         # Lambda handlers + local Express dev server
│   ├── src/
│   │   ├── handlers/     # 5 Lambda functions
│   │   ├── lib/          # AWS SDK wrappers (s3, textract, bedrock, dynamodb)
│   │   └── local/        # Express dev server wrapping the handlers
│   └── package.json
├── frontend/        # React + Vite + Tailwind (pastel UI)
│   └── src/
│       ├── components/   # ResumeUpload, JobMatchCard, ReferralCard
│       └── lib/api.ts
├── infrastructure/
│   └── template.yaml # AWS SAM template for real deployment
└── .env.example
```

## Prerequisites

1. **AWS account** with IAM user that has:
   - `AmazonS3FullAccess` (or bucket-scoped policy)
   - `AmazonTextractFullAccess`
   - `AmazonBedrockFullAccess`
   - `AmazonDynamoDBFullAccess`
2. **Bedrock model access** — first invocation of `us.anthropic.claude-sonnet-4-20250514-v1:0` will prompt for a one-time use-case form.
3. **Node.js 20+**.

## Running locally

```bash
# 1. Copy env template and fill in AWS creds
cp .env.example .env
# edit .env — set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, S3_BUCKET (globally unique name)

# 2. Install deps
cd backend && npm install
cd ../frontend && npm install

# 3. Run backend (port 4000) — auto-creates S3 bucket + DynamoDB table on first boot
cd ../backend && npm run dev

# 4. In another terminal — run frontend (port 5173, proxies /api → localhost:4000)
cd ../frontend && npm run dev
```

Open http://localhost:5173, drop a resume, watch the pipeline run.

## Deploying to AWS (SAM)

```bash
cd backend && npm run build
cd ../infrastructure
sam deploy --guided --template template.yaml
# prompts for BucketName, stack name, region — pick us-east-1 (Bedrock)
```

The deploy creates the S3 bucket, DynamoDB table, API Gateway, and all five Lambdas. The `ApiUrl` output is what the frontend should point at.

## API

| Method | Path | Purpose |
|--------|------|---------|
| POST   | `/upload` (multipart) | Store resume bytes in S3 |
| POST   | `/parse` | Run Textract on the S3 object |
| POST   | `/match` | Score the resume against the job pool via Bedrock |
| GET    | `/referrals/{company}` | List referral contacts for a company |
| POST   | `/message` | Draft an outreach message via Bedrock |

## Notes

- The job pool and referral directory are hardcoded in `backend/src/lib/jobs.ts` and `backend/src/lib/referrals.ts` for the demo. Swap these for a scraper or CRM in production.
- Multi-page PDFs: the current `parseResume` uses Textract's synchronous `DetectDocumentText`, which works for single-page PDFs and images. For multi-page PDFs switch to `StartDocumentTextDetection` (async).
- **Cost reminder:** Textract and Bedrock are both pay-per-call. For a demo video, a handful of uploads runs well under $1. After recording, deactivate the IAM access keys (`IAM → user → Security credentials → Deactivate`).
