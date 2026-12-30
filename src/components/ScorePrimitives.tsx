import { AlertTriangle, FileSearch, Sparkles } from 'lucide-react';
import type { AuditRecord } from '../types/audit';
import { getScoreColors, getScoreStatus } from '../lib/scores';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function ScoreRing({ score, size = 76, strokeWidth = 6, label }: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const colors = getScoreColors(clamped);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono font-semibold text-slate-900 tabular-nums leading-none" style={{ fontSize: size * 0.28 }}>
          {clamped}
        </span>
        {label ? (
          <span className="text-[10px] text-slate-500 mt-0.5">{label}</span>
        ) : null}
      </div>
    </div>
  );
}

interface ScoreCardProps {
  title: string;
  score: number;
  explanation: string;
  source?: 'measured' | 'hybrid' | 'ai';
  showSourceLabel?: boolean;
  highlight?: boolean;
  onClick?: () => void;
}

export function ScoreCard({
  title,
  score,
  explanation,
  source,
  showSourceLabel = true,
  highlight = false,
  onClick,
}: ScoreCardProps) {
  const status = getScoreStatus(score);
  const colors = getScoreColors(score);
  const sourceText =
    source === 'measured' ? 'Measured' : source === 'ai' ? 'AI Review' : source === 'hybrid' ? 'Measured + AI' : null;

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full rounded-xl border p-5 transition-colors flex flex-col justify-between gap-4 ${
        highlight
          ? 'bg-slate-900 border-slate-900 text-white'
          : 'bg-white border-slate-200 text-slate-900 hover:border-slate-300'
      } ${onClick ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className={`text-sm font-medium ${highlight ? 'text-slate-300' : 'text-slate-600'}`}>
            {title}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className={`font-mono text-3xl font-semibold tabular-nums tracking-tight ${highlight ? 'text-white' : 'text-slate-900'}`}>
              {score}
            </span>
            <span className={`text-sm font-mono tabular-nums ${highlight ? 'text-slate-400' : 'text-slate-500'}`}>
              / 100
            </span>
          </div>
        </div>
        <span
          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
            highlight ? 'text-blue-300' : colors.text
          }`}
        >
          {status}
        </span>
      </div>

      <div>
        <div className={`h-1.5 w-full rounded-full overflow-hidden ${highlight ? 'bg-slate-800' : 'bg-slate-100'}`}>
          <div
            className={`h-full rounded-full transition-all duration-300 ${highlight ? 'bg-blue-400' : colors.bar}`}
            style={{ width: `${Math.max(2, Math.min(100, score))}%` }}
          />
        </div>
        <p className={`mt-2.5 text-xs leading-relaxed line-clamp-2 ${highlight ? 'text-slate-300' : 'text-slate-500'}`}>
          {explanation}
        </p>
        {showSourceLabel && sourceText ? (
          <div className={`mt-2 text-[11px] font-medium ${highlight ? 'text-slate-400' : 'text-slate-400'}`}>
            {sourceText}
          </div>
        ) : null}
      </div>
    </Wrapper>
  );
}

export function DemoAuditBanner({ audit, onRunLive }: { audit: AuditRecord; onRunLive: () => void }) {
  if (!audit.isDemo) return null;
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          <strong className="font-semibold">Demo Data (Simulated Sample):</strong> Viewing sample audit for{' '}
          <span className="font-mono text-xs">{audit.url}</span>. No live request was made for this sample report.
        </p>
      </div>
      <button
        type="button"
        onClick={onRunLive}
        className="text-xs font-semibold text-amber-950 underline underline-offset-2 hover:text-amber-800 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
      >
        Run a live audit
      </button>
    </div>
  );
}

export function AiUnavailableNotice({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-semibold text-slate-900">AI analysis did not complete for this audit</h4>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            {message || 'Measured technical SEO and HTML checks are still available above. Add a valid Gemini API key in Settings > Secrets or retry.'}
          </p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Retry Audit
        </button>
      ) : null}
    </div>
  );
}

export function AuditEmptyState({
  title,
  description,
  onStartAudit,
  onLoadDemo,
}: {
  title: string;
  description: string;
  onStartAudit: () => void;
  onLoadDemo: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-2xl mx-auto">
      <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 mb-4">
        <FileSearch className="w-5 h-5" />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-md mx-auto">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onStartAudit}
          className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          Run Free Website Audit
        </button>
        <button
          type="button"
          onClick={onLoadDemo}
          className="px-5 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          Explore Demo Report
        </button>
      </div>
    </div>
  );
}
