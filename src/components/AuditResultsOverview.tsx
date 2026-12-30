import { ArrowRight, Download, ExternalLink, Printer } from 'lucide-react';
import type { AppPage, AppSettings, AuditRecord } from '../types/audit';
import { formatAuditDateTime, getScoreStatus, isSafeHttpUrl } from '../lib/scores';
import { exportAuditFindingsCsv, exportAuditPdf } from '../lib/exportUtils';
import { AiUnavailableNotice, DemoAuditBanner, ScoreCard, ScoreRing } from './ScorePrimitives';

interface AuditResultsOverviewProps {
  audit: AuditRecord;
  settings: AppSettings;
  onNavigate: (page: AppPage) => void;
  onRetryAudit: (url: string) => void;
}

export function AuditResultsOverview({
  audit,
  settings,
  onNavigate,
  onRetryAudit,
}: AuditResultsOverviewProps) {
  const passedChecks = audit.technicalChecks.filter((c) => c.status === 'passed').length;
  const failedChecks = audit.technicalChecks.filter((c) => c.status === 'failed').length;
  const reviewChecks = audit.technicalChecks.filter((c) => c.status === 'needs_review').length;
  const notTestedChecks = audit.technicalChecks.filter((c) => c.status === 'not_tested').length;

  return (
    <div className="space-y-6">
      <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />

      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5 min-w-0">
          <ScoreRing score={audit.scores.overall} size={86} strokeWidth={7} label="/ 100" />
          <div className="min-w-0">
            <div className="text-xs text-slate-500">
              Audit Overview · {getScoreStatus(audit.scores.overall)} · {formatAuditDateTime(audit.auditedAt)}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 truncate mt-0.5">
              {audit.websiteName}
            </h1>
            <div className="mt-1 flex items-center gap-2 text-xs font-mono text-slate-500 truncate">
              <span className="truncate">{audit.url}</span>
              {isSafeHttpUrl(audit.url) && !audit.isDemo ? (
                <a
                  href={audit.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 shrink-0"
                  aria-label="Open website in new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportAuditPdf(audit, settings)}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => exportAuditFindingsCsv(audit)}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Full Report
          </button>
        </div>
      </div>

      {audit.aiStatus !== 'completed' ? (
        <AiUnavailableNotice message={audit.aiErrorMessage} onRetry={() => onRetryAudit(audit.url)} />
      ) : null}

      {/* Executive Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4 mb-2.5">
          <h2 className="text-base font-semibold text-slate-900">Executive Summary</h2>
          {settings.showMeasuredAiLabels ? (
            <span className="text-[11px] font-medium text-slate-400">
              {audit.aiStatus === 'completed' ? 'AI-Generated Summary grounded in extracted data' : 'Deterministic Summary'}
            </span>
          ) : null}
        </div>
        <p className="text-sm text-slate-700 leading-relaxed max-w-4xl">{audit.executiveSummary}</p>

        {audit.extracted.fetchLimitations.length > 0 ? (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-amber-800 mb-1">Fetch &amp; Data Limitations Observed</div>
            <ul className="space-y-1 text-xs text-slate-600">
              {audit.extracted.fetchLimitations.map((lim, i) => (
                <li key={i}>• {lim}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Score Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <ScoreCard
          title="SEO Score"
          score={audit.scores.seo}
          explanation={audit.scoreExplanations.seo}
          source={audit.aiStatus === 'completed' ? 'hybrid' : 'measured'}
          showSourceLabel={settings.showMeasuredAiLabels}
          onClick={() => onNavigate('seo')}
        />
        <ScoreCard
          title="Content Score"
          score={audit.scores.content}
          explanation={audit.scoreExplanations.content}
          source="ai"
          showSourceLabel={settings.showMeasuredAiLabels}
          onClick={() => onNavigate('content')}
        />
        <ScoreCard
          title="Technical SEO Score"
          score={audit.scores.technical}
          explanation={audit.scoreExplanations.technical}
          source="measured"
          showSourceLabel={settings.showMeasuredAiLabels}
          onClick={() => onNavigate('technical')}
        />
        <ScoreCard
          title="AI Search Readiness"
          score={audit.scores.aiSearch}
          explanation={audit.scoreExplanations.aiSearch}
          source="ai"
          showSourceLabel={settings.showMeasuredAiLabels}
          onClick={() => onNavigate('ai-search')}
        />
        <ScoreCard
          title="Performance Indicators"
          score={audit.scores.performance}
          explanation={audit.scoreExplanations.performance}
          source="measured"
          showSourceLabel={settings.showMeasuredAiLabels}
          onClick={() => onNavigate('technical')}
        />
        <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <div className="text-sm font-medium text-slate-600">Technical Check Snapshot</div>
          <div className="grid grid-cols-2 gap-3 my-3">
            <div>
              <div className="font-mono text-xl font-semibold text-emerald-700 tabular-nums">{passedChecks}</div>
              <div className="text-[11px] text-slate-500">Passed</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-rose-700 tabular-nums">{failedChecks}</div>
              <div className="text-[11px] text-slate-500">Failed</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-amber-700 tabular-nums">{reviewChecks}</div>
              <div className="text-[11px] text-slate-500">Needs Review</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-slate-600 tabular-nums">{notTestedChecks}</div>
              <div className="text-[11px] text-slate-500">Not Tested</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('technical')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
          >
            Open Checklist <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Extracted Website Facts */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Directly Extracted Page Snapshot</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-y-5 gap-x-6 text-sm">
          <div>
            <div className="text-xs text-slate-500">HTTP Status</div>
            <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
              {audit.extracted.statusCode ?? 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Response Time (Proxy)</div>
            <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
              {audit.extracted.responseTimeMs !== null ? `${audit.extracted.responseTimeMs} ms` : 'Unavailable'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">HTML Word Count</div>
            <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
              {audit.extracted.wordCount.toLocaleString()} words
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">HTML Payload Weight</div>
            <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
              {Math.round(audit.extracted.htmlSizeBytes / 1024)} KB
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Headings Found</div>
            <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
              {audit.extracted.h1Count} H1 · {audit.extracted.h2Count} H2 · {audit.extracted.h3Count} H3
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Images Missing Alt</div>
            <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
              {audit.extracted.images.missingAlt} / {audit.extracted.images.total}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Internal / External Links</div>
            <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
              {audit.extracted.links.internalCount} / {audit.extracted.links.externalCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Structured Data Types</div>
            <div className="font-medium text-slate-900 mt-0.5 truncate">
              {audit.extracted.schema.detectedTypes.length > 0
                ? audit.extracted.schema.detectedTypes.join(', ')
                : 'None detected'}
            </div>
          </div>
        </div>
      </section>

      {/* Module Navigation Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { page: 'seo' as AppPage, title: 'SEO Analysis', meta: `${audit.seoIssues.length} findings` },
          { page: 'content' as AppPage, title: 'Content Analysis', meta: `${audit.contentAnalysis.copyExamples.length} copy rewrites` },
          { page: 'keywords' as AppPage, title: 'Keyword Research', meta: `${audit.keywords.length} opportunities` },
          { page: 'ai-search' as AppPage, title: 'AI Search (GEO)', meta: `${audit.aiSearchOptimization.customerQuestions.length} buyer questions` },
        ].map((card) => (
          <button
            key={card.page}
            type="button"
            onClick={() => onNavigate(card.page)}
            className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-blue-300 transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-sm font-semibold text-slate-900">{card.title}</div>
              <div className="text-xs text-slate-500 mt-0.5">{card.meta}</div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
