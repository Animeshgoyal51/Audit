import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AppSettings, AuditRecord } from '../types/audit';
import { formatAuditDate, getScoreStatus } from './scores';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function safeSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'website';
}

export function exportKeywordsCsv(audit: AuditRecord): void {
  const headers = [
    'Keyword',
    'Category',
    'Search Intent',
    'AI Relevance Score',
    'Suggested Content Type',
    'Priority',
    'Metric Verification Note',
  ];
  const rows = audit.keywords.map((kw) => [
    kw.keyword,
    kw.category.replace(/_/g, ' '),
    kw.intent,
    kw.relevanceScore,
    kw.suggestedContentType,
    kw.priority,
    kw.metricNote,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `${safeSlug(audit.websiteName)}-keywords.csv`
  );
}

export function exportAuditFindingsCsv(audit: AuditRecord): void {
  const sections: string[] = [];

  sections.push(
    ['Audit Findings Summary'].map(escapeCsvCell).join(','),
    ['Website', audit.websiteName, 'URL', audit.url, 'Date', formatAuditDate(audit.auditedAt), 'Demo Mode', audit.isDemo ? 'YES' : 'NO']
      .map(escapeCsvCell)
      .join(','),
    ''
  );

  sections.push(['Type', 'Category / Severity', 'Title / Keyword', 'Status / Intent', 'Source / Priority', 'Details / Recommendation'].map(escapeCsvCell).join(','));

  for (const issue of audit.seoIssues) {
    sections.push(
      ['SEO Issue', issue.severity.toUpperCase(), issue.title, issue.affectedPage, `${issue.source} / ${issue.priority}`, `${issue.explanation} — Fix: ${issue.recommendation}`]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const chk of audit.technicalChecks) {
    sections.push(
      ['Technical Check', chk.category, chk.name, chk.status, chk.dataSource, `${chk.valueSummary} — ${chk.suggestedFix}`]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const kw of audit.keywords) {
    sections.push(
      ['Keyword Opportunity', kw.category.replace(/_/g, ' '), kw.keyword, kw.intent, `AI Relevance ${kw.relevanceScore} / ${kw.priority}`, `${kw.suggestedContentType} (${kw.metricNote})`]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const rec of audit.recommendations) {
    sections.push(
      ['Marketing Recommendation', rec.channel, rec.title, rec.horizon.replace(/_/g, ' '), `${rec.priority} / ${rec.timeline}`, `${rec.proposedAction} — Benefit: ${rec.expectedBenefit}`]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  triggerDownload(
    new Blob([sections.join('\n')], { type: 'text/csv;charset=utf-8;' }),
    `${safeSlug(audit.websiteName)}-audit-report.csv`
  );
}

export function exportAuditPdf(audit: AuditRecord, settings: AppSettings): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;

  // --- COVER PAGE ---
  doc.setFillColor(15, 23, 42); // Deep Navy #0F172A
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Electric blue accent bar
  doc.setFillColor(37, 99, 235);
  doc.rect(margin, 86, 46, 5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(147, 197, 253);
  doc.text(settings.agencyName || 'AI Website Audit Pro', margin, 74);

  doc.setFontSize(30);
  doc.setTextColor(255, 255, 255);
  doc.text('Digital Marketing', margin, 148);
  doc.text('& AI Search Audit', margin, 184);

  if (audit.isDemo) {
    doc.setFillColor(217, 119, 6);
    doc.roundedRect(margin, 210, 175, 24, 4, 4, 'F');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('DEMO DATA — SIMULATED REPORT', margin + 10, 225);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14);
  doc.setTextColor(226, 232, 240);
  doc.text(audit.websiteName, margin, 268);

  doc.setFontSize(11);
  doc.setTextColor(148, 163, 184);
  doc.text(audit.url, margin, 288, { maxWidth: pageWidth - margin * 2 });
  doc.text(`Audit Date: ${formatAuditDate(audit.auditedAt)}`, margin, 312);

  // Overall score block on cover
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(margin, 368, pageWidth - margin * 2, 132, 10, 10, 'F');

  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('OVERALL WEBSITE HEALTH SCORE', margin + 24, 400);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(46);
  doc.setTextColor(255, 255, 255);
  doc.text(`${audit.scores.overall}`, margin + 24, 456);
  doc.setFontSize(18);
  doc.setTextColor(148, 163, 184);
  doc.text('/ 100', margin + 86, 456);

  doc.setFontSize(13);
  doc.setTextColor(96, 165, 250);
  doc.text(getScoreStatus(audit.scores.overall), margin + 24, 480);

  const subScores = [
    ['SEO', audit.scores.seo],
    ['Content', audit.scores.content],
    ['Technical', audit.scores.technical],
    ['AI Search', audit.scores.aiSearch],
    ['Performance', audit.scores.performance],
  ] as const;

  let sx = margin + 225;
  subScores.forEach(([label, value], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = sx + col * 92;
    const y = 408 + row * 48;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(label, x, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text(`${value}`, x, y + 20);
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text(settings.reportFooterNote, margin, pageHeight - 48, {
    maxWidth: pageWidth - margin * 2,
  });

  // --- PAGE 2: EXECUTIVE SUMMARY & SCORES ---
  doc.addPage();
  let y = 56;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Executive Summary', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(audit.executiveSummary, pageWidth - margin * 2);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Overall Website Health Breakdown', margin, y);
  y += 12;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category', 'Score', 'Status', 'Methodology Note']],
    body: [
      ['Overall Health', `${audit.scores.overall}/100`, getScoreStatus(audit.scores.overall), audit.scoreExplanations.overall],
      ['SEO Score', `${audit.scores.seo}/100`, getScoreStatus(audit.scores.seo), audit.scoreExplanations.seo],
      ['Content Score', `${audit.scores.content}/100`, getScoreStatus(audit.scores.content), audit.scoreExplanations.content],
      ['Technical SEO', `${audit.scores.technical}/100`, getScoreStatus(audit.scores.technical), audit.scoreExplanations.technical],
      ['AI Search Readiness', `${audit.scores.aiSearch}/100`, getScoreStatus(audit.scores.aiSearch), audit.scoreExplanations.aiSearch],
      ['Performance Indicators', `${audit.scores.performance}/100`, getScoreStatus(audit.scores.performance), audit.scoreExplanations.performance],
    ],
    headStyles: { fillColor: [15, 23, 42], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    columnStyles: { 0: { cellWidth: 110 }, 1: { cellWidth: 55 }, 2: { cellWidth: 85 } },
  });

  // --- SECTION 3: SEO FINDINGS ---
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 26;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('3. SEO Audit Findings', margin, y);

  autoTable(doc, {
    startY: y + 10,
    margin: { left: margin, right: margin },
    head: [['Severity', 'Issue', 'Source', 'Recommended Solution']],
    body: audit.seoIssues.slice(0, 18).map((iss) => [
      iss.severity.toUpperCase(),
      iss.title,
      iss.source === 'measured' ? 'Measured' : 'AI Review',
      iss.recommendation,
    ]),
    headStyles: { fillColor: [37, 99, 235], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    columnStyles: { 0: { cellWidth: 62 }, 1: { cellWidth: 145 }, 2: { cellWidth: 58 } },
  });

  // --- SECTION 4: KEYWORD OPPORTUNITIES ---
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Keyword Opportunities (Estimated)', margin, 54);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Note: Live Google search volumes, CPC, and keyword difficulty are not connected. Scores indicate AI relevance estimates only.', margin, 68);

  autoTable(doc, {
    startY: 78,
    margin: { left: margin, right: margin },
    head: [['Keyword', 'Category', 'Intent', 'Relevance', 'Content Type', 'Priority']],
    body: audit.keywords.slice(0, 24).map((kw) => [
      kw.keyword,
      kw.category.replace(/_/g, ' '),
      kw.intent,
      `${kw.relevanceScore}/100`,
      kw.suggestedContentType,
      kw.priority,
    ]),
    headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
  });

  // --- SECTION 5: TECHNICAL SEO CHECKLIST ---
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 26;
  if (y > pageHeight - 180) {
    doc.addPage();
    y = 54;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('5. Technical SEO Checklist', margin, y);

  autoTable(doc, {
    startY: y + 10,
    margin: { left: margin, right: margin },
    head: [['Category', 'Check', 'Status', 'Observed Value']],
    body: audit.technicalChecks.map((chk) => [
      chk.category,
      chk.name,
      chk.status.replace(/_/g, ' ').toUpperCase(),
      chk.valueSummary,
    ]),
    headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
  });

  // --- SECTION 6: AI SEARCH (GEO/AEO) ---
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('6. AI Search Optimization (GEO / AEO)', margin, 54);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const geoLines = doc.splitTextToSize(audit.aiSearchOptimization.summary, pageWidth - margin * 2);
  doc.text(geoLines, margin, 72);
  let gy = 72 + geoLines.length * 13 + 12;

  if (audit.aiSearchOptimization.customerQuestions.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Top 10 Customer Questions for AI Search Engines', margin, gy);
    gy += 10;

    autoTable(doc, {
      startY: gy,
      margin: { left: margin, right: margin },
      head: [['#', 'Natural-Language Customer Question']],
      body: audit.aiSearchOptimization.customerQuestions.map((q, i) => [String(i + 1), q]),
      headStyles: { fillColor: [37, 99, 235], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      columnStyles: { 0: { cellWidth: 28 } },
    });
    gy = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;
  }

  // --- SECTION 7: 30-DAY ACTION PLAN ---
  if (gy > pageHeight - 190) {
    doc.addPage();
    gy = 54;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('7. Prioritized 30-Day Action Plan', margin, gy);

  const planRows: string[][] = [];
  for (const wk of audit.thirtyDayPlan) {
    for (const t of wk.tasks) {
      planRows.push([wk.week, wk.focus, t.task, t.owner, t.impact]);
    }
  }
  if (planRows.length > 0) {
    autoTable(doc, {
      startY: gy + 10,
      margin: { left: margin, right: margin },
      head: [['Week', 'Focus', 'Action Item', 'Owner', 'Impact']],
      body: planRows,
      headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 96 }, 3: { cellWidth: 74 }, 4: { cellWidth: 46 } },
    });
  }

  // Footer page numbers across all non-cover pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${settings.agencyName || 'AI Website Audit Pro'} · ${audit.websiteName} · ${formatAuditDate(audit.auditedAt)}`,
      margin,
      pageHeight - 24
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 24, { align: 'right' });
  }

  doc.save(`${safeSlug(audit.websiteName)}-audit-report.pdf`);
}
