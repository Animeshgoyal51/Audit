import type { IssueSeverity, ScoreStatusLabel, TechnicalCheckStatus } from '../types/audit';

export function getScoreStatus(score: number): ScoreStatusLabel {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 50) return 'Needs Improvement';
  return 'Critical';
}

export function getScoreColors(score: number): {
  text: string;
  bar: string;
  track: string;
  stroke: string;
  softText: string;
} {
  if (score >= 90) {
    return {
      text: 'text-emerald-700',
      bar: 'bg-emerald-600',
      track: 'bg-emerald-100',
      stroke: '#059669',
      softText: 'text-emerald-700',
    };
  }
  if (score >= 75) {
    return {
      text: 'text-blue-700',
      bar: 'bg-blue-600',
      track: 'bg-blue-100',
      stroke: '#2563eb',
      softText: 'text-blue-700',
    };
  }
  if (score >= 50) {
    return {
      text: 'text-amber-700',
      bar: 'bg-amber-500',
      track: 'bg-amber-100',
      stroke: '#d97706',
      softText: 'text-amber-700',
    };
  }
  return {
    text: 'text-rose-700',
    bar: 'bg-rose-600',
    track: 'bg-rose-100',
    stroke: '#dc2626',
    softText: 'text-rose-700',
  };
}

export function getSeverityMeta(severity: IssueSeverity): {
  label: string;
  text: string;
  dot: string;
  hex: string;
} {
  switch (severity) {
    case 'critical':
      return { label: 'Critical', text: 'text-rose-700', dot: 'bg-rose-600', hex: '#dc2626' };
    case 'high':
      return { label: 'High', text: 'text-orange-700', dot: 'bg-orange-500', hex: '#ea580c' };
    case 'medium':
      return { label: 'Medium', text: 'text-amber-700', dot: 'bg-amber-500', hex: '#d97706' };
    case 'low':
      return { label: 'Low', text: 'text-blue-700', dot: 'bg-blue-500', hex: '#2563eb' };
    case 'passed':
      return { label: 'Passed', text: 'text-emerald-700', dot: 'bg-emerald-600', hex: '#059669' };
  }
}

export function getCheckStatusMeta(status: TechnicalCheckStatus): {
  label: string;
  text: string;
  bg: string;
} {
  switch (status) {
    case 'passed':
      return { label: 'Passed', text: 'text-emerald-700', bg: 'bg-emerald-50' };
    case 'failed':
      return { label: 'Failed', text: 'text-rose-700', bg: 'bg-rose-50' };
    case 'needs_review':
      return { label: 'Needs Review', text: 'text-amber-700', bg: 'bg-amber-50' };
    case 'not_tested':
      return { label: 'Not Tested', text: 'text-slate-600', bg: 'bg-slate-100' };
  }
}

export function validateClientUrl(input: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Please enter a website URL.' };
  }
  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
      return { valid: false, normalized: '', error: 'Only http:// and https:// URLs are supported.' };
    }
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: '',
        error: 'Please enter a valid domain name (for example, https://example.com).',
      };
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
      return {
        valid: false,
        normalized: '',
        error: 'Private or local network URLs cannot be audited.',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: '',
      error: 'Invalid URL format. Example: https://example.com',
    };
  }
}

export function formatAuditDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatAuditDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
