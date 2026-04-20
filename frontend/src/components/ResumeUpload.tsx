import { useCallback, useRef, useState } from 'react';
import { UploadCloud, FileText, Loader2 } from 'lucide-react';

export function ResumeUpload({ onFile, busy, filename }: {
  onFile: (file: File) => void;
  busy?: boolean;
  filename?: string | null;
}) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }, [onFile]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={`cursor-pointer rounded-3xl border-2 border-dashed p-12 text-center transition-all bg-white/60 backdrop-blur-sm shadow-pastel
        ${drag ? 'border-indigo-400 bg-indigo-50/80 scale-[1.01]' : 'border-indigo-200 hover:border-indigo-300'}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.md"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />

      {busy ? (
        <div className="flex flex-col items-center gap-3 text-indigo-500">
          <Loader2 className="h-10 w-10 animate-spin" />
          <p className="font-medium">Processing your resume…</p>
        </div>
      ) : filename ? (
        <div className="flex flex-col items-center gap-2 text-emerald-700">
          <FileText className="h-10 w-10" />
          <p className="font-medium">{filename}</p>
          <p className="text-xs text-emerald-600">Click or drop another file to replace</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-soft text-indigo-500">
            <UploadCloud className="h-7 w-7" />
          </div>
          <p className="text-lg font-semibold">Drop your resume here</p>
          <p className="text-sm text-slate-500">or click to browse — PDF or TXT (max 10MB)</p>
        </div>
      )}
    </div>
  );
}
