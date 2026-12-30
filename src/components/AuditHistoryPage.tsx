import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Trash2 } from 'lucide-react';
import type { AppPage, AppSettings, AuditRecord } from '../types/audit';
import { formatAuditDateTime, getScoreColors } from '../lib/scores';
import { exportAuditPdf } from '../lib/exportUtils';

interface AuditHistoryPageProps {
  history: AuditRecord[];
  activeAuditId: string | null;
  settings: AppSettings;
  onSelectAudit: (audit: AuditRecord) => void;
  onDeleteAudit: (auditId: string) => void;
  onNavigate: (page: AppPage) => void;
  onLoadDemo: () => void;
}

export function AuditHistoryPage({
  history,
  activeAuditId,
  settings,
  onSelectAudit,
  onDeleteAudit,
  onNavigate,
  onLoadDemo,
}: AuditHistoryPageProps) {
  const [search, setSearch] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter(
      (item) =>
        !q ||
        item.websiteName.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q)
    );
  }, [history, search]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedAudits = useMemo(
    () => compareIds.map((id) => history.find((h) => h.id === id)).filter(Boolean) as AuditRecord[],
    [compareIds, history]
  );

  const comparisonChartData = useMemo(() => {
    if (comparedAudits.length !== 2) return [];
    const [a, b] = comparedAudits;
    return [
      { metric: 'Overall', [a.websiteName]: a.scores.overall, [b.websiteName]: b.scores.overall },
      { metric: 'SEO', [a.websiteName]: a.scores.seo, [b.websiteName]: b.scores.seo },
      { metric: 'Content', [a.websiteName]: a.scores.content, [b.websiteName]: b.scores.content },
      { metric: 'Technical', [a.websiteName]: a.scores.technical, [b.websiteName]: b.scores.technical },
      { metric: 'AI Search', [a.websiteName]: a.scores.aiSearch, [b.websiteName]: b.scores.aiSearch },
      { metric: 'Perf.', [a.websiteName]: a.scores.performance, [b.websiteName]: b.scores.performance },
    ];
  }, [comparedAudits]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Audit History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Reopen past audits, download PDF reports, or select two records to compare scores side by side.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('new-audit')}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 cursor-pointer whitespace-nowrap self-start sm:self-center"
        >
          New Audit
        </button>
      </div>

      {/* Side-by-side Comparison */}
      {comparedAudits.length === 2 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Score Comparison</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {comparedAudits[0].websiteName} vs. {comparedAudits[1].websiteName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Clear comparison
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey={comparedAudits[0].websiteName} fill="#0f172a" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey={comparedAudits[1].websiteName} fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      ) : history.length >= 2 ? (
        <div className="text-xs text-slate-500">
          Tip: Check any two audits below to compare their scores side by side.
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search saved audits by domain or URL..."
          aria-label="Search audit history"
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 w-full sm:w-80"
        />
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {filtered.length} saved audit{filtered.length === 1 ? '' : 's'} (stored locally)
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-slate-900">No Audit Records Found</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Run a website audit to store results here for future review and side-by-side comparison.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('new-audit')}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
            >
              Run Website Audit
            </button>
            <button
              type="button"
              onClick={onLoadDemo}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer"
            >
              Load Demo Sample
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold w-10">Cmp</th>
                <th className="px-4 py-3 font-semibold">Website</th>
                <th className="px-4 py-3 font-semibold">Audit Date</th>
                <th className="px-4 py-3 font-semibold text-right">Overall</th>
                <th className="px-4 py-3 font-semibold text-right">SEO</th>
                <th className="px-4 py-3 font-semibold text-right">Content</th>
                <th className="px-4 py-3 font-semibold text-right">Tech</th>
                <th className="px-4 py-3 font-semibold text-right">AI Search</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const isSelected = activeAuditId === item.id;
                const isChecked = compareIds.includes(item.id);
                return (
                  <tr key={item.id} className={isSelected ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCompare(item.id)}
                        aria-label={`Select ${item.websiteName} for comparison`}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 min-w-[200px]">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAudit(item);
                          onNavigate('results');
                        }}
                        className="font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer block"
                      >
                        {item.websiteName}
                        {item.isDemo ? <span className="ml-1.5 text-[11px] font-medium text-amber-700">(Demo)</span> : null}
                      </button>
                      <div className="font-mono text-[11px] text-slate-500 truncate max-w-[240px]">
                        {item.url}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatAuditDateTime(item.auditedAt)}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${getScoreColors(item.scores.overall).text}`}>
                      {item.scores.overall}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{item.scores.seo}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{item.scores.content}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{item.scores.technical}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{item.scores.aiSearch}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectAudit(item);
                            onNavigate('results');
                          }}
                          className="text-blue-700 hover:text-blue-900 font-semibold cursor-pointer"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => exportAuditPdf(item, settings)}
                          className="text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                          aria-label={`Download PDF for ${item.websiteName}`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                        {confirmDeleteId === item.id ? (
                          <span className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAudit(item.id);
                                setCompareIds((prev) => prev.filter((x) => x !== item.id));
                                setConfirmDeleteId(null);
                              }}
                              className="text-rose-700 font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-slate-500 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="text-slate-400 hover:text-rose-700 cursor-pointer"
                            aria-label={`Delete ${item.websiteName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
