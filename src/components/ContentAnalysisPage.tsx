import { useState } from 'react';
import { Check, Copy, Info } from 'lucide-react';
import type { AppPage, AuditRecord } from '../types/audit';
import { AiUnavailableNotice, DemoAuditBanner, ScoreRing } from './ScorePrimitives';

interface ContentAnalysisPageProps {
  audit: AuditRecord;
  onNavigate: (page: AppPage) => void;
  onRetryAudit: (url: string) => void;
}

export function ContentAnalysisPage({
  audit,
  onNavigate,
  onRetryAudit,
}: ContentAnalysisPageProps) {
  const ca = audit.contentAnalysis;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="space-y-6">
      <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Content Quality &amp; Copy Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            AI evaluation of readability, intent alignment, messaging, CTA strength, and practical rewrite ideas.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shrink-0">
          <ScoreRing score={ca.aiContentScore} size={52} strokeWidth={5} />
          <div>
            <div className="text-xs font-medium text-slate-500">Content Score</div>
            <div className="text-sm font-semibold text-slate-900">{ca.readabilityLevel.split('(')[0].trim()}</div>
          </div>
        </div>
      </div>

      {audit.aiStatus !== 'completed' ? (
        <AiUnavailableNotice message={audit.aiErrorMessage} onRetry={() => onRetryAudit(audit.url)} />
      ) : (
        <>
          {/* Assessment Matrix */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 grid md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Readability Assessment</h2>
              <div className="text-sm font-semibold text-slate-900 mt-1">{ca.readabilityLevel}</div>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{ca.readabilityAssessment}</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">User Intent Alignment</h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{ca.userIntentAlignment}</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Brand Messaging</h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{ca.brandMessagingAssessment}</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">CTA Effectiveness</h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{ca.ctaEffectiveness}</p>
            </div>
          </section>

          {/* Honesty disclaimer for plagiarism */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>{ca.originalitySignalNote}</span>
          </div>

          {/* Strengths / Weaknesses */}
          <div className="grid md:grid-cols-2 gap-5">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-semibold text-emerald-800 mb-3">Content Strengths</h2>
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {ca.strengths.map((item, i) => (
                  <li key={i} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-semibold text-amber-800 mb-3">Content Weaknesses &amp; Gaps</h2>
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {ca.weaknesses.map((item, i) => (
                  <li key={i} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Practical Copy Rewrite Examples */}
          {ca.copyExamples.length > 0 ? (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Practical Copy Rewrite Examples</h2>
                <p className="text-xs text-slate-500 mt-0.5">Ready-to-use copy suggestions based on your actual page positioning</p>
              </div>
              <div className="divide-y divide-slate-100">
                {ca.copyExamples.map((ex, i) => (
                  <div key={i} className="py-4 first:pt-0 last:pb-0 grid lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-4">
                      <div className="text-sm font-semibold text-slate-900">{ex.area}</div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{ex.currentIssue}</p>
                    </div>
                    <div className="lg:col-span-8">
                      <div className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
                        <p className="text-sm text-slate-900 leading-relaxed">{ex.suggestedCopy}</p>
                        <button
                          type="button"
                          onClick={() => handleCopy(`ex-${i}`, ex.suggestedCopy)}
                          className="p-1.5 rounded-md text-slate-500 hover:bg-white hover:text-slate-900 shrink-0 cursor-pointer"
                          aria-label="Copy suggested text"
                        >
                          {copiedKey === `ex-${i}` ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 mt-2">Why this works: {ex.rationale}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Headlines, CTAs, Missing Sections */}
          <div className="grid lg:grid-cols-3 gap-5">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Better Headlines</h3>
              <ul className="space-y-2.5">
                {ca.betterHeadlines.map((h, i) => (
                  <li key={i} className="flex items-start justify-between gap-2 text-xs text-slate-700 pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <span className="leading-relaxed">{h}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`hl-${i}`, h)}
                      className="text-slate-400 hover:text-slate-900 shrink-0 cursor-pointer"
                      aria-label="Copy headline"
                    >
                      {copiedKey === `hl-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Improved CTA Copy</h3>
              <ul className="space-y-2.5">
                {ca.improvedCtaCopy.map((c, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 text-xs font-medium text-slate-800 pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <span>{c}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`cta-${i}`, c)}
                      className="text-slate-400 hover:text-slate-900 shrink-0 cursor-pointer"
                      aria-label="Copy CTA"
                    >
                      {copiedKey === `cta-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Missing Content Sections</h3>
              <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                {ca.missingContentSections.map((s, i) => (
                  <li key={i} className="pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Blog Topics & Landing Page Ideas */}
          <div className="grid md:grid-cols-2 gap-5">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Blog Topic Suggestions</h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {ca.blogTopicSuggestions.map((topic, i) => (
                  <li key={i} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {topic}
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Landing Page Ideas</h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {ca.landingPageIdeas.map((idea, i) => (
                  <li key={i} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {idea}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
