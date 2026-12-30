import type { AuditProgressEvent, AuditRecord } from '../types/audit';

export async function runStreamingAudit(
  url: string,
  onProgress: (event: AuditProgressEvent) => void
): Promise<AuditRecord> {
  const response = await fetch('/api/audit/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    let errMsg = `Audit request failed (HTTP ${response.status}).`;
    try {
      const data = await response.json();
      if (data?.error) errMsg = data.error;
    } catch {
      // Ignore parse failure
    }
    throw new Error(errMsg);
  }

  if (!response.body) {
    throw new Error('Streaming response is unavailable in this browser.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalRecord: AuditRecord | null = null;
  let errorMsg: string | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const part of parts) {
      const line = part
        .split('\n')
        .find((l) => l.startsWith('data:'));
      if (!line) continue;
      const rawJson = line.slice(5).trim();
      if (!rawJson) continue;
      let event: AuditProgressEvent;
      try {
        event = JSON.parse(rawJson) as AuditProgressEvent;
      } catch {
        continue;
      }
      onProgress(event);
      if (event.status === 'error') {
        errorMsg = event.error || event.detail || 'Website audit failed.';
      }
      if (event.result) {
        finalRecord = event.result;
      }
    }
  }

  if (errorMsg) {
    throw new Error(errorMsg);
  }
  if (!finalRecord) {
    throw new Error('Audit completed without returning a report.');
  }
  return finalRecord;
}

export async function fetchKeywordContentIdeas(
  keywords: string[],
  websiteContext: string
): Promise<Array<{ title: string; format: string; targetIntent: string; outline: string[] }>> {
  const response = await fetch('/api/keywords/ideas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keywords, websiteContext }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || 'Could not generate content ideas.');
  }
  return data.ideas || [];
}
