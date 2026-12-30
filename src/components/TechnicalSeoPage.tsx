import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { AppPage, AuditRecord, CheckCategory, TechnicalCheckStatus } from '../types/audit';
import { getCheckStatusMeta } from '../lib/scores';
import { DemoAuditBanner, ScoreRing } from './ScorePrimitives';

interface TechnicalSeoPageProps {
  audit: AuditRecord;
  onNavigate: (page: AppPage) => void;
}

const CATEGORIES: Array<'All' | CheckCategory> = [
  'All',
  'Accessibility',
  'Metadata',
  'Indexability',
  'Structure',
  'Mobile',
  'Structured Data',
  'Performance',
];

const STATUS_FILTERS: Array<{ id: 'all' | TechnicalCheckStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'passed', label: 'Passed' },
  { id: 'failed', label: 'Failed' },
  { id: 'needs_review', label: 'Needs Review' },
  { id: 'not_tested', label: 'Not Tested' },
];

export function TechnicalSeoPage({ audit, onNavigate }: TechnicalSeoPageProps) {
  const [category, setCategory] = useState<'All' | CheckCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | TechnicalCheckStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return audit.technicalChecks.filter((chk) => {
      const catOk = category === 'All' || chk.category === category;
      const stOk = statusFilter === 'all' || chk.status === statusFilter;
      return catOk && stOk;
    });
  }, [audit.technicalChecks, category, statusFilter]);

  const counts = useMemo(() => {
    return {
      passed: audit.technicalChecks.filter((c) => c.status === 'passed').length,
      failed: audit.technicalChecks.filter((c) => c.status === 'failed').length,
      needs_review: audit.technicalChecks.filter((c) => c.status === 'needs_review').length,
      not_tested: audit.technicalChecks.filter((c) => c.status === 'not_tested').length,
    };
  }, [audit.technicalChecks]);

  return (
    <div className="space-y-6">
      <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Technical SEO Checklist
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Interactive verification across accessibility, metadata, indexability, structure, mobile, schema, and delivery performance.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <ScoreRing score={audit.scores.technical} size={48} strokeWidth={5} />
            <div>
              <div className="text-[11px] text-slate-500">Technical</div>
              <div className="text-xs font-semibold text-slate-900">Score</div>
            </div>
          </div>
          <div className="w-px h-8 bg-slate-200" />
          <div className="flex items-center gap-2.5">
            <ScoreRing score={audit.scores.performance} size={48} strokeWidth={5} />
            <div>
              <div className="text-[11px] text-slate-500">Perf. Hints</div>
              <div className="text-xs font-semibold text-slate-900">Score</div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Passed', count: counts.passed, color: 'text-emerald-700' },
          { label: 'Failed', count: counts.failed, color: 'text-rose-700' },
          { label: 'Needs Review', count: counts.needs_review, color: 'text-amber-700' },
          { label: 'Not Tested', count: counts.not_tested, color: 'text-slate-600' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className={`font-mono text-2xl font-semibold tabular-nums ${item.color}`}>
              {item.count}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{item.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit max-w-full overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                category === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="text-slate-500 font-medium">Status:</span>
          {STATUS_FILTERS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`font-medium transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st.id
                  ? 'text-blue-700 underline underline-offset-4'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Checklist Table */}
      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
        {filtered.map((chk) => {
          const meta = getCheckStatusMeta(chk.status);
          const isOpen = expandedId === chk.id;
          return (
            <div key={chk.id}>
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : chk.id)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1 grid sm:grid-cols-12 gap-2 items-center">
                  <div className="sm:col-span-5">
                    <div className="text-sm font-medium text-slate-900">{chk.name}</div>
                    <div className="text-[11px] text-slate-400">{chk.category}</div>
                  </div>
                  <div className="sm:col-span-4 text-xs font-mono text-slate-600 truncate">
                    {chk.valueSummary}
                  </div>
                  <div className="sm:col-span-3 sm:text-right">
                    <span className={`text-xs font-semibold ${meta.text}`}>
                      {meta.label}
                    </span>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen ? (
                <div className="px-5 pb-4 pt-2 bg-slate-50/60 border-t border-slate-100 grid md:grid-cols-2 gap-4 text-xs leading-relaxed">
                  <div>
                    <div className="font-semibold text-slate-900 mb-1">Finding Details</div>
                    <p className="text-slate-600">{chk.explanation}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 mb-1">Suggested Fix</div>
                    <p className="text-slate-800">{chk.suggestedFix}</p>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No checks match the current category and status filter.
          </div>
        ) : null}
      </div>

      {/* Robots.txt & Sitemap Inspector */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-2">robots.txt Details</h2>
          <div className="text-xs text-slate-600 space-y-1.5">
            <div>Status: <span className="font-semibold text-slate-900 capitalize">{audit.extracted.robotsTxt.status}</span></div>
            <div className="font-mono text-[11px] break-all">{audit.extracted.robotsTxt.url}</div>
            <div>Sitemap directive: {audit.extracted.robotsTxt.hasSitemapDirective ? 'Yes' : 'No'}</div>
            <div>Blocks all crawlers: {audit.extracted.robotsTxt.blocksAllCrawlers ? 'Yes (Critical)' : 'No'}</div>
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-2">XML Sitemap Details</h2>
          <div className="text-xs text-slate-600 space-y-1.5">
            <div>Status: <span className="font-semibold text-slate-900 capitalize">{audit.extracted.sitemapXml.status}</span></div>
            <div className="font-mono text-[11px] break-all">{audit.extracted.sitemapXml.url}</div>
            <div>Estimated URL entries: <span className="font-mono tabular-nums">{audit.extracted.sitemapXml.urlCountEstimate}</span></div>
          </div>
        </section>
      </div>
    </div>
  );
}
