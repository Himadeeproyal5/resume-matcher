import { Briefcase, MapPin, Sparkles, ExternalLink } from 'lucide-react';
import type { JobMatch } from '../lib/api';

function scoreStyle(score: number) {
  if (score >= 80) return { ring: 'ring-emerald-200', text: 'text-emerald-700', bg: 'bg-emerald-50' };
  if (score >= 60) return { ring: 'ring-amber-200', text: 'text-amber-700', bg: 'bg-amber-50' };
  return { ring: 'ring-rose-200', text: 'text-rose-700', bg: 'bg-rose-50' };
}

export function JobMatchCard({
  job,
  onFindReferrals,
}: {
  job: JobMatch;
  onFindReferrals: (job: JobMatch) => void;
}) {
  const s = scoreStyle(job.match_score);
  return (
    <div className="rounded-3xl bg-white/70 backdrop-blur-sm p-6 shadow-pastel ring-1 ring-white/50 transition hover:shadow-lg">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Briefcase className="h-3.5 w-3.5" /> {job.company}
            <span className="text-slate-300">·</span>
            <MapPin className="h-3.5 w-3.5" /> {job.location}
          </div>
          <h3 className="mt-1 text-lg font-semibold text-slate-800">{job.title}</h3>
          <p className="mt-2 text-sm text-slate-600 line-clamp-2">{job.description}</p>
        </div>

        <div className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl ${s.bg} ring-4 ${s.ring}`}>
          <div className={`text-2xl font-bold ${s.text}`}>{job.match_score}%</div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">match</div>
        </div>
      </div>

      {(job.matched_skills.length > 0 || job.missing_skills.length > 0) && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {job.matched_skills.map((skill) => (
            <span key={skill} className="rounded-full bg-mint-soft px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              {skill}
            </span>
          ))}
          {job.missing_skills.map((skill) => (
            <span key={skill} className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-600 line-through decoration-rose-300">
              {skill}
            </span>
          ))}
        </div>
      )}

      {job.reason && (
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-lavender-soft p-3 text-xs text-slate-700">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
          <p>{job.reason}</p>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <a
          href={job.apply_url}
          target="_blank"
          rel="noreferrer"
          title="Direct link to this posting"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-indigo-500 py-2 text-sm font-semibold text-white transition hover:bg-indigo-600"
        >
          Apply <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <a
          href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(`${job.title} ${job.company}`)}&f_TPR=r604800`}
          target="_blank"
          rel="noreferrer"
          title="Find the same role on LinkedIn (last 7 days)"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-sky-soft py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
        >
          LinkedIn <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button
          onClick={() => onFindReferrals(job)}
          className="flex-1 rounded-2xl bg-lavender-soft py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
        >
          Referrals
        </button>
      </div>
    </div>
  );
}
