import { useCallback, useEffect, useState } from 'react';
import type { AppPage, AppSettings, AuditProgressEvent, AuditRecord } from './types/audit';
import { runStreamingAudit } from './lib/auditClient';
import { createDemoAuditRecord } from './lib/demoAudit';
import { auditStorage } from './lib/storage';
import { AiSearchPage } from './components/AiSearchPage';
import { AuditHistoryPage } from './components/AuditHistoryPage';
import { AuditProgressModal } from './components/AuditProgressModal';
import { AuditResultsOverview } from './components/AuditResultsOverview';
import { ContentAnalysisPage } from './components/ContentAnalysisPage';
import { DashboardPage } from './components/DashboardPage';
import { KeywordResearchPage } from './components/KeywordResearchPage';
import { LandingPage } from './components/LandingPage';
import { NewAuditPage } from './components/NewAuditPage';
import { RecommendationsPage } from './components/RecommendationsPage';
import { ReportExportPage } from './components/ReportExportPage';
import { AuditEmptyState } from './components/ScorePrimitives';
import { SeoAnalysisPage } from './components/SeoAnalysisPage';
import { SettingsPage } from './components/SettingsPage';
import { SidebarLayout } from './components/SidebarLayout';
import { TechnicalSeoPage } from './components/TechnicalSeoPage';

