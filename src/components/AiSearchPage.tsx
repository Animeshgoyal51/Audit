import { useState } from 'react';
import { Check, Copy, Info } from 'lucide-react';
import type { AppPage, AuditRecord } from '../types/audit';
import { AiUnavailableNotice, DemoAuditBanner, ScoreRing } from './ScorePrimitives';

interface AiSearchPageProps {
  audit: AuditRecord;
  onNavigate: (page: AppPage) => void;
  onRetryAudit: (url: string) => void;
}

const SIGNAL_STYLES: Record<string, { label: string; text: string }> = {
  strong: { label: 'Strong', text: 'text-emerald-700' },
  partial: { label: 'Partial', text: 'text-amber-700' },
  missing: { label: 'Missing', text: 'text-rose-700' },
  not_verifiable: { label: 'Not Verifiable', text: 'text-slate-500' },
};

export function AiSearchPage({ audit, onNavigate, onRetryAudit }: AiSearchPageProps) {
  const geo = audit.aiSearchOptimization;
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopyQuestion = (idx: number, q: string) => {
    navigator.clipboard?.writeText(q).catch(() => undefined);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="space-y-6">
      <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            AI Search Optimization (GEO / AEO)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Evaluates how effectively your website content is structured for AI-powered search and answer engines.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-slate-900 text-white rounded-xl px-5 py-3 shrink-0">
          <div className="font-mono text-2xl font-semibold tabular-nums">
            {geo.aiSearchReadinessScore}
            <span className="text-sm text-slate-400 font-normal"> / 100</span>
          </div>
          <div className="text-xs text-slate-300 leading-tight">
            AI Search<br />Readiness
          </div>
        </div>
      </div>

      {/* Mandatory disclaimer */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>{geo.monitoringDisclaimer}</span>
      </div>

      {audit.aiStatus !== 'completed' ? (
        <AiUnavailableNotice message={audit.aiErrorMessage} onRetry={() => onRetryAudit(audit.url)} />
      ) : (
        <>
          {/* Summary + Ring */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center gap-6">
            <ScoreRing score={geo.aiSearchReadinessScore} size={82} strokeWidth={7} label="/ 100" />
            <div className="flex-1">
              <h2 className="text-base font-semibold text-slate-900">Readiness Assessment</h2>
              <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{geo.summary}</p>
            </div>
          </section>

          {/* Platform Guidance */}
          <section>
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Platform Usability Guidance
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {geo.platformGuidance.map((p) => (
                <div key={p.platform} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{p.platform}</div>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{p.readinessNote}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 text-xs">
                    <div className="font-semibold text-blue-700 mb-0.5">Priority action</div>
                    <div className="text-slate-700 leading-relaxed">{p.keyAction}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Standout Feature: 10 Natural-Language Customer Questions */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-900">
                10 Natural-Language Customer Questions for AI Search
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Questions potential buyers may ask AI assistants when evaluating your products or services
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-x-8 divide-y md:divide-y-0 divide-slate-100">
              {geo.customerQuestions.map((q, idx) => (
                <div
                  key={idx}
                  className="py-3 border-b border-slate-100 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums mt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <p className="text-sm text-slate-800 leading-relaxed">{q}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyQuestion(idx, q)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 shrink-0 cursor-pointer"
                    aria-label="Copy customer question"
                  >
                    {copiedIdx === idx ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* GEO Signal Checklist */}
          {geo.signalChecklist.length > 0 ? (
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">Answer-Engine Signal Audit</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {geo.signalChecklist.map((sig, idx) => {
                  const st = SIGNAL_STYLES[sig.status] || SIGNAL_STYLES.not_verifiable;
                  return (
                    <div key={idx} className="px-6 py-3.5 grid sm:grid-cols-12 gap-2 items-center text-xs">
                      <div className="sm:col-span-4 font-semibold text-slate-900">{sig.signal}</div>
                      <div className={`sm:col-span-2 font-semibold ${st.text}`}>{st.label}</div>
                      <div className="sm:col-span-6 text-slate-600 leading-relaxed">{sig.note}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Strengths & Missing Opportunities */}
          <div className="grid md:grid-cols-2 gap-5">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-emerald-800 mb-3">Current Strengths</h3>
              <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
                {geo.strengths.map((item, i) => (
                  <li key={i} className="pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-amber-800 mb-3">Missing Opportunities</h3>
              <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
                {geo.missingOpportunities.map((item, i) => (
                  <li key={i} className="pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Recommended Schema & FAQ Opportunities */}
          <div className="grid lg:grid-cols-2 gap-5">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">Recommended Schema Types</h3>
              <div className="divide-y divide-slate-100">
                {geo.recommendedSchemaTypes.map((sc, i) => (
                  <div key={i} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-mono font-semibold text-slate-900">{sc.schemaType}</span>
                      <span className="text-xs text-slate-500">{sc.priority} Priority</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{sc.reason}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">FAQ Opportunities</h3>
              <div className="divide-y divide-slate-100">
                {geo.faqOpportunities.map((faq, i) => (
                  <div key={i} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-sm font-semibold text-slate-900">{faq.question}</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{faq.suggestedAnswerOutline}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Entity & Content Restructuring */}
          <div className="grid md:grid-cols-2 gap-5">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Entity Optimization</h3>
              <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                {geo.entityOptimization.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Content Restructuring &amp; Conversational Queries</h3>
              <ul className="space-y-2 text-xs text-slate-700 leading-relaxed mb-4">
                {geo.contentRestructuring.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
              {geo.conversationalQueries.length > 0 ? (
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-[11px] font-semibold text-slate-500 mb-2">Target Conversational Queries</div>
                  <div className="space-y-1 text-xs text-slate-600">
                    {geo.conversationalQueries.map((cq, i) => (
                      <div key={i}>“{cq}”</div>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
