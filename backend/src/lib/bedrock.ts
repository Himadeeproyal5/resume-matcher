import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { config } from './config.js';

const bedrock = new BedrockRuntimeClient({ region: config.region });

export interface BedrockCallOptions {
  system?: string;
  maxTokens?: number;
  temperature?: number;
}

/** Call a Bedrock model — auto-detects Claude vs Amazon Nova request format. */
export async function invokeClaude(prompt: string, opts: BedrockCallOptions = {}): Promise<string> {
  const modelId = config.bedrockModelId;
  const isNova = /(^|\.)amazon\.nova/.test(modelId);

  const body = isNova
    ? {
        messages: [{ role: 'user', content: [{ text: prompt }] }],
        ...(opts.system ? { system: [{ text: opts.system }] } : {}),
        inferenceConfig: {
          maxTokens: opts.maxTokens ?? 2048,
          temperature: opts.temperature ?? 0.5,
        },
      }
    : {
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: opts.maxTokens ?? 2048,
        temperature: opts.temperature ?? 0.5,
        ...(opts.system ? { system: opts.system } : {}),
        messages: [{ role: 'user', content: prompt }],
      };

  const res = await bedrock.send(new InvokeModelCommand({
    modelId,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify(body),
  }));

  const payload = JSON.parse(new TextDecoder().decode(res.body));

  if (isNova) {
    // Nova response: { output: { message: { content: [{ text: "..." }] } }, usage: {...} }
    return payload.output?.message?.content?.[0]?.text || '';
  }
  // Claude response: { content: [{ type: 'text', text: '...' }], usage: {...} }
  return payload.content?.[0]?.text || '';
}

/** Extract a JSON block from the model's text response (robust to markdown fences). */
export function parseJsonFromLLM<T = unknown>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = (fenced ? fenced[1] : text).trim();
  const first = Math.min(
    ...[raw.indexOf('{'), raw.indexOf('[')].filter((i) => i !== -1),
  );
  const jsonish = first === Infinity ? raw : raw.slice(first);
  return JSON.parse(jsonish);
}
