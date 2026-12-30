import { Download, Printer } from 'lucide-react';
import type { AppPage, AppSettings, AuditRecord } from '../types/audit';
import { formatAuditDate, getCheckStatusMeta, getScoreStatus, getSeverityMeta } from '../lib/scores';
import { exportAuditFindingsCsv, exportAuditPdf, exportKeywordsCsv } from '../lib/exportUtils';
import { BrandMark } from './BrandMark';
import { DemoAuditBanner } from './ScorePrimitives';

interface ReportExportPageProps {
  audit: AuditRecord;
  settings: AppSettings;
  onNavigate: (page: AppPage) => void;
}

export function ReportExportPage({ audit, settings, onNavigate }: ReportExportPageProps) {
  return (
    <div className="space-y-6">
      <div className="no-print space-y-4">
        <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Audit Report &amp; Export
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Client-ready formatted report with cover page PDF download, CSV spreadsheets, and print stylesheet.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => exportAuditPdf(audit, settings)}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={() => exportAuditFindingsCsv(audit)}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Download Full CSV
            </button>
            <button
              type="button"
              onClick={() => exportKeywordsCsv(audit)}
              disabled={audit.keywords.length === 0}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Keywords CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
          </div>
        </div>
      </div>

      {/* Printable Document Container */}
      <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-10 max-w-5xl mx-auto">
        {/* Report Header */}
        <header className="border-b border-slate-200 pb-8 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
              <BrandMark size={26} />
              <span>{settings.agencyName || 'AI Website Audit Pro'}</span>
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 mt-5">
              {audit.websiteName}
            </h2>
            <div className="font-mono text-xs text-slate-500 mt-1 break-all">{audit.url}</div>
            <div className="text-xs text-slate-500 mt-2">
              Audit Date: {formatAuditDate(audit.auditedAt)}
              {audit.isDemo ? ' · DEMO DATA (Simulated Sample)' : ''}
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-xl px-6 py-5 shrink-0 min-w-[170px]">
            <div className="text-[11px] text-slate-400 uppercase tracking-wider">Overall Score</div>
            <div className="font-mono text-4xl font-semibold tabular-nums mt-1">
              {audit.scores.overall}
              <span className="text-base text-slate-400 font-normal"> /100</span>
            </div>
            <div className="text-xs font-semibold text-blue-300 mt-1">
              {getScoreStatus(audit.scores.overall)}
            </div>
          </div>
        </header>

        {/* 1. Executive Summary */}
        <section className="print-avoid-break">
          <h3 className="text-base font-semibold text-slate-900 mb-2">1. Executive Summary</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{audit.executiveSummary}</p>
        </section>

        {/* 2. Overall Website Health */}
        <section className="print-avoid-break">
          <h3 className="text-base font-semibold text-slate-900 mb-4">2. Overall Website Health</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              ['SEO Score', audit.scores.seo],
              ['Content Score', audit.scores.content],
              ['Technical SEO', audit.scores.technical],
              ['AI Search (GEO)', audit.scores.aiSearch],
              ['Performance', audit.scores.performance],
            ].map(([label, score]) => (
              <div key={String(label)} className="border-t-2 border-slate-900 pt-3">
                <div className="text-xs text-slate-500">{label}</div>
                <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                  {score}
                  <span className="text-xs text-slate-400 font-normal"> /100</span>
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">{getScoreStatus(Number(score))}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. SEO Audit Findings */}
        <section>
          <h3 className="text-base font-semibold text-slate-900 mb-3">3. SEO Audit Findings</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-t border-slate-200">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Severity</th>
                  <th className="py-2.5 px-3 font-semibold">Issue</th>
                  <th className="py-2.5 px-3 font-semibold">Recommended Fix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audit.seoIssues.map((iss) => {
                  const meta = getSeverityMeta(iss.severity);
                  return (
                    <tr key={iss.id} className="print-avoid-break">
                      <td className={`py-2.5 px-3 font-semibold whitespace-nowrap ${meta.text}`}>{meta.label}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{iss.title}</td>
                      <td className="py-2.5 px-3 text-slate-600 leading-relaxed">{iss.recommendation}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Content Audit */}
        <section className="print-avoid-break space-y-2">
          <h3 className="text-base font-semibold text-slate-900">4. Content Audit</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{audit.contentAnalysis.readabilityAssessment}</p>
          <p className="text-xs text-slate-500">{audit.contentAnalysis.originalitySignalNote}</p>
          {audit.contentAnalysis.strengths.length > 0 ? (
            <div className="grid sm:grid-cols-2 gap-4 pt-2 text-xs text-slate-700">
              <div>
                <div className="font-semibold text-slate-900 mb-1">Key Strengths</div>
                <ul className="space-y-1">
                  {audit.contentAnalysis.strengths.slice(0, 4).map((s, i) => <li key={i}>• {s}</li>)}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-slate-900 mb-1">Priority Improvements</div>
                <ul className="space-y-1">
                  {audit.contentAnalysis.improvementSuggestions.slice(0, 4).map((s, i) => <li key={i}>• {s}</li>)}
                </ul>
              </div>
            </div>
          ) : null}
        </section>

        {/* 5. Keyword Opportunities */}
        {audit.keywords.length > 0 ? (
          <section>
            <h3 className="text-base font-semibold text-slate-900 mb-1">5. Keyword Opportunities</h3>
            <p className="text-xs text-slate-500 mb-3">
              Estimated opportunity – requires external keyword data verification. No live Google search volumes are fabricated.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-t border-slate-200">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Keyword</th>
                    <th className="py-2 px-3 font-semibold">Intent</th>
                    <th className="py-2 px-3 font-semibold text-right">Relevance</th>
                    <th className="py-2 px-3 font-semibold">Content Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {audit.keywords.slice(0, 14).map((kw) => (
                    <tr key={kw.id}>
                      <td className="py-2 px-3 font-medium text-slate-900">{kw.keyword}</td>
                      <td className="py-2 px-3 text-slate-600">{kw.intent}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{kw.relevanceScore}/100</td>
                      <td className="py-2 px-3 text-slate-600">{kw.suggestedContentType}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {/* 6. Technical SEO Checklist */}
        <section>
          <h3 className="text-base font-semibold text-slate-900 mb-3">6. Technical SEO Checklist</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-t border-slate-200">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">Category</th>
                  <th className="py-2 px-3 font-semibold">Check</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 px-3 font-semibold">Observed Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audit.technicalChecks.map((chk) => {
                  const meta = getCheckStatusMeta(chk.status);
                  return (
                    <tr key={chk.id}>
                      <td className="py-2 px-3 text-slate-500">{chk.category}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{chk.name}</td>
                      <td className={`py-2 px-3 font-semibold whitespace-nowrap ${meta.text}`}>{meta.label}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{chk.valueSummary}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. AI Search Optimization */}
        {audit.aiSearchOptimization.customerQuestions.length > 0 ? (
          <section className="print-avoid-break">
            <h3 className="text-base font-semibold text-slate-900 mb-2">7. AI Search Optimization (GEO / AEO)</h3>
            <p className="text-sm text-slate-700 leading-relaxed mb-3">{audit.aiSearchOptimization.summary}</p>
            <div className="text-xs font-semibold text-slate-900 mb-2">10 Natural-Language Customer Questions</div>
            <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
              {audit.aiSearchOptimization.customerQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* 8. Digital Marketing Recommendations */}
        {audit.recommendations.length > 0 ? (
          <section>
            <h3 className="text-base font-semibold text-slate-900 mb-3">8. Digital Marketing Recommendations</h3>
            <div className="divide-y divide-slate-100 border-t border-slate-200">
              {audit.recommendations.map((rec) => (
                <div key={rec.id} className="py-3 print-avoid-break">
                  <div className="text-xs text-slate-500">
                    {rec.channel} · {rec.priority} Priority · {rec.timeline}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">{rec.title}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{rec.proposedAction}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* 9. 30-Day Action Plan */}
        {audit.thirtyDayPlan.length > 0 ? (
          <section className="print-avoid-break">
            <h3 className="text-base font-semibold text-slate-900 mb-3">9. 30-Day Action Plan</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              {audit.thirtyDayPlan.map((wk) => (
                <div key={wk.week} className="border-t border-slate-200 pt-3">
                  <div className="font-semibold text-slate-900 mb-1.5">{wk.week}: {wk.focus}</div>
                  <ul className="space-y-1 text-slate-600">
                    {wk.tasks.map((t) => (
                      <li key={t.id}>• {t.task} ({t.owner})</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <footer className="border-t border-slate-200 pt-5 text-xs text-slate-400 flex flex-col sm:flex-row justify-between gap-2">
          <span>{settings.reportFooterNote}</span>
          <span>Prepared by {settings.userName}</span>
        </footer>
      </article>
    </div>
  );
}
