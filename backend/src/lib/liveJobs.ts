/**
 * Live job fetcher — pulls real, currently-open postings from public ATS APIs
 * (Greenhouse + Lever). Each returned job has a direct URL to the posting.
 *
 * No auth required. Results are cached in-memory for 30 minutes.
 */
import type { Job } from './jobs.js';

interface CompanySource {
  company: string;
  ats: 'greenhouse' | 'lever';
  slug: string;
}

// Mapping of companies → ATS. Slugs verified against each board at time of writing.
const SOURCES: CompanySource[] = [
  // Indian companies
  { company: 'Postman',    ats: 'greenhouse', slug: 'postman' },
  { company: 'Groww',      ats: 'greenhouse', slug: 'groww' },
  { company: 'Freshworks', ats: 'lever',      slug: 'freshworks' },
  { company: 'CRED',       ats: 'lever',      slug: 'cred' },
  // Global companies with India offices — filtered to India-only roles below
  { company: 'Stripe',     ats: 'greenhouse', slug: 'stripe' },
  { company: 'Cloudflare', ats: 'greenhouse', slug: 'cloudflare' },
  { company: 'Databricks', ats: 'greenhouse', slug: 'databricks' },
  { company: 'Airbnb',     ats: 'greenhouse', slug: 'airbnb' },
  { company: 'Coinbase',   ats: 'greenhouse', slug: 'coinbase' },
  { company: 'Pinterest',  ats: 'greenhouse', slug: 'pinterest' },
  { company: 'GitLab',     ats: 'greenhouse', slug: 'gitlab' },
];

// Only keep roles genuinely open in India (or remote jobs explicitly available from India).
const INDIA_LOCATION = /\b(india|bengaluru|bangalore|mumbai|delhi|ncr|hyderabad|pune|chennai|gurugram|gurgaon|noida|kolkata|ahmedabad|jaipur|kochi|kochin|cochin|thiruvananthapuram|remote\s*-\s*india|remote,\s*india|apac)\b/i;
const EXPLICIT_NON_INDIA = /\b(united states|usa|us\s+only|u\.s\.|canada|uk only|united kingdom|emea|latam|brazil|europe\s+only|germany|france|singapore only|australia only|japan only|mexico|poland|ireland)\b/i;

function isIndiaRole(location: string, description: string): boolean {
  const loc = (location || '').toLowerCase();
  if (INDIA_LOCATION.test(loc)) return true;
  // "Remote" with no explicit non-India restriction counts.
  if (/remote|worldwide|global|anywhere/.test(loc)) {
    return !EXPLICIT_NON_INDIA.test(loc) && !EXPLICIT_NON_INDIA.test(description.toLowerCase());
  }
  return false;
}

// Very coarse skills inference from the job title/text (the ATS APIs don't
// expose a structured skills field). Keeps the prompt to Bedrock focused.
const SKILL_KEYWORDS: Record<string, string[]> = {
  React: ['react'], 'Next.js': ['next.js', 'nextjs'], TypeScript: ['typescript'],
  JavaScript: ['javascript'], 'Node.js': ['node.js', 'nodejs', 'node '],
  Python: ['python'], Go: ['golang', ' go '], Rust: ['rust'], Java: ['java'],
  AWS: ['aws', 'amazon web services'], GCP: ['gcp', 'google cloud'], Azure: ['azure'],
  Docker: ['docker'], Kubernetes: ['kubernetes', 'k8s'], Terraform: ['terraform'],
  PostgreSQL: ['postgres', 'postgresql'], MySQL: ['mysql'], Redis: ['redis'],
  GraphQL: ['graphql'], REST: ['rest api', 'restful'], gRPC: ['grpc'],
  'Machine Learning': ['machine learning', 'ml '], PyTorch: ['pytorch'],
  TensorFlow: ['tensorflow'], LLMs: ['llm', 'language model', 'gpt', 'claude'],
  'React Native': ['react native'], iOS: [' ios ', 'swift'], Android: ['android', 'kotlin'],
  CSS: ['css', 'tailwind'], HTML: ['html'], SQL: ['sql'],
  Airflow: ['airflow'], Kafka: ['kafka'], Spark: ['spark'], Snowflake: ['snowflake'],
  'CI/CD': ['ci/cd', 'continuous integration'],
};

