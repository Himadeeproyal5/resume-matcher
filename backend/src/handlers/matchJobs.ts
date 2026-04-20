import { invokeClaude, parseJsonFromLLM } from '../lib/bedrock.js';
import type { Job } from '../lib/jobs.js';
import { getLiveJobs, inferSkills } from '../lib/liveJobs.js';
import { saveSession } from '../lib/dynamodb.js';

export interface MatchInput {
  sessionId: string;
  resumeText: string;
}

export interface JobMatch extends Job {
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  reason: string;
}

export interface MatchResult {
  sessionId: string;
  matches: JobMatch[];
}

const SYSTEM = `You are an expert technical recruiter scoring how well a candidate's resume fits specific jobs.

Scoring rubric (be generous when skills overlap; low scores mean "genuinely unfit"):
- 85-100: Strong match — most required skills present and seniority aligns.
- 70-84: Good match — core stack overlaps, some gaps are learnable.
- 55-69: Partial match — some relevant skills but real gaps.
- 40-54: Weak match — adjacent skills only.
- below 40: Poor fit — different domain or seniority.

If the candidate has 3+ required_skills, score at least 70.
If the candidate clearly has the core stack, score at least 80.

Output rules:
- match_score: integer 0-100.
- matched_skills: exact strings from required_skills that are demonstrated in the resume.
- missing_skills: exact strings from required_skills NOT in the resume.
- reason: ONE sentence, specific and concrete.
- Return ONLY valid JSON array. No markdown fences, no prose, no comments.`;

function buildPrompt(resumeText: string, jobs: Job[]): string {
  const truncated = resumeText.slice(0, 8000);
  return `RESUME:
"""
${truncated}
"""

JOBS (JSON array):
${JSON.stringify(jobs, null, 2)}

Return a JSON array where each element has this exact shape:
{
  "id": "<job id>",
  "match_score": <0-100 integer>,
  "matched_skills": [<strings>],
  "missing_skills": [<strings>],
  "reason": "<one sentence>"
}

Include every job in the same order as the input.`;
}

/**
 * Lambda: matchJobs
 * Sends the resume text + job pool to Bedrock Claude and returns ranked matches.
 */
/** Pre-rank jobs by how many of their inferred skills appear in the resume. */
function preRank(resumeText: string, jobs: Job[], topK: number): Job[] {
  const resumeSkills = new Set(inferSkills(resumeText));
  const scored = jobs.map((job) => {
    const overlap = job.required_skills.filter((s) => resumeSkills.has(s)).length;
    // Small bonus for intern/junior roles if the resume also looks early-career.
    const earlyCareer = /\b(intern|student|fresher|new grad|entry[\s-]level|junior)\b/i.test(resumeText);
    const isEarlyRole = /\b(intern|junior|new grad|entry[\s-]level|associate)\b/i.test(job.title);
    const bonus = earlyCareer && isEarlyRole ? 1 : 0;
    return { job, pre: overlap + bonus };
  });
  // Drop jobs with zero overlap — they'd get a low score from Bedrock anyway.
  const nonZero = scored.filter((s) => s.pre > 0);
  const pool = nonZero.length >= 8 ? nonZero : scored; // if too few overlap, fall back to all
  return pool.sort((a, b) => b.pre - a.pre).slice(0, topK).map((s) => s.job);
}

export async function matchJobs(input: MatchInput): Promise<MatchResult> {
  const all = await getLiveJobs();
  const jobs = preRank(input.resumeText, all, 20);
  console.log(`[match] pre-ranked ${jobs.length}/${all.length} jobs for Bedrock`);

  const forPrompt = jobs.map((j) => ({ ...j, description: j.description.slice(0, 280) }));
  const prompt = buildPrompt(input.resumeText, forPrompt);
  const raw = await invokeClaude(prompt, { system: SYSTEM, maxTokens: 4000, temperature: 0.3 });

  let scored: Array<{ id: string; match_score: number; matched_skills: string[]; missing_skills: string[]; reason: string }>;
  try {
    scored = parseJsonFromLLM(raw);
  } catch {
    scored = jobs.map((j) => ({ id: j.id, match_score: 0, matched_skills: [], missing_skills: j.required_skills, reason: 'Unable to parse AI response.' }));
  }

  const byId = new Map(scored.map((s) => [s.id, s]));
  const matches: JobMatch[] = jobs
    .map((job) => {
      const s = byId.get(job.id);
      return {
        ...job,
        match_score: s?.match_score ?? 0,
        matched_skills: s?.matched_skills ?? [],
        missing_skills: s?.missing_skills ?? job.required_skills,
        reason: s?.reason ?? '',
      };
    })
    .sort((a, b) => b.match_score - a.match_score);

  await saveSession(input.sessionId, { matches, status: 'matched' }).catch(() => {});
  return { sessionId: input.sessionId, matches };
}
