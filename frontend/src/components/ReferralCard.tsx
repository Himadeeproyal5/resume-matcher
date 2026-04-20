import { useState } from 'react';
import { ExternalLink, Github, MessageSquare, Copy, Check, Loader2, Search } from 'lucide-react';
import type { Referral } from '../lib/api';

export function ReferralCard({
  referral,
  onGenerate,
  generating,
  message,
}: {
  referral: Referral;
  onGenerate: (r: Referral) => void;
  generating: boolean;
  message?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!message) return;
    await navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const isSearch = referral.source === 'search';
  const initials = referral.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="rounded-3xl bg-white/70 backdrop-blur-sm p-5 shadow-pastel ring-1 ring-white/50">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-soft to-lavender-soft text-sm font-semibold text-indigo-600">
          {isSearch ? <Search className="h-5 w-5" /> : initials}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-slate-800 truncate">{referral.name}</h4>
          <p className="text-xs text-slate-500 truncate">{referral.role} · {referral.company}</p>
          <div className="mt-1.5 flex items-center gap-3 text-xs">
            <a href={referral.linkedin} target="_blank" rel="noreferrer"
               className="flex items-center gap-1 text-indigo-600 hover:underline">
              <ExternalLink className="h-3 w-3" /> LinkedIn
            </a>
            {referral.github && (
              <a href={referral.github} target="_blank" rel="noreferrer"
                 className="flex items-center gap-1 text-slate-600 hover:underline">
                <Github className="h-3 w-3" /> GitHub
              </a>
            )}
          </div>
        </div>
      </div>

      {!isSearch && (
        <button
          onClick={() => onGenerate(referral)}
          disabled={generating}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-mint-soft py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
          {message ? 'Regenerate message' : 'Generate outreach message'}
        </button>
      )}

      {message && (
        <div className="mt-3 rounded-2xl bg-lavender-soft p-3">
          <pre className="whitespace-pre-wrap break-words font-sans text-xs text-slate-700">{message}</pre>
          <button
            onClick={copy}
            className="mt-2 flex items-center gap-1.5 rounded-xl bg-white/80 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-white"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}
    </div>
  );
}
