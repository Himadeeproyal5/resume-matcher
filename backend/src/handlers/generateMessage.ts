import { invokeClaude } from '../lib/bedrock.js';

export interface GenerateMessageInput {
  resumeText: string;
  candidateName?: string;
  referralName: string;
  referralRole: string;
  company: string;
  jobTitle: string;
  matchedSkills: string[];
}

export interface GenerateMessageResult {
  message: string;
}

const SYSTEM = `You write short, warm, specific LinkedIn outreach messages for job-seekers asking for a referral.

Constraints:
- 90-130 words.
- Plain text (no markdown).
- Start with "Hi <first name>,".
- Mention ONE concrete detail from the candidate's resume that is relevant to the role.
- Ask for a quick 15-minute chat OR a referral — not both.
- End with a sign-off and the candidate's name if provided, else "— [Your name]".
- No emojis, no hashtags, no buzzwords ("synergy", "leverage", "passionate").`;

/**
 * Lambda: generateMessage
 * Uses Bedrock Claude to draft a personalized outreach message.
 */
export async function generateMessage(input: GenerateMessageInput): Promise<GenerateMessageResult> {
  const prompt = `Candidate name: ${input.candidateName || '[unspecified]'}
Candidate resume (truncated):
"""
${input.resumeText.slice(0, 4000)}
"""

Target contact: ${input.referralName} (${input.referralRole} at ${input.company})
Target role: ${input.jobTitle} at ${input.company}
Overlapping skills: ${input.matchedSkills.join(', ') || '(general fit)'}

Write the outreach message now.`;

  const message = await invokeClaude(prompt, { system: SYSTEM, maxTokens: 600, temperature: 0.7 });
  return { message: message.trim() };
}
