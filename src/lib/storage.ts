import type { AppSettings, AuditRecord } from '../types/audit';

const HISTORY_KEY = 'ai_website_audit_pro_history_v1';
const SETTINGS_KEY = 'ai_website_audit_pro_settings_v1';
const MAX_STORED_AUDITS = 25;

export const DEFAULT_SETTINGS: AppSettings = {
  userName: 'Alex Morgan',
  userRole: 'Digital Marketing Lead',
  agencyName: 'AI Website Audit Pro',
  reportFooterNote: 'Prepared with AI Website Audit Pro. Measured checks are separated from AI-generated recommendations.',
  defaultRegion: 'Global (English)',
  showMeasuredAiLabels: true,
};

export interface AuditStorageRepository {
  listAudits(): AuditRecord[];
  saveAudit(record: AuditRecord): AuditRecord[];
  updateAuditTasks(auditId: string, completedTaskIds: string[]): AuditRecord[];
  deleteAudit(auditId: string): AuditRecord[];
  clearAllAudits(): void;
  getSettings(): AppSettings;
  saveSettings(settings: AppSettings): void;
}

class LocalAuditStorage implements AuditStorageRepository {
  listAudits(): AuditRecord[] {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveAudit(record: AuditRecord): AuditRecord[] {
    const existing = this.listAudits().filter((item) => item.id !== record.id);
    const updated = [record, ...existing].slice(0, MAX_STORED_AUDITS);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Storage quota safeguard: keep most recent 10 audits
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated.slice(0, 10)));
    }
    return updated;
  }

  updateAuditTasks(auditId: string, completedTaskIds: string[]): AuditRecord[] {
    const updated = this.listAudits().map((item) =>
      item.id === auditId ? { ...item, completedTaskIds } : item
    );
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Ignore quota issue
    }
    return updated;
  }

  deleteAudit(auditId: string): AuditRecord[] {
    const updated = this.listAudits().filter((item) => item.id !== auditId);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
    return updated;
  }

  clearAllAudits(): void {
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Ignore
    }
  }

  getSettings(): AppSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }
}

export const auditStorage: AuditStorageRepository = new LocalAuditStorage();
