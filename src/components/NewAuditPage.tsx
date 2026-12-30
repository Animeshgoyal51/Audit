import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { validateClientUrl } from '../lib/scores';

interface NewAuditPageProps {
  onStartAudit: (url: string) => void;
  onLoadDemo: () => void;
}

export function NewAuditPage({ onStartAudit, onLoadDemo }: NewAuditPageProps) {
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

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Run a New Website Audit
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          Enter any publicly accessible website URL to run live technical checks and generate an AI-powered digital marketing audit.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 lg:p-8 space-y-5">
        <div>
          <label htmlFor="audit-url-input" className="block text-sm font-semibold text-slate-900 mb-2">
            Website URL
          </label>
          <input
            id="audit-url-input"
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="https://example.com"
            className="w-full px-4 py-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
          {error ? (
            <p className="mt-2 text-xs font-medium text-rose-700">{error}</p>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              HTTPS is assumed automatically if omitted. Private IPs, localhost, and internal networks are blocked.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            Run Free Website Audit
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="px-5 py-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Open Demo Sample Report
          </button>
        </div>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Directly Measured Checks
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            {[
              'HTTPS, HTTP-to-HTTPS redirect, status & redirect hops',
              'Title, meta description, canonical, robots meta, Open Graph',
              'robots.txt and XML sitemap availability',
              'Heading outline (H1–H3), images & missing alt counts',
              'Internal/external links & sample availability check',
              'JSON-LD & Microdata schema markup detection',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Info className="w-4 h-4 text-blue-600" />
            AI Analysis &amp; Known Limitations
          </div>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
            <li>• Gemini evaluates extracted page copy, keyword opportunities, GEO/AEO readiness, and marketing priorities.</li>
            <li>• Static HTML fetching does not execute heavy client-side JavaScript SPAs or bypass CAPTCHA/bot walls.</li>
            <li>• Live Google search volumes, CPC, plagiarism checks, and CrUX field Core Web Vitals (LCP, INP, CLS) are never fabricated and are marked clearly as unavailable or estimated.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
