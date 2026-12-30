import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  FileBarChart2,
  FileText,
  KeyRound,
  SearchCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { validateClientUrl } from '../lib/scores';
import { BrandMark } from './BrandMark';

interface LandingPageProps {
  onStartAudit: (url: string) => void;
  onOpenDashboard: () => void;
  onLoadDemo: () => void;
}

type InfoModalType = 'about' | 'privacy' | 'terms' | 'contact' | null;

const HERO_IMAGE = '/src/assets/images/landing_hero_workspace_1798609438392.jpg';

const FEATURES = [
  {
    number: '01',
    title: 'Complete SEO Audit',
    description:
      'Checks page titles, meta descriptions, heading hierarchy, canonical tags, Open Graph metadata, image alt coverage, and internal linking structure.',
    icon: SearchCheck,
    wide: true,
  },
  {
    number: '02',
    title: 'AI-Powered Content Analysis',
    description:
      'Evaluates readability, user intent alignment, messaging clarity, and CTA effectiveness with concrete headline and copy rewrite examples.',
    icon: FileText,
    wide: false,
  },
  {
    number: '03',
    title: 'Smart Keyword Suggestions',
    description:
      'Generates primary, secondary, long-tail, commercial, informational, transactional, and local keyword opportunities grouped into clusters.',
    icon: KeyRound,
    wide: false,
  },
  {
    number: '04',
    title: 'Technical SEO Monitoring',
    description:
      'Verifies HTTPS, redirects, robots.txt, XML sitemaps, mobile viewport tags, schema markup, and delivery timings while marking untested checks honestly.',
    icon: Wrench,
    wide: false,
  },
  {
    number: '05',
    title: 'AI Search Optimization',
    description:
      'Audits readiness for Google AI Overviews, ChatGPT Search, Perplexity, and Microsoft Copilot with schema guidance and 10 buyer questions.',
    icon: Sparkles,
    wide: true,
  },
  {
    number: '06',
    title: 'Downloadable Reports',
    description:
      'Export client-ready PDF audit reports with cover pages, score breakdowns, checklists, and 30-day plans alongside structured CSV downloads.',
    icon: FileBarChart2,
    wide: false,
  },
];

