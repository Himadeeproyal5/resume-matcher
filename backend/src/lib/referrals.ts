/**
 * Real referral lookup — fetches public GitHub org members (engineers, not CEOs)
 * with rate-limited profile enrichment, plus a LinkedIn people-search fallback.
 *
 * No auth required (unauthenticated GitHub API, 60 req/hr). Cached for 30 min.
 */
export interface Referral {
  name: string;
  role: string;
  company: string;
  linkedin: string;   // LinkedIn search URL
  github?: string;    // GitHub profile URL
  source: 'github' | 'search';
}

// Company → GitHub org slug (only the orgs that actually expose public members).
const GITHUB_ORGS: Record<string, string> = {
  'Stripe':     'stripe',
  'Cloudflare': 'cloudflare',
  'Databricks': 'databricks',
  'Airbnb':     'airbnb',
  'Coinbase':   'coinbase',
  'Pinterest':  'pinterest',
  'GitLab':     'gitlabhq',
  'Postman':    'postmanlabs',
  // Groww / Freshworks / CRED don't expose public GitHub org members — those
  // companies will show the LinkedIn people-search fallback card instead.
};

interface GitHubMember { login: string; html_url: string; }
interface GitHubProfile { login: string; name: string | null; bio: string | null; html_url: string; }

const cache = new Map<string, { at: number; data: Referral[] }>();
const TTL_MS = 30 * 60 * 1000;

async function fetchOrgMembers(org: string): Promise<GitHubMember[]> {
  try {
    const res = await fetch(`https://api.github.com/orgs/${org}/public_members?per_page=12`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return [];
    return await res.json() as GitHubMember[];
  } catch {
    return [];
  }
}

async function fetchProfile(login: string): Promise<GitHubProfile | null> {
  try {
    const res = await fetch(`https://api.github.com/users/${login}`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    return await res.json() as GitHubProfile;
  } catch {
    return null;
  }
}

function linkedinPeopleUrl(name: string, company: string): string {
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${name} ${company}`)}`;
}

function linkedinCompanyUrl(company: string): string {
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${company} engineer`)}`;
}

/** Convert a GitHub bio into a reasonable "role" string. */
function roleFromBio(bio: string | null, fallback: string): string {
  if (!bio) return fallback;
  const short = bio.split(/[.•|]/)[0].trim().slice(0, 60);
  return short || fallback;
}

export async function getReferralsForCompany(company: string): Promise<Referral[]> {
  const cached = cache.get(company);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data;

  const org = GITHUB_ORGS[company];
  const results: Referral[] = [];

  if (org) {
    const members = await fetchOrgMembers(org);
    // Enrich the first 6 in parallel to stay well under the 60/hr unauth limit.
    const top = members.slice(0, 6);
    const profiles = await Promise.all(top.map((m) => fetchProfile(m.login)));
    for (let i = 0; i < top.length; i++) {
      const m = top[i];
      const p = profiles[i];
      const displayName = p?.name || m.login;
      results.push({
        name: displayName,
        role: roleFromBio(p?.bio ?? null, 'Engineer'),
        company,
        linkedin: linkedinPeopleUrl(displayName, company),
        github: m.html_url,
        source: 'github',
      });
    }
  }

  // Always include a generic LinkedIn-search entry so the user has a path when
  // GitHub returns nothing (common for Indian companies that don't open-source).
  results.push({
    name: `Search engineers at ${company}`,
    role: 'LinkedIn people search',
    company,
    linkedin: linkedinCompanyUrl(company),
    source: 'search',
  });

  cache.set(company, { at: Date.now(), data: results });
  return results;
}
