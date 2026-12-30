import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import type { AuditProgressEvent } from '../types/audit';

interface AuditProgressModalProps {
  isOpen: boolean;
  targetUrl: string;
  events: AuditProgressEvent[];
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
}

const AUDIT_STAGES = [
  { step: 1, title: 'Validate Website URL' },
  { step: 2, title: 'Fetch HTML & Security Headers' },
  { step: 3, title: 'Check Robots.txt & XML Sitemap' },
  { step: 4, title: 'Parse Metadata, Links & Schema' },
  { step: 5, title: 'Run Technical & On-Page Checks' },
  { step: 6, title: 'Generate AI Content, Keyword & GEO Insights' },
];

export function AuditProgressModal({
  isOpen,
  targetUrl,
  events,
  error,
  onClose,
  onRetry,
}: AuditProgressModalProps) {
  if (!isOpen) return null;

  const latest = events[events.length - 1];
  const currentStep = latest?.step ?? 1;
  const pct = error ? Math.round((currentStep / 6) * 100) : Math.min(96, Math.round(((currentStep - 0.3) / 6) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Website audit progress"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">
              {error ? 'Audit Could Not Complete' : 'Analyzing Website'}
            </h2>
            <p className="mt-1 text-xs font-mono text-slate-500 truncate">{targetUrl}</p>
          </div>
          {error ? (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        <div className="p-6">
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mb-6">
            <div
              className={`h-full rounded-full transition-all duration-300 ${error ? 'bg-rose-600' : 'bg-blue-600'}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="space-y-3">
            {AUDIT_STAGES.map((stage) => {
              const isCompleted = !error && currentStep > stage.step;
              const isActive = !error && currentStep === stage.step;
              const isFailed = Boolean(error) && currentStep === stage.step;
              const stageEvent = [...events].reverse().find((e) => e.step === stage.step);

              return (
                <div
                  key={stage.step}
                  className="flex items-start gap-3 py-1"
                >
                  <div className="mt-0.5 shrink-0">
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : isFailed ? (
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                    ) : isActive ? (
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium ${
                        isActive ? 'text-slate-900' : isCompleted ? 'text-slate-700' : isFailed ? 'text-rose-700' : 'text-slate-400'
                      }`}
                    >
                      {stage.title}
                    </div>
                    {isActive && stageEvent?.detail ? (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{stageEvent.detail}</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {error ? (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm text-rose-900 leading-relaxed">{error}</p>
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Edit URL
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-xs text-slate-500">
              Live server-side checks typically finish in 8–20 seconds depending on site speed and content size.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