export function LandingPage({ onStartAudit, onOpenDashboard, onLoadDemo }: LandingPageProps) {
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [contactSent, setContactSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateClientUrl(urlInput);
    if (!res.valid) {
      setUrlError(res.error || 'Please enter a valid website URL.');
      return;
    }
    setUrlError(null);
    onStartAudit(res.normalized);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: Brand wordmark — 4 concise links — 1 primary CTA */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <BrandMark size={26} />
            AI Website Audit Pro
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <button
              type="button"
              onClick={onLoadDemo}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demo Report
            </button>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Audit Your Website
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-22 grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1 className="font-display font-bold tracking-tight text-slate-900 leading-[1.08] text-[clamp(2.25rem,4vw,3.6rem)] [text-wrap:balance]">
              Understand Your Website. Unlock Your Digital Growth.
            </h1>
            <p className="mt-5 text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl">
              Analyze your website's SEO, content, technical performance and AI search readiness with one intelligent digital marketing audit.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 max-w-xl">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (urlError) setUrlError(null);
                  }}
                  placeholder="Enter your website URL (https://example.com)"
                  aria-label="Website URL"
                  className="flex-1 min-w-0 px-4 py-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
                <button
                  type="submit"
                  className="px-6 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Audit Your Website
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {urlError ? (
                <p className="mt-2 text-xs font-medium text-rose-700">{urlError}</p>
              ) : (
                <p className="mt-2.5 text-xs text-slate-500">
                  Real server-side HTML analysis · Measured checks separated from AI recommendations · PDF &amp; CSV export
                </p>
              )}
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
              <a
                href="#features"
                className="font-semibold text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-900 transition-colors"
              >
                Explore Features
              </a>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onLoadDemo}
                className="font-medium text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
              >
                Inspect clearly labeled demo report
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative min-h-[300px] lg:min-h-[420px]">
              <img
                src={HERO_IMAGE}
                alt="Digital marketing strategist reviewing AI Website Audit Pro analytics on a laptop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-slate-900/10 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-white">
                <div>
                  <div className="text-xs text-slate-200">Audit Report Workspace</div>
                  <div className="text-sm font-semibold mt-0.5">
                    SEO · Content · Technical Checks · GEO / AEO
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="self-start sm:self-auto px-3.5 py-1.5 rounded-lg bg-white/95 text-slate-900 text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Audit Coverage Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">6</div>
            <div className="text-xs text-slate-600 mt-1">Scored Audit Dimensions</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">7</div>
            <div className="text-xs text-slate-600 mt-1">Keyword Intent Categories</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">10</div>
            <div className="text-xs text-slate-600 mt-1">AI Search Buyer Questions</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">30-Day</div>
            <div className="text-xs text-slate-600 mt-1">Prioritized Action Roadmap</div>
          </div>
        </div>
      </section>

      {/* Features Asymmetric Bento Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Every Digital Marketing Signal in One Honest Report
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Directly measured HTML and server checks are kept separate from AI-generated recommendations, with unavailable provider metrics clearly labeled instead of fabricated.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.number}
                className={`rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-6 ${
                  feat.wide ? 'md:col-span-2 bg-slate-50/70' : 'md:col-span-1'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="font-mono text-xs font-medium text-slate-400 tabular-nums">
                    {feat.number}.
                  </span>
                  <Icon className="w-5 h-5 text-blue-600 shrink-0" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Step Process */}
      <section id="how-it-works" className="bg-slate-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold tracking-tight [text-wrap:balance]">
              From Website URL to Client-Ready Action Plan
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 border-t border-slate-800 pt-10">
            <div>
              <div className="font-mono text-sm text-blue-400 tabular-nums">01.</div>
              <h3 className="mt-3 text-lg font-semibold text-white">Enter Your Website URL</h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Validate any public HTTPS or HTTP URL. Internal and private network addresses are automatically blocked for safe fetching.
              </p>
            </div>
            <div>
              <div className="font-mono text-sm text-blue-400 tabular-nums">02.</div>
              <h3 className="mt-3 text-lg font-semibold text-white">Run AI-Powered Analysis</h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Our backend extracts metadata, headings, links, schema, robots.txt, and sitemaps, then passes observed content to Gemini for tailored insights.
              </p>
            </div>
            <div>
              <div className="font-mono text-sm text-blue-400 tabular-nums">03.</div>
              <h3 className="mt-3 text-lg font-semibold text-white">Get Your Growth Action Plan</h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Review prioritized issues, keyword clusters, GEO/AEO opportunities, and export a formatted PDF or CSV report for your team or clients.
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-6 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-500 transition-colors cursor-pointer"
            >
              Launch Audit Dashboard
            </button>
            <button
              type="button"
              onClick={onLoadDemo}
              className="px-6 py-3 rounded-lg border border-slate-700 text-slate-200 text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
            >
              View Demo Sample Report
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size={24} />
            <span className="font-display text-sm font-bold text-slate-900">AI Website Audit Pro</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <button type="button" onClick={() => setInfoModal('about')} className="hover:text-slate-900 cursor-pointer">
              About
            </button>
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <button type="button" onClick={() => setInfoModal('privacy')} className="hover:text-slate-900 cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setInfoModal('terms')} className="hover:text-slate-900 cursor-pointer">
              Terms
            </button>
            <button type="button" onClick={() => setInfoModal('contact')} className="hover:text-slate-900 cursor-pointer">
              Contact
            </button>
          </div>

          <div className="text-xs text-slate-400">
            © {new Date().getFullYear()} AI Website Audit Pro
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {infoModal ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 capitalize">
                {infoModal === 'privacy' ? 'Privacy Policy' : infoModal === 'terms' ? 'Terms of Use' : infoModal === 'contact' ? 'Contact' : 'About AI Website Audit Pro'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setInfoModal(null);
                  setContactSent(false);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {infoModal === 'about' ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                AI Website Audit Pro helps marketers, agencies, founders, and developers inspect publicly accessible websites across on-page SEO, technical structure, content quality, keyword strategy, and AI answer-engine readiness. All directly measured checks are separated clearly from AI-generated strategic recommendations.
              </p>
            ) : infoModal === 'privacy' ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                Submitted URLs are fetched server-side to extract public HTML, robots.txt, and XML sitemap metadata for the requested audit. Audit history and workspace preferences are stored locally in your browser via localStorage. No private credentials are requested or stored by this application.
              </p>
            ) : infoModal === 'terms' ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                Only audit websites you own or have permission to inspect. Automated checks respect timeouts, size limits, and public-network safety restrictions. Keyword relevance scores and GEO/AEO evaluations are estimates for planning and do not guarantee search rankings or live platform citations.
              </p>
            ) : contactSent ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900">
                Thank you. Your inquiry has been noted locally for this workspace preview.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="space-y-3"
              >
                <input
                  required
                  type="email"
                  placeholder="Your work email"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="How can we help your team?"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
