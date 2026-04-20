import { DynamoDBClient, CreateTableCommand, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { config } from './config.js';

const raw = new DynamoDBClient({ region: config.region });
export const ddb = DynamoDBDocumentClient.from(raw);

export async function ensureTable(): Promise<void> {
  try {
    await raw.send(new DescribeTableCommand({ TableName: config.dynamoTable }));
    return;
  } catch (err: any) {
    if (err.name !== 'ResourceNotFoundException') throw err;
  }
  await raw.send(new CreateTableCommand({
    TableName: config.dynamoTable,
    AttributeDefinitions: [{ AttributeName: 'sessionId', AttributeType: 'S' }],
    KeySchema: [{ AttributeName: 'sessionId', KeyType: 'HASH' }],
    BillingMode: 'PAY_PER_REQUEST',
  }));
}

export async function saveSession(sessionId: string, data: Record<string, any>): Promise<void> {
  await ddb.send(new PutCommand({
    TableName: config.dynamoTable,
    Item: { sessionId, updatedAt: new Date().toISOString(), ...data },
  }));
}

export async function getSession<T = any>(sessionId: string): Promise<T | null> {
  const res = await ddb.send(new GetCommand({
    TableName: config.dynamoTable,
    Key: { sessionId },
  }));
  return (res.Item as T) ?? null;
}
