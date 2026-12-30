import { useMemo, useState } from 'react';
import { Check, Copy, Download, Info, Layers, Loader2, Search, Sparkles } from 'lucide-react';
import type { AppPage, AuditRecord, KeywordCategory } from '../types/audit';
import { fetchKeywordContentIdeas } from '../lib/auditClient';
import { exportKeywordsCsv } from '../lib/exportUtils';
import { AiUnavailableNotice, DemoAuditBanner } from './ScorePrimitives';

interface KeywordResearchPageProps {
  audit: AuditRecord;
  onNavigate: (page: AppPage) => void;
  onRetryAudit: (url: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | KeywordCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'primary', label: 'Primary' },
  { id: 'secondary', label: 'Secondary' },
  { id: 'long_tail', label: 'Long-tail' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'informational', label: 'Informational' },
  { id: 'transactional', label: 'Transactional' },
  { id: 'local', label: 'Local SEO' },
];

export function KeywordResearchPage({
  audit,
  onNavigate,
  onRetryAudit,
}: KeywordResearchPageProps) {
  const [category, setCategory] = useState<'all' | KeywordCategory>('all');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'clusters'>('table');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);
  const [generatedIdeas, setGeneratedIdeas] = useState<
    Array<{ title: string; format: string; targetIntent: string; outline: string[] }>
  >([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return audit.keywords.filter((kw) => {
      const catMatch = category === 'all' || kw.category === category;
      const qMatch =
        !q ||
        kw.keyword.toLowerCase().includes(q) ||
        kw.intent.toLowerCase().includes(q) ||
        kw.suggestedContentType.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [audit.keywords, category, query]);

  const copyKeyword = (id: string, kw: string) => {
    navigator.clipboard?.writeText(kw).catch(() => undefined);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleGenerateIdeas = async () => {
    const selectedKeywords = filtered.slice(0, 8).map((k) => k.keyword);
    if (selectedKeywords.length === 0) return;
    setIdeasLoading(true);
    setIdeasError(null);
    try {
      const ideas = await fetchKeywordContentIdeas(
        selectedKeywords,
        `${audit.websiteName} (${audit.url}) — ${audit.executiveSummary.slice(0, 260)}`
      );
      setGeneratedIdeas(ideas);
    } catch (err) {
      setIdeasError(err instanceof Error ? err.message : 'Unable to generate content ideas.');
    } finally {
      setIdeasLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Keyword Research &amp; Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {audit.keywords.length} AI-generated keyword opportunities categorized by search intent for {audit.websiteName}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'table' ? 'clusters' : 'table')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            {viewMode === 'table' ? 'Create Keyword Clusters' : 'Show Keyword Table'}
          </button>
          <button
            type="button"
            onClick={handleGenerateIdeas}
            disabled={ideasLoading || filtered.length === 0}
            className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {ideasLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Generate Content Ideas
          </button>
          <button
            type="button"
            onClick={() => exportKeywordsCsv(audit)}
            disabled={audit.keywords.length === 0}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Mandatory honest metrics disclaimer */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>
          <strong>Estimated opportunity – requires external keyword data verification.</strong> Live Google search volumes, CPC, keyword difficulty, and ranking positions are not fabricated when no keyword provider is connected.
        </span>
      </div>

      {audit.aiStatus !== 'completed' ? (
        <AiUnavailableNotice message={audit.aiErrorMessage} onRetry={() => onRetryAudit(audit.url)} />
      ) : (
        <>
          {ideasError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {ideasError}
            </div>
          ) : null}

          {generatedIdeas.length > 0 ? (
            <section className="rounded-xl border border-blue-200 bg-blue-50/40 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">AI Content Ideas for Selected Keywords</h2>
                <button
                  type="button"
                  onClick={() => setGeneratedIdeas([])}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {generatedIdeas.map((idea, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="text-xs text-slate-500">
                      {idea.format} · {idea.targetIntent}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">{idea.title}</div>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">
                      {idea.outline.map((pt, j) => (
                        <li key={j}>• {pt}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {viewMode === 'clusters' ? (
            <div className="grid md:grid-cols-2 gap-5">
              {audit.keywordClusters.map((cluster, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="text-xs text-slate-500">
                    {cluster.intent} · {cluster.recommendedPageType}
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mt-1">{cluster.clusterName}</h2>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{cluster.primaryTheme}</p>
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
                    {cluster.keywords.map((kw, j) => (
                      <div key={j} className="flex items-center justify-between gap-2 text-xs text-slate-800">
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() => copyKeyword(`cl-${idx}-${j}`, kw)}
                          className="text-slate-400 hover:text-slate-900 cursor-pointer"
                          aria-label={`Copy ${kw}`}
                        >
                          {copiedId === `cl-${idx}-${j}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        category === cat.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full lg:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search keywords..."
                    aria-label="Search keywords"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[760px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Keyword</th>
                      <th className="px-4 py-3 font-semibold">Intent</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold text-right">Relevance</th>
                      <th className="px-4 py-3 font-semibold">Content Type</th>
                      <th className="px-4 py-3 font-semibold">Priority</th>
                      <th className="px-4 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((kw) => (
                      <tr key={kw.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-900">{kw.keyword}</td>
                        <td className="px-4 py-3 text-slate-600">{kw.intent}</td>
                        <td className="px-4 py-3 text-slate-500 capitalize">{kw.category.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {kw.relevanceScore}/100
                        </td>
                        <td className="px-4 py-3 text-slate-600">{kw.suggestedContentType}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{kw.priority}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => copyKeyword(kw.id, kw.keyword)}
                            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium cursor-pointer whitespace-nowrap"
                          >
                            {copiedId === kw.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                          No keywords match your filter.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
