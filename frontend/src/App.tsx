import { useState, useRef } from 'react';
import { Sparkles, Cloud, Wand2 } from 'lucide-react';
import { ResumeUpload } from './components/ResumeUpload';
import { JobMatchCard } from './components/JobMatchCard';
import { ReferralCard } from './components/ReferralCard';
import { api, type JobMatch, type Referral } from './lib/api';

type Stage = 'idle' | 'uploading' | 'parsing' | 'matching' | 'ready';

export default function App() {
  const [stage, setStage] = useState<Stage>('idle');
  const [filename, setFilename] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [resumeText, setResumeText] = useState<string>('');
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobMatch | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);
  const [loadingReferrals, setLoadingReferrals] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const referralsRef = useRef<HTMLDivElement>(null);

  const busy = stage !== 'idle' && stage !== 'ready';

  async function handleFile(file: File) {
    setError(null);
    setFilename(file.name);
    setMatches([]);
    setSelectedJob(null);
    setReferrals([]);
    setMessages({});
    try {
      setStage('uploading');
      const up = await api.upload(file);
      setSessionId(up.sessionId);

      setStage('parsing');
      const parsed = await api.parse(up.sessionId, up.s3Key);
      setResumeText(parsed.text);

      setStage('matching');
      const matched = await api.match(up.sessionId, parsed.text);
      setMatches(matched.matches);

      setStage('ready');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
      setStage('idle');
    }
  }

  async function handleFindReferrals(job: JobMatch) {
    setSelectedJob(job);
    setReferrals([]);
    setMessages({});
    setLoadingReferrals(true);
    // Scroll the referrals section into view on the next paint
    requestAnimationFrame(() => {
      referralsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    try {
      const r = await api.referrals(job.company);
      setReferrals(r.referrals);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingReferrals(false);
    }
  }

  async function handleGenerateMessage(referral: Referral) {
    if (!selectedJob) return;
    setGeneratingFor(referral.name);
    try {
      const res = await api.message({
        resumeText,
        referralName: referral.name,
        referralRole: referral.role,
        company: referral.company,
        jobTitle: selectedJob.title,
        matchedSkills: selectedJob.matched_skills,
      });
      setMessages((m) => ({ ...m, [referral.name]: res.message }));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setGeneratingFor(null);
    }
  }

  const stageLabel = {
    idle: '',
    uploading: 'Uploading to S3…',
    parsing: 'Extracting resume text…',
    matching: 'Analysing with Bedrock (Amazon Nova)…',
    ready: '',
  }[stage];

  return (
    <div className="min-h-full">
      <header className="mx-auto max-w-6xl px-6 pt-10 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 shadow-pastel">
            <Wand2 className="h-5 w-5 text-indigo-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Resume Matcher</h1>
            <p className="text-sm text-slate-500 flex items-center gap-1.5">
              <Cloud className="h-3.5 w-3.5" /> Powered by AWS S3 · Bedrock (Amazon Nova)
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 space-y-8">
        <ResumeUpload onFile={handleFile} busy={busy} filename={filename} />

        {stageLabel && (
          <div className="rounded-2xl bg-white/60 backdrop-blur-sm p-4 text-center text-sm font-medium text-indigo-700 shadow-pastel">
            {stageLabel}
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-100">
            {error}
          </div>
        )}

        {matches.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              <h2 className="text-lg font-semibold text-slate-800">Your job matches</h2>
              <span className="text-sm text-slate-500">· ranked by Bedrock</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {matches.map((job) => (
                <JobMatchCard key={job.id} job={job} onFindReferrals={handleFindReferrals} />
              ))}
            </div>
          </section>
        )}

        {selectedJob && (
          <section ref={referralsRef} className="scroll-mt-6">
            <div className="mb-4 flex items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-800">
                Referrals at {selectedJob.company}
              </h2>
              <span className="text-sm text-slate-500">· for the {selectedJob.title} role</span>
            </div>
            {loadingReferrals ? (
              <div className="rounded-2xl bg-white/60 p-6 text-center text-sm text-indigo-600 shadow-pastel">
                Loading referrals…
              </div>
            ) : referrals.length === 0 ? (
              <div className="rounded-2xl bg-white/60 p-6 text-center text-sm text-slate-500 shadow-pastel">
                No referrals on file for {selectedJob.company} yet.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {referrals.map((r) => (
                  <ReferralCard
                    key={r.name}
                    referral={r}
                    onGenerate={handleGenerateMessage}
                    generating={generatingFor === r.name}
                    message={messages[r.name]}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
