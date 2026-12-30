import { useMemo, useState } from 'react';
import { CheckSquare, Square } from 'lucide-react';
import type {
  AppPage,
  AuditRecord,
  RecommendationChannel,
  RecommendationHorizon,
} from '../types/audit';
import { AiUnavailableNotice, DemoAuditBanner } from './ScorePrimitives';

interface RecommendationsPageProps {
  audit: AuditRecord;
  onToggleTask: (taskId: string) => void;
  onNavigate: (page: AppPage) => void;
  onRetryAudit: (url: string) => void;
}

const HORIZONS: Array<{ id: 'all' | RecommendationHorizon; label: string }> = [
  { id: 'all', label: 'All Timelines' },
  { id: 'quick_wins', label: 'Quick Wins' },
  { id: 'medium_term', label: 'Medium-Term' },
  { id: 'long_term', label: 'Long-Term' },
];

const CHANNELS: Array<'All' | RecommendationChannel> = [
  'All',
  'SEO',
  'Content Marketing',
  'Social Media',
  'Conversion Optimization',
  'Brand Positioning',
  'Local SEO',
  'AI Search Optimization',
];

export function RecommendationsPage({
  audit,
  onToggleTask,
  onNavigate,
  onRetryAudit,
}: RecommendationsPageProps) {
  const [horizon, setHorizon] = useState<'all' | RecommendationHorizon>('all');
  const [channel, setChannel] = useState<'All' | RecommendationChannel>('All');

  const filtered = useMemo(() => {
    return audit.recommendations.filter((rec) => {
      const hOk = horizon === 'all' || rec.horizon === horizon;
      const cOk = channel === 'All' || rec.channel === channel;
      return hOk && cOk;
    });
  }, [audit.recommendations, horizon, channel]);

  const totalTasks = audit.thirtyDayPlan.reduce((acc, w) => acc + w.tasks.length, 0);
  const completedTasks = audit.thirtyDayPlan.reduce(
    (acc, w) => acc + w.tasks.filter((t) => audit.completedTaskIds.includes(t.id)).length,
    0
  );

  return (
    <div className="space-y-6">
      <DemoAuditBanner audit={audit} onRunLive={() => onNavigate('new-audit')} />

      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Digital Marketing Recommendations &amp; 30-Day Plan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Prioritized initiatives across SEO, content, conversion, local search, brand positioning, and AI answer engines.
        </p>
      </div>

      {audit.aiStatus !== 'completed' ? (
        <AiUnavailableNotice message={audit.aiErrorMessage} onRetry={() => onRetryAudit(audit.url)} />
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              {HORIZONS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHorizon(h.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    horizon === h.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>

            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as 'All' | RecommendationChannel)}
              aria-label="Filter by marketing channel"
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 w-full sm:w-56"
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Channels' : c}
                </option>
              ))}
            </select>
          </div>

          {/* Recommendations List */}
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((rec) => (
              <div key={rec.id} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">
                      {rec.horizon === 'quick_wins'
                        ? 'Quick Win'
                        : rec.horizon === 'medium_term'
                        ? 'Medium-Term'
                        : 'Long-Term'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.channel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.timeline}</span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mt-1.5">{rec.title}</h2>

                  <div className="mt-3 space-y-2 text-xs leading-relaxed">
                    <div>
                      <span className="font-semibold text-slate-700">Problem: </span>
                      <span className="text-slate-600">{rec.currentProblem}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Action: </span>
                      <span className="text-slate-800">{rec.proposedAction}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Expected benefit: </span>
                      <span className="text-slate-600">{rec.expectedBenefit}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Priority: <strong className="text-slate-900">{rec.priority}</strong></span>
                  <span>Difficulty: <strong className="text-slate-900">{rec.difficulty}</strong></span>
                </div>
              </div>
            ))}
            {filtered.length === 0 ? (
              <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No recommendations match your selected timeline and channel.
              </div>
            ) : null}
          </div>

          {/* 30-Day Action Plan */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Prioritized 30-Day Action Plan</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Check off completed items as your team executes the roadmap
                </p>
              </div>
              <div className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                {completedTasks} / {totalTasks} completed
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: totalTasks > 0 ? `${Math.round((completedTasks / totalTasks) * 100)}%` : '0%' }}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-5 pt-2">
              {audit.thirtyDayPlan.map((wk) => (
                <div key={wk.week} className="border-t border-slate-200 pt-4">
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">{wk.week}: {wk.focus}</h3>
                  </div>
                  <div className="space-y-2.5">
                    {wk.tasks.map((task) => {
                      const checked = audit.completedTaskIds.includes(task.id);
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className="w-full flex items-start gap-2.5 text-left group cursor-pointer"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300 group-hover:text-blue-500 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-xs leading-relaxed ${
                                checked ? 'line-through text-slate-400' : 'text-slate-800'
                              }`}
                            >
                              {task.task}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {task.owner} · {task.impact} impact
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
