import { useState, type FormEvent } from 'react';
import { Check, Trash2 } from 'lucide-react';
import type { AppSettings } from '../types/audit';

interface SettingsPageProps {
  settings: AppSettings;
  historyCount: number;
  onSaveSettings: (settings: AppSettings) => void;
  onClearHistory: () => void;
}

export function SettingsPage({
  settings,
  historyCount,
  onSaveSettings,
  onClearHistory,
}: SettingsPageProps) {
  const [form, setForm] = useState<AppSettings>({ ...settings });
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Settings &amp; Report Branding
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Customize your profile, white-label PDF report details, and local workspace storage.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="userName" className="block text-xs font-semibold text-slate-700 mb-1.5">
              User Name
            </label>
            <input
              id="userName"
              type="text"
              value={form.userName}
              onChange={(e) => setForm({ ...form, userName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="userRole" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Role / Title
            </label>
            <input
              id="userRole"
              type="text"
              value={form.userRole}
              onChange={(e) => setForm({ ...form, userRole: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="agencyName" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Agency / Brand Name on PDF Cover
            </label>
            <input
              id="agencyName"
              type="text"
              value={form.agencyName}
              onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="defaultRegion" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Target Market
            </label>
            <input
              id="defaultRegion"
              type="text"
              value={form.defaultRegion}
              onChange={(e) => setForm({ ...form, defaultRegion: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reportFooterNote" className="block text-xs font-semibold text-slate-700 mb-1.5">
            PDF &amp; Print Report Footer Note
          </label>
          <textarea
            id="reportFooterNote"
            rows={2}
            value={form.reportFooterNote}
            onChange={(e) => setForm({ ...form, reportFooterNote: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.showMeasuredAiLabels}
            onChange={(e) => setForm({ ...form, showMeasuredAiLabels: e.target.checked })}
            className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          <div>
            <div className="text-sm font-medium text-slate-900">Show Measured vs. AI Insight Labels</div>
            <div className="text-xs text-slate-500">
              Clearly distinguishes directly observed HTML/server checks from AI-generated recommendations across cards and issue lists.
            </div>
          </div>
        </label>

        <div className="pt-2 flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Save Preferences
          </button>
          {savedNotice ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check className="w-4 h-4" />
              Saved
            </span>
          ) : null}
        </div>
      </form>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Local Audit Storage</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Currently storing <strong className="font-mono tabular-nums">{historyCount}</strong> audit record(s) in your browser's local storage via a modular repository interface ready for database integration.
        </p>
        {confirmClear ? (
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setConfirmClear(false);
              }}
              className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
            >
              Confirm Clear All
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={historyCount === 0}
            onClick={() => setConfirmClear(true)}
            className="px-4 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Saved Audit History
          </button>
        )}
      </section>
    </div>
  );
}