export function inferSkills(text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  const hits: string[] = [];
  for (const [skill, keywords] of Object.entries(SKILL_KEYWORDS)) {
    if (keywords.some((k) => lower.includes(k))) hits.push(skill);
  }
  return hits;
}

// Titles that are programs/fellowships/cohorts rather than real jobs.
const TITLE_EXCLUDE = /\b(program|fellowship|cohort|residency|bootcamp|apprenticeship|returnship|general application|pipeline|talent community)\b/i;
// Titles that indicate a real engineering role.
const TITLE_INCLUDE = /\b(engineer|developer|sre|devops|architect|scientist|programmer|ml\b|ai\b|swe\b|software)\b/i;

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// ── Greenhouse ────────────────────────────────────────────────────
interface GreenhouseJob {
  id: number;
  title: string;
  absolute_url: string;
  location: { name: string };
  content?: string;
  updated_at?: string;
}

async function fetchGreenhouse(source: CompanySource): Promise<Job[]> {
  const url = `https://boards-api.greenhouse.io/v1/boards/${source.slug}/jobs?content=true`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json() as { jobs: GreenhouseJob[] };
  return (data.jobs || [])
    .filter((j) => TITLE_INCLUDE.test(j.title) && !TITLE_EXCLUDE.test(j.title))
    .map((j) => {
      const content = j.content ? stripHtml(j.content) : '';
      const description = (content || j.title).slice(0, 600);
      return {
        id: `gh-${source.slug}-${j.id}`,
        title: j.title,
        company: source.company,
        location: j.location?.name || 'Remote',
        description,
        required_skills: inferSkills(`${j.title} ${content.slice(0, 3000)}`),
        apply_url: j.absolute_url,
      };
    })
    .filter((j) => isIndiaRole(j.location, j.description))
    .slice(0, 25);
}

// ── Lever ─────────────────────────────────────────────────────────
interface LeverJob {
  id: string;
  text: string;
  hostedUrl: string;
  categories?: { location?: string; team?: string };
  descriptionPlain?: string;
}

async function fetchLever(source: CompanySource): Promise<Job[]> {
  const url = `https://api.lever.co/v0/postings/${source.slug}?mode=json`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json() as LeverJob[];
  return (data || [])
    .filter((j) => TITLE_INCLUDE.test(j.text) && !TITLE_EXCLUDE.test(j.text))
    .map((j) => {
      const full = j.descriptionPlain || '';
      const description = full.slice(0, 600);
      return {
        id: `lv-${source.slug}-${j.id}`,
        title: j.text,
        company: source.company,
        location: j.categories?.location || 'Remote',
        description,
        required_skills: inferSkills(`${j.text} ${full.slice(0, 3000)}`),
        apply_url: j.hostedUrl,
      };
    })
    .filter((j) => isIndiaRole(j.location, j.description))
    .slice(0, 25);
}

async function fetchFromSource(source: CompanySource): Promise<Job[]> {
  try {
    return source.ats === 'greenhouse' ? await fetchGreenhouse(source) : await fetchLever(source);
  } catch (err) {
    console.warn(`[liveJobs] ${source.company} (${source.ats}/${source.slug}) failed:`, (err as Error).message);
    return [];
  }
}

// ── Cache ─────────────────────────────────────────────────────────
let cache: { at: number; jobs: Job[] } | null = null;
const TTL_MS = 30 * 60 * 1000;

export async function getLiveJobs(): Promise<Job[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.jobs;
  const all = (await Promise.all(SOURCES.map(fetchFromSource))).flat();
  cache = { at: Date.now(), jobs: all };
  console.log(`[liveJobs] cached ${all.length} engineering jobs from ${SOURCES.length} sources`);
  return all;
}
