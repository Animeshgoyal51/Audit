import { useState, type ReactNode } from 'react';
import {
  FileBarChart2,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  Menu,
  PlusCircle,
  SearchCheck,
  Settings,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { AppPage, AppSettings, AuditRecord } from '../types/audit';
import { BrandMark } from './BrandMark';

interface SidebarLayoutProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  activeAudit: AuditRecord | null;
  settings: AppSettings;
  historyCount: number;
  children: ReactNode;
}

interface NavItem {
  id: AppPage;
  label: string;
  icon: typeof LayoutDashboard;
  group: 'main' | 'audit' | 'workspace';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'main' },
  { id: 'new-audit', label: 'New Audit', icon: PlusCircle, group: 'main' },
  { id: 'results', label: 'Audit Results', icon: FileBarChart2, group: 'audit' },
  { id: 'seo', label: 'SEO Analysis', icon: SearchCheck, group: 'audit' },
  { id: 'content', label: 'Content Analysis', icon: FileText, group: 'audit' },
  { id: 'keywords', label: 'Keyword Research', icon: KeyRound, group: 'audit' },
  { id: 'technical', label: 'Technical SEO', icon: Wrench, group: 'audit' },
  { id: 'ai-search', label: 'AI Search (GEO)', icon: Sparkles, group: 'audit' },
  { id: 'recommendations', label: 'Recommendations', icon: Lightbulb, group: 'audit' },
  { id: 'history', label: 'Audit History', icon: History, group: 'workspace' },
  { id: 'reports', label: 'Report Export', icon: ShieldCheck, group: 'workspace' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'workspace' },
];

const AVATAR_SRC = '/src/assets/images/avatar_strategist_profile_1798609438214.jpg';

export function SidebarLayout({
  activePage,
  onNavigate,
  activeAudit,
  settings,
  historyCount,
  children,
}: SidebarLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const renderGroup = (title: string | null, items: NavItem[]) => (
    <div className="mb-5">
      {title ? (
        <div className="px-3 mb-2 text-[11px] font-medium text-slate-400 tracking-wide">
          {title}
        </div>
      ) : null}
      <nav className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'history' && historyCount > 0 ? (
                <span className="text-xs font-mono tabular-nums text-slate-400">{historyCount}</span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
        >
          <BrandMark size={28} />
          <span className="font-display text-sm font-bold tracking-tight text-slate-900">
            AI Website Audit Pro
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        {activeAudit ? (
          <div className="mb-5 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">
              {activeAudit.isDemo ? 'Active Demo Audit' : 'Active Website'}
            </div>
            <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
              {activeAudit.websiteName}
            </div>
            <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-1">
              Score {activeAudit.scores.overall} / 100
            </div>
          </div>
        ) : null}

        {renderGroup(null, NAV_ITEMS.filter((i) => i.group === 'main'))}
        {renderGroup('Audit Modules', NAV_ITEMS.filter((i) => i.group === 'audit'))}
        {renderGroup('Workspace', NAV_ITEMS.filter((i) => i.group === 'workspace'))}
      </div>

      <div className="p-3 border-t border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('settings')}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer text-left"
        >
          <img
            src={AVATAR_SRC}
            alt={settings.userName}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover bg-slate-200 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 truncate">{settings.userName}</div>
            <div className="text-[11px] text-slate-500 truncate">{settings.userRole}</div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className={`hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${activePage === 'dashboard' ? 'text-slate-900 font-semibold' : ''}`}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNav('history')}
                className={`hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${activePage === 'history' ? 'text-slate-900 font-semibold' : ''}`}
              >
                Audit History
              </button>
              <button
                type="button"
                onClick={() => handleNav('reports')}
                className={`hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${activePage === 'reports' ? 'text-slate-900 font-semibold' : ''}`}
              >
                Reports
              </button>
              <button
                type="button"
                onClick={() => handleNav('settings')}
                className={`hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${activePage === 'settings' ? 'text-slate-900 font-semibold' : ''}`}
              >
                Settings
              </button>
            </nav>
            <span className="md:hidden text-sm font-semibold text-slate-900 truncate">
              AI Website Audit Pro
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('new-audit')}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Audit
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1380px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
