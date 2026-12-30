import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import type { AppPage, AuditRecord, IssueSeverity } from '../types/audit';
import { getSeverityMeta } from '../lib/scores';
import { DemoAuditBanner, ScoreRing } from './ScorePrimitives';

interface SeoAnalysisPageProps {
  audit: AuditRecord;
  showMeasuredAiLabels: boolean;
  onNavigate: (page: AppPage) => void;
}

const SEVERITY_TABS: Array<{ id: 'all' | IssueSeverity; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'critical', label: 'Critical' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
  { id: 'passed', label: 'Passed' },
];

export function SeoAnalysisPage({ audit, showMeasuredAiLabels, onNavigate }: SeoAnalysisPageProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | IssueSeverity>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(audit.seoIssues[0]?.id ?? null);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return audit.seoIssues.filter((iss) => {
      const matchesSev = severityFilter === 'all' || iss.severity === severityFilter;
      const matchesQ =
        !q ||
        iss.title.toLowerCase().includes(q) ||
        iss.explanation.toLowerCase().includes(q) ||
        iss.recommendation.toLowerCase().includes(q);
      return matchesSev && matchesQ;
    });
  }, [audit.seoIssues, severityFilter, searchQuery]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: audit.seoIssues.length };
    for (const iss of audit.seoIssues) {
      map[iss.severity] = (map[iss.severity] || 0) + 1;
    }
    return map;
  }, [audit.seoIssues]);

  return (
    <div className="space-y-6">
      <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            SEO Audit &amp; On-Page Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Prioritized metadata, structure, linking, and relevance findings for{' '}
            <span className="font-mono text-xs text-slate-700">{audit.extracted.hostname}</span>.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shrink-0">
          <ScoreRing score={audit.scores.seo} size={52} strokeWidth={5} />
          <div>
            <div className="text-xs font-medium text-slate-500">SEO Score</div>
            <div className="text-sm font-semibold text-slate-900">Out of 100</div>
          </div>
        </div>
      </div>

      {/* On-Page SEO Signals Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">On-Page SEO Metadata &amp; Structure</h2>
        <div className="grid md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          <div className="border-b border-slate-100 pb-3">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Page Title Tag</span>
              <span className="font-mono tabular-nums">{audit.extracted.titleLength} chars</span>
            </div>
            <div className="text-slate-900 font-medium break-words">
              {audit.extracted.title || <span className="text-rose-700">Missing title tag</span>}
            </div>
          </div>

          <div className="border-b border-slate-100 pb-3">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Meta Description</span>
              <span className="font-mono tabular-nums">{audit.extracted.metaDescriptionLength} chars</span>
            </div>
            <div className="text-slate-700 break-words">
              {audit.extracted.metaDescription || <span className="text-rose-700 font-medium">Missing meta description</span>}
            </div>
          </div>

          <div className="border-b border-slate-100 pb-3">
            <div className="text-xs text-slate-500 mb-1">Canonical URL</div>
            <div className="font-mono text-xs text-slate-800 break-all">
              {audit.extracted.canonicalUrl || <span className="text-amber-700 font-sans">Not specified</span>}
            </div>
          </div>

          <div className="border-b border-slate-100 pb-3">
            <div className="text-xs text-slate-500 mb-1">Heading Structure</div>
            <div className="text-slate-900 font-mono text-xs tabular-nums">
              {audit.extracted.h1Count} H1 · {audit.extracted.h2Count} H2 · {audit.extracted.h3Count} H3 ·{' '}
              <span className="font-sans font-medium">
                {audit.extracted.headingHierarchyValid ? 'Valid hierarchy' : 'Needs hierarchy review'}
              </span>
            </div>
          </div>

          <div className="pb-1">
            <div className="text-xs text-slate-500 mb-1">Images &amp; Alt Text Coverage</div>
            <div className="text-slate-900 font-mono text-xs tabular-nums">
              {audit.extracted.images.total} total · {audit.extracted.images.missingAlt} missing alt ·{' '}
              {audit.extracted.images.withLazyLoading} lazy-loaded
            </div>
          </div>

          <div className="pb-1">
            <div className="text-xs text-slate-500 mb-1">Open Graph Tags Detected</div>
            <div className="text-slate-900 text-xs">
              {Object.keys(audit.extracted.openGraph).length > 0
                ? Object.keys(audit.extracted.openGraph).join(', ')
                : 'None detected'}
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {SEVERITY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSeverityFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                severityFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label} <span className="font-mono tabular-nums text-slate-400 ml-1">{counts[tab.id] || 0}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter SEO issues..."
            aria-label="Filter SEO issues"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Expandable Issue List */}
      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
        {filteredIssues.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No issues match the selected filter.
          </div>
        ) : (
          filteredIssues.map((issue) => {
            const meta = getSeverityMeta(issue.severity);
            const isOpen = expandedId === issue.id;
            return (
              <div key={issue.id} className="bg-white">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : issue.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-semibold ${meta.text}`}>{meta.label}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">Priority: {issue.priority}</span>
                      {showMeasuredAiLabels ? (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-slate-400">
                            {issue.source === 'measured' ? 'Measured' : 'AI Review'}
                          </span>
                        </>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-1">{issue.title}</h3>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {isOpen ? (
                  <div className="px-5 pb-5 pt-1 bg-slate-50/60 border-t border-slate-100 grid md:grid-cols-2 gap-4 text-xs leading-relaxed">
                    <div>
                      <div className="font-semibold text-slate-900 mb-1">Explanation</div>
                      <p className="text-slate-600">{issue.explanation}</p>
                      <div className="font-semibold text-slate-900 mt-3 mb-1">Why It Matters</div>
                      <p className="text-slate-600">{issue.whyItMatters}</p>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900 mb-1">Recommended Solution</div>
                      <p className="text-slate-800">{issue.recommendation}</p>
                      <div className="font-semibold text-slate-900 mt-3 mb-1">Affected Page</div>
                      <p className="font-mono text-slate-600 break-all">{issue.affectedPage}</p>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {/* Heading Outline Preview */}
      {audit.extracted.headings.length > 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Extracted Heading Outline</h2>
          <div className="space-y-1.5 text-xs">
            {audit.extracted.headings.slice(0, 20).map((h, idx) => (
              <div
                key={idx}
                className="flex items-baseline gap-3 py-1"
                style={{ paddingLeft: `${(h.level - 1) * 18}px` }}
              >
                <span className="font-mono font-semibold text-slate-400 shrink-0">H{h.level}</span>
                <span className={h.level === 1 ? 'font-semibold text-slate-900' : 'text-slate-700'}>
                  {h.text}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