export default function App() {
  const [page, setPage] = useState<AppPage>('landing');
  const [history, setHistory] = useState<AuditRecord[]>([]);
  const [activeAudit, setActiveAudit] = useState<AuditRecord | null>(null);
  const [settings, setSettings] = useState<AppSettings>(() => auditStorage.getSettings());

  // Streaming audit modal state
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditTargetUrl, setAuditTargetUrl] = useState('');
  const [auditEvents, setAuditEvents] = useState<AuditProgressEvent[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);

  useEffect(() => {
    const saved = auditStorage.listAudits();
    setHistory(saved);
    if (saved.length > 0) {
      setActiveAudit(saved[0]);
    }
  }, []);

  const handleStartAudit = useCallback(async (url: string) => {
    setAuditTargetUrl(url);
    setAuditEvents([
      {
        step: 1,
        totalSteps: 6,
        stage: 'Validating URL',
        detail: 'Preparing secure server-side fetch.',
        status: 'running',
      },
    ]);
    setAuditError(null);
    setAuditModalOpen(true);

    try {
      const record = await runStreamingAudit(url, (evt) => {
        setAuditEvents((prev) => [...prev, evt]);
      });
      const updatedHistory = auditStorage.saveAudit(record);
      setHistory(updatedHistory);
      setActiveAudit(record);
      setAuditModalOpen(false);
      setPage('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to audit this website.';
      setAuditError(message);
    }
  }, []);

  const handleLoadDemo = useCallback(() => {
    const demo = createDemoAuditRecord();
    const updatedHistory = auditStorage.saveAudit(demo);
    setHistory(updatedHistory);
    setActiveAudit(demo);
    setPage('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback((nextPage: AppPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectAudit = useCallback((audit: AuditRecord) => {
    setActiveAudit(audit);
  }, []);

  const handleDeleteAudit = useCallback(
    (auditId: string) => {
      const updated = auditStorage.deleteAudit(auditId);
      setHistory(updated);
      if (activeAudit?.id === auditId) {
        setActiveAudit(updated[0] ?? null);
      }
    },
    [activeAudit]
  );

  const handleClearHistory = useCallback(() => {
    auditStorage.clearAllAudits();
    setHistory([]);
    setActiveAudit(null);
  }, []);

  const handleToggleTask = useCallback(
    (taskId: string) => {
      if (!activeAudit) return;
      const exists = activeAudit.completedTaskIds.includes(taskId);
      const nextIds = exists
        ? activeAudit.completedTaskIds.filter((id) => id !== taskId)
        : [...activeAudit.completedTaskIds, taskId];
      const updatedAudit: AuditRecord = { ...activeAudit, completedTaskIds: nextIds };
      setActiveAudit(updatedAudit);
      const updatedHistory = auditStorage.updateAuditTasks(activeAudit.id, nextIds);
      setHistory(updatedHistory);
    },
    [activeAudit]
  );

  const handleSaveSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    auditStorage.saveSettings(next);
  }, []);

  const renderMissingAudit = (moduleName: string) => (
    <AuditEmptyState
      title={`Run an Audit to View ${moduleName}`}
      description="Enter a publicly accessible website URL to populate this module with live technical findings and AI-powered insights."
      onStartAudit={() => handleNavigate('new-audit')}
      onLoadDemo={handleLoadDemo}
    />
  );

  if (page === 'landing') {
    return (
      <>
        <LandingPage
          onStartAudit={handleStartAudit}
          onOpenDashboard={() => handleNavigate('dashboard')}
          onLoadDemo={handleLoadDemo}
        />
        <AuditProgressModal
          isOpen={auditModalOpen}
          targetUrl={auditTargetUrl}
          events={auditEvents}
          error={auditError}
          onClose={() => setAuditModalOpen(false)}
          onRetry={() => handleStartAudit(auditTargetUrl)}
        />
      </>
    );
  }

  return (
    <>
      <SidebarLayout
        activePage={page}
        onNavigate={handleNavigate}
        activeAudit={activeAudit}
        settings={settings}
        historyCount={history.length}
      >
        {page === 'dashboard' && (
          <DashboardPage
            activeAudit={activeAudit}
            history={history}
            showMeasuredAiLabels={settings.showMeasuredAiLabels}
            onStartAudit={handleStartAudit}
            onLoadDemo={handleLoadDemo}
            onSelectAudit={handleSelectAudit}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'new-audit' && (
          <NewAuditPage onStartAudit={handleStartAudit} onLoadDemo={handleLoadDemo} />
        )}

        {page === 'results' &&
          (activeAudit ? (
            <AuditResultsOverview
              audit={activeAudit}
              settings={settings}
              onNavigate={handleNavigate}
              onRetryAudit={handleStartAudit}
            />
          ) : (
            renderMissingAudit('Audit Results')
          ))}

        {page === 'seo' &&
          (activeAudit ? (
            <SeoAnalysisPage
              audit={activeAudit}
              showMeasuredAiLabels={settings.showMeasuredAiLabels}
              onNavigate={handleNavigate}
            />
          ) : (
            renderMissingAudit('SEO Analysis')
          ))}

        {page === 'content' &&
          (activeAudit ? (
            <ContentAnalysisPage
              audit={activeAudit}
              onNavigate={handleNavigate}
              onRetryAudit={handleStartAudit}
            />
          ) : (
            renderMissingAudit('Content Analysis')
          ))}

        {page === 'keywords' &&
          (activeAudit ? (
            <KeywordResearchPage
              audit={activeAudit}
              onNavigate={handleNavigate}
              onRetryAudit={handleStartAudit}
            />
          ) : (
            renderMissingAudit('Keyword Research')
          ))}

        {page === 'technical' &&
          (activeAudit ? (
            <TechnicalSeoPage audit={activeAudit} onNavigate={handleNavigate} />
          ) : (
            renderMissingAudit('Technical SEO Checklist')
          ))}

        {page === 'ai-search' &&
          (activeAudit ? (
            <AiSearchPage
              audit={activeAudit}
              onNavigate={handleNavigate}
              onRetryAudit={handleStartAudit}
            />
          ) : (
            renderMissingAudit('AI Search Optimization (GEO / AEO)')
          ))}

        {page === 'recommendations' &&
          (activeAudit ? (
            <RecommendationsPage
              audit={activeAudit}
              onToggleTask={handleToggleTask}
              onNavigate={handleNavigate}
              onRetryAudit={handleStartAudit}
            />
          ) : (
            renderMissingAudit('Marketing Recommendations')
          ))}

        {page === 'history' && (
          <AuditHistoryPage
            history={history}
            activeAuditId={activeAudit?.id ?? null}
            settings={settings}
            onSelectAudit={handleSelectAudit}
            onDeleteAudit={handleDeleteAudit}
            onNavigate={handleNavigate}
            onLoadDemo={handleLoadDemo}
          />
        )}

        {page === 'reports' &&
          (activeAudit ? (
            <ReportExportPage
              audit={activeAudit}
              settings={settings}
              onNavigate={handleNavigate}
            />
          ) : (
            renderMissingAudit('Report Export')
          ))}

        {page === 'settings' && (
          <SettingsPage
            settings={settings}
            historyCount={history.length}
            onSaveSettings={handleSaveSettings}
            onClearHistory={handleClearHistory}
          />
        )}
      </SidebarLayout>

      <AuditProgressModal
        isOpen={auditModalOpen}
        targetUrl={auditTargetUrl}
        events={auditEvents}
        error={auditError}
        onClose={() => setAuditModalOpen(false)}
        onRetry={() => handleStartAudit(auditTargetUrl)}
      />
    </>
  );
}
