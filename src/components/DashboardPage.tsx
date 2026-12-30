import { useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { AppPage, AuditRecord } from '../types/audit';
import { formatAuditDate, getScoreColors, getSeverityMeta, validateClientUrl } from '../lib/scores';
import { DemoAuditBanner, ScoreCard } from './ScorePrimitives';

interface DashboardPageProps {
  activeAudit: AuditRecord | null;
  history: AuditRecord[];
  showMeasuredAiLabels: boolean;
  onStartAudit: (url: string) => void;
  onLoadDemo: () => void;
  onSelectAudit: (audit: AuditRecord) => void;
  onNavigate: (page: AppPage) => void;
}

export function DashboardPage({
  activeAudit,
  history,
  showMeasuredAiLabels,
  onStartAudit,
  onLoadDemo,
  onSelectAudit,
  onNavigate,
}: DashboardPageProps) {
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateClientUrl(urlInput);
    if (!res.valid) {
      setError(res.error || 'Please enter a valid website URL.');
      return;
    }
    setError(null);
    onStartAudit(res.normalized);
  };

  const scoreDistributionData = activeAudit
    ? [
        { name: 'SEO', score: activeAudit.scores.seo },
        { name: 'Content', score: activeAudit.scores.content },
        { name: 'Technical', score: activeAudit.scores.technical },
        { name: 'AI Search', score: activeAudit.scores.aiSearch },
        { name: 'Perf.', score: activeAudit.scores.performance },
      ]
    : [];

  const severityCounts = activeAudit
    ? [
        {
          name: 'Critical',
          count: activeAudit.seoIssues.filter((i) => i.severity === 'critical').length,
          color: '#dc2626',
        },
        {
          name: 'High',
          count: activeAudit.seoIssues.filter((i) => i.severity === 'high').length,
          color: '#ea580c',
        },
        {
          name: 'Medium',
          count: activeAudit.seoIssues.filter((i) => i.severity === 'medium').length,
          color: '#d97706',
        },
        {
          name: 'Low',
          count: activeAudit.seoIssues.filter((i) => i.severity === 'low').length,
          color: '#2563eb',
        },
        {
          name: 'Passed',
          count: activeAudit.seoIssues.filter((i) => i.severity === 'passed').length,
          color: '#059669',
        },
      ]
    : [];

  const topRecommendations = activeAudit ? activeAudit.recommendations.slice(0, 4) : [];

  return (
    <div className="space-y-6">
      {/* Welcome & URL Audit Runner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:p-8">
        <div className="max-w-3xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Your Website's Digital Growth Starts Here.
          </h1>
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter your website URL (https://example.com)"
              aria-label="Website URL to audit"
              className="flex-1 min-w-0 px-4 py-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Run Free Website Audit
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
          {error ? (
            <p className="mt-2 text-xs font-medium text-rose-700">{error}</p>
          ) : (
            <p className="mt-3 text-xs sm:text-sm text-slate-500 leading-relaxed">
              We fetch publicly accessible HTML, robots.txt, and XML sitemaps to score technical and on-page signals, then run AI analysis for content quality, keyword opportunities, GEO/AEO readiness, and a 30-day growth plan.
            </p>
          )}
          {!activeAudit ? (
            <button
              type="button"
              onClick={onLoadDemo}
              className="mt-4 text-xs font-semibold text-blue-700 hover:text-blue-800 underline underline-offset-4 cursor-pointer"
            >
              Or explore a clearly labeled demo sample audit first
            </button>
          ) : null}
        </div>
      </section>

      {activeAudit ? (
        <>
          <DemoAuditBanner audit={activeAudit} onRunLive={() => onNavigate('new-audit')} />

          {/* Active website header strip */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
            <div className="min-w-0">
              <div className="text-xs text-slate-500">
                {activeAudit.isDemo ? 'Demo Sample Report' : 'Latest Active Audit'} · {formatAuditDate(activeAudit.auditedAt)}
              </div>
              <h2 className="text-xl font-bold text-slate-900 truncate mt-0.5">
                {activeAudit.websiteName}
              </h2>
              <div className="text-xs font-mono text-slate-500 truncate">{activeAudit.url}</div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('results')}
                className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Full Audit Results
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Export PDF / CSV
              </button>
            </div>
          </div>

          {/* 6 Score Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <ScoreCard
              title="Overall Website Health Score"
              score={activeAudit.scores.overall}
              explanation={activeAudit.scoreExplanations.overall}
              source="hybrid"
              showSourceLabel={showMeasuredAiLabels}
              highlight
              onClick={() => onNavigate('results')}
            />
            <ScoreCard
              title="SEO Score"
              score={activeAudit.scores.seo}
              explanation={activeAudit.scoreExplanations.seo}
              source={activeAudit.aiStatus === 'completed' ? 'hybrid' : 'measured'}
              showSourceLabel={showMeasuredAiLabels}
              onClick={() => onNavigate('seo')}
            />
            <ScoreCard
              title="Content Score"
              score={activeAudit.scores.content}
              explanation={activeAudit.scoreExplanations.content}
              source="ai"
              showSourceLabel={showMeasuredAiLabels}
              onClick={() => onNavigate('content')}
            />
            <ScoreCard
              title="Technical SEO Score"
              score={activeAudit.scores.technical}
              explanation={activeAudit.scoreExplanations.technical}
              source="measured"
              showSourceLabel={showMeasuredAiLabels}
              onClick={() => onNavigate('technical')}
            />
            <ScoreCard
              title="AI Search Readiness Score"
              score={activeAudit.scores.aiSearch}
              explanation={activeAudit.scoreExplanations.aiSearch}
              source="ai"
              showSourceLabel={showMeasuredAiLabels}
              onClick={() => onNavigate('ai-search')}
            />
            <ScoreCard
              title="Performance Score"
              score={activeAudit.scores.performance}
              explanation={activeAudit.scoreExplanations.performance}
              source="measured"
              showSourceLabel={showMeasuredAiLabels}
              onClick={() => onNavigate('technical')}
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">SEO Score Distribution</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Scores out of 100 across audit dimensions</p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreDistributionData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {scoreDistributionData.map((entry) => (
                        <Cell key={entry.name} fill={getScoreColors(entry.score).stroke} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Issues by Severity</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Breakdown of measured and AI-identified findings</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('seo')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Inspect all
                </button>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={severityCounts} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} width={64} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={26}>
                      {severityCounts.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Split: Top Priority Recommendations & Recent History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-900">Top Priority Recommendations</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('recommendations')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  View 30-day plan
                </button>
              </div>
              {topRecommendations.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {topRecommendations.map((rec) => (
                    <div key={rec.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900">{rec.title}</div>
                          <div className="text-xs text-slate-500 mt-1">
                            {rec.channel} · {rec.priority} Priority · {rec.timeline}
                          </div>
                        </div>
                        <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
                          {rec.difficulty}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{rec.proposedAction}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4">
                  AI strategic recommendations were unavailable for this run. Review measured technical findings under SEO Analysis or Technical SEO.
                </p>
              )}
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-900">Recent Audit History</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Manage history
                </button>
              </div>
              {history.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {history.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectAudit(item);
                        onNavigate('results');
                      }}
                      className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {item.websiteName}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 truncate">
                          {item.isDemo ? 'Demo · ' : ''}
                          {formatAuditDate(item.auditedAt)} · {item.scores.seo} SEO
                        </div>
                      </div>
                      <div className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${getScoreColors(item.scores.overall).text}`}>
                        {item.scores.overall}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4">
                  Saved audits will appear here automatically.
                </p>
              )}
            </div>
          </div>

          {/* Quick Critical/High preview */}
          {activeAudit.seoIssues.some((i) => i.severity === 'critical' || i.severity === 'high') ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Immediate Attention Issues</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('seo')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Open SEO Analysis
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeAudit.seoIssues
                  .filter((i) => i.severity === 'critical' || i.severity === 'high')
                  .slice(0, 4)
                  .map((iss) => {
                    const meta = getSeverityMeta(iss.severity);
                    return (
                      <div key={iss.id} className="border-t border-slate-100 pt-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className={`font-semibold ${meta.text}`}>{meta.label}</span>
                          <span className="text-slate-400">{iss.source === 'measured' ? 'Measured' : 'AI Review'}</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900 mt-1">{iss.title}</div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{iss.recommendation}</p>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No Website Audited Yet</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            Enter a publicly accessible URL above to generate real technical checks and AI-powered insights. We never display fabricated results as real audits.
          </p>
        </div>
      )}
    </div>
  );
}
