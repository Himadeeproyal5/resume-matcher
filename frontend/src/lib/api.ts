const BASE = '/api';

export interface UploadResult {
  sessionId: string;
  s3Key: string;
  filename: string;
  size: number;
}

export interface ParseResult {
  sessionId: string;
  text: string;
  charCount: number;
}

export interface JobMatch {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  required_skills: string[];
  apply_url: string;
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  reason: string;
}

export interface Referral {
  name: string;
  role: string;
  company: string;
  linkedin: string;
  github?: string;
  source: 'github' | 'search';
}

async function readResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
  if (!res.ok) {
    const msg = data?.error || text.slice(0, 200) || `${res.status} ${res.statusText}`;
    throw new Error(msg);
  }
  if (data === null) throw new Error('Empty response from server — is the backend running on port 4000?');
  return data as T;
}

async function post<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return readResponse<T>(res);
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  return readResponse<T>(res);
}

export const api = {
  async upload(file: File): Promise<UploadResult> {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${BASE}/upload`, { method: 'POST', body: form });
    return readResponse<UploadResult>(res);
  },
  parse: (sessionId: string, s3Key: string) => post<ParseResult>('/parse', { sessionId, s3Key }),
  match: (sessionId: string, resumeText: string) =>
    post<{ sessionId: string; matches: JobMatch[] }>('/match', { sessionId, resumeText }),
  referrals: (company: string) =>
    get<{ company: string; referrals: Referral[] }>(`/referrals/${encodeURIComponent(company)}`),
  message: (body: {
    resumeText: string;
    candidateName?: string;
    referralName: string;
    referralRole: string;
    company: string;
    jobTitle: string;
    matchedSkills: string[];
  }) => post<{ message: string }>('/message', body),
};
