export const config = {
  region: process.env.AWS_REGION || 'us-east-1',
  bucket: process.env.S3_BUCKET || 'resume-matcher-dev',
  bedrockModelId: process.env.BEDROCK_MODEL_ID || 'us.anthropic.claude-sonnet-4-20250514-v1:0',
  dynamoTable: process.env.DYNAMODB_TABLE || 'resume-matcher-sessions',
  port: Number(process.env.PORT) || 4000,
};
