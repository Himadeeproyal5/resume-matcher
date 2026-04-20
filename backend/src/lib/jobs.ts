/**
 * Mock job pool. In production, this would be backed by a scraper or job-board API.
 * For the demo we seed a realistic spread of roles so Bedrock has something to match against.
 */
export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  required_skills: string[];
  apply_url: string;
}

export const JOB_POOL: Job[] = [
  {
    id: 'j1',
    title: 'Frontend Engineer',
    company: 'Vercel',
    location: 'Remote',
    description: 'Build the Vercel dashboard with React, Next.js, and TypeScript. Focus on performance and DX.',
    required_skills: ['React', 'TypeScript', 'Next.js', 'CSS', 'REST APIs'],
    apply_url: 'https://vercel.com/careers',
  },
  {
    id: 'j2',
    title: 'Full Stack Engineer',
    company: 'Stripe',
    location: 'Bengaluru, India',
    description: 'Work on payments infrastructure. Node.js services, React admin tools, Postgres at scale.',
    required_skills: ['Node.js', 'React', 'PostgreSQL', 'TypeScript', 'AWS'],
    apply_url: 'https://stripe.com/jobs/search',
  },
  {
    id: 'j3',
    title: 'Cloud / DevOps Engineer',
    company: 'Cloudflare',
    location: 'Remote',
    description: 'Manage serverless workloads on AWS and Cloudflare Workers. IaC with Terraform.',
    required_skills: ['AWS', 'Lambda', 'Terraform', 'Docker', 'CI/CD'],
    apply_url: 'https://www.cloudflare.com/careers/jobs/',
  },
  {
    id: 'j4',
    title: 'Machine Learning Engineer',
    company: 'Hugging Face',
    location: 'Remote',
    description: 'Deploy LLM inference pipelines. Python, PyTorch, vector databases, prompt engineering.',
    required_skills: ['Python', 'PyTorch', 'LLMs', 'Docker', 'AWS'],
    apply_url: 'https://apply.workable.com/huggingface/',
  },
  {
    id: 'j5',
    title: 'Backend Engineer (AI Platform)',
    company: 'Anthropic',
    location: 'Remote',
    description: 'Build APIs powering Claude. High-throughput Python/Go services, observability, safety systems.',
    required_skills: ['Python', 'Go', 'Distributed Systems', 'AWS', 'Kubernetes'],
    apply_url: 'https://www.anthropic.com/jobs',
  },
  {
    id: 'j6',
    title: 'Software Engineer Intern',
    company: 'Razorpay',
    location: 'Bengaluru, India',
    description: 'Join the payments team. Build internal tools with React and Node.js. Fresh grads welcome.',
    required_skills: ['JavaScript', 'React', 'Node.js', 'Git'],
    apply_url: 'https://razorpay.com/jobs/',
  },
  {
    id: 'j7',
    title: 'Data Engineer',
    company: 'Figma',
    location: 'Remote',
    description: 'Own the analytics data platform. SQL, Python, Airflow, Snowflake.',
    required_skills: ['SQL', 'Python', 'Airflow', 'Snowflake', 'ETL'],
    apply_url: 'https://www.figma.com/careers/',
  },
  {
    id: 'j8',
    title: 'Mobile Engineer (React Native)',
    company: 'Notion',
    location: 'Remote',
    description: 'Build the Notion mobile app with React Native. Offline-first sync, rich-text rendering.',
    required_skills: ['React Native', 'TypeScript', 'iOS', 'Android', 'GraphQL'],
    apply_url: 'https://www.notion.so/careers',
  },
];
