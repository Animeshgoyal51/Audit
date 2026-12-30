import crypto from 'node:crypto';
import type {
  AiSearchOptimizationData,
  AuditProgressEvent,
  AuditRecord,
  AuditScores,
  ContentAnalysisData,
} from '../src/types/audit.ts';
import { runGeminiWebsiteAudit } from './geminiAudit.ts';
import { runDeterministicAudit } from './scoringEngine.ts';
import { extractWebsiteData } from './websiteExtractor.ts';

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function deriveWebsiteNameFromHost(hostname: string, title: string): string {
  if (title) {
    const cleanPart = title.split(/[|\-–—·:]/)[0].trim();
    if (cleanPart.length >= 2 && cleanPart.length <= 45) return cleanPart;
  }
  const bare = hostname.replace(/^www\./i, '').split('.')[0];
  return bare ? bare.charAt(0).toUpperCase() + bare.slice(1) : hostname;
}

function buildFallbackContentAnalysis(wordCount: number, reason: string): ContentAnalysisData {
  return {
    aiContentScore: 0,
    readabilityLevel: 'Not evaluated (AI unavailable)',
    readabilityAssessment: reason,
    userIntentAlignment: 'AI evaluation could not be completed for this run.',
    brandMessagingAssessment: 'AI evaluation could not be completed for this run.',
    originalitySignalNote:
      'Automated plagiarism checking is not connected, and AI content review did not run.',
    ctaEffectiveness: 'Not evaluated.',
    contentDepthSummary: `Measured static HTML word count: ${wordCount} words.`,
    strengths: [],
    weaknesses: [],
    improvementSuggestions: ['Retry the audit when Gemini AI analysis is available to receive page-specific copy feedback.'],
    suggestedHomepageImprovements: [],
    betterHeadlines: [],
    improvedCtaCopy: [],
    missingContentSections: [],
    blogTopicSuggestions: [],
    landingPageIdeas: [],
    copyExamples: [],
  };
}

function buildFallbackAiSearch(reason: string): AiSearchOptimizationData {
  return {
    aiSearchReadinessScore: 0,
    summary: `AI Search Optimization analysis was unavailable: ${reason}`,
    platformGuidance: [],
    strengths: [],
    missingOpportunities: [],
    recommendedSchemaTypes: [],
    faqOpportunities: [],
    conversationalQueries: [],
    entityOptimization: [],
    contentRestructuring: [],
    customerQuestions: [],
    signalChecklist: [],
    monitoringDisclaimer:
      'AI visibility monitoring is not connected to live citation feeds. Structural AI evaluation was unavailable for this run.',
  };
}

export async function performWebsiteAudit(
  rawUrl: string,
  emit?: (event: AuditProgressEvent) => void
): Promise<AuditRecord> {
  const totalSteps = 6;

  // Steps 1–4 happen inside extractor
  let currentStep = 1;
  const extracted = await extractWebsiteData(rawUrl, (stage, detail, status) => {
    if (stage.includes('Fetching')) currentStep = 2;
    else if (stage.includes('Robots')) currentStep = 3;
    else if (stage.includes('Parsing')) currentStep = 4;
    else if (stage.includes('Sampling')) currentStep = 4;

    emit?.({
      step: currentStep,
      totalSteps,
      stage,
      detail,
      status: status ?? 'running',
    });
  });

  // Step 5: Deterministic checks & scoring
  emit?.({
    step: 5,
    totalSteps,
    stage: 'Running Technical & On-Page Checks',
    detail: 'Evaluating HTTPS, metadata, indexability, heading hierarchy, schema markup, and delivery indicators.',
    status: 'running',
  });
  const deterministic = runDeterministicAudit(extracted);

  // Step 6: Gemini AI Analysis
  emit?.({
    step: 6,
    totalSteps,
    stage: 'Generating AI Strategy & GEO/AEO Insights',
    detail: 'Analyzing extracted page copy, keyword opportunities, content gaps, and AI search readiness.',
    status: 'running',
  });

  let aiStatus: AuditRecord['aiStatus'] = 'completed';
  let aiErrorMessage: string | undefined;
  let websiteName = deriveWebsiteNameFromHost(extracted.hostname, extracted.title);
  let executiveSummary = '';
  let allSeoIssues = [...deterministic.seoIssues];
  let contentAnalysis: ContentAnalysisData;
  let keywords: AuditRecord['keywords'] = [];
  let keywordClusters: AuditRecord['keywordClusters'] = [];
  let aiSearchOptimization: AiSearchOptimizationData;
  let recommendations: AuditRecord['recommendations'] = [];
  let thirtyDayPlan: AuditRecord['thirtyDayPlan'] = [];

  try {
    const aiResult = await runGeminiWebsiteAudit(
      extracted,
      deterministic.technicalChecks,
      deterministic.seoIssues
    );
    websiteName = aiResult.websiteName || websiteName;
    executiveSummary = aiResult.executiveSummary;
    allSeoIssues = [...deterministic.seoIssues, ...aiResult.additionalSeoIssues];
    contentAnalysis = aiResult.contentAnalysis;
    keywords = aiResult.keywords;
    keywordClusters = aiResult.keywordClusters;
    aiSearchOptimization = aiResult.aiSearchOptimization;
    recommendations = aiResult.recommendations;
    thirtyDayPlan = aiResult.thirtyDayPlan;
  } catch (err) {
    aiStatus = 'unavailable';
    aiErrorMessage =
      err instanceof Error ? err.message : 'AI analysis could not be completed.';
    executiveSummary = `Measured technical and on-page checks were completed for ${extracted.finalUrl}, yielding a Technical SEO score of ${deterministic.technicalScore}/100 and a measurable Performance Indicator score of ${deterministic.performanceScore}/100. However, AI-powered content, keyword, and GEO/AEO analysis did not complete (${aiErrorMessage}).`;
    contentAnalysis = buildFallbackContentAnalysis(extracted.wordCount, aiErrorMessage);
    aiSearchOptimization = buildFallbackAiSearch(aiErrorMessage);
  }

  // Sort combined SEO issues by severity
  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3, passed: 4 };
  allSeoIssues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  const seoScore =
    aiStatus === 'completed'
      ? clamp(deterministic.seoBaseScore * 0.72 + contentAnalysis.aiContentScore * 0.28)
      : deterministic.seoBaseScore;

  const contentScore = aiStatus === 'completed' ? contentAnalysis.aiContentScore : 0;
  const technicalScore = deterministic.technicalScore;
  const aiSearchScore =
    aiStatus === 'completed' ? aiSearchOptimization.aiSearchReadinessScore : 0;
  const performanceScore = deterministic.performanceScore;

  const overall =
    aiStatus === 'completed'
      ? clamp(
          seoScore * 0.24 +
            technicalScore * 0.24 +
            contentScore * 0.2 +
            aiSearchScore * 0.18 +
            performanceScore * 0.14
        )
      : clamp(seoScore * 0.4 + technicalScore * 0.4 + performanceScore * 0.2);

  const scores: AuditScores = {
    overall,
    seo: seoScore,
    content: contentScore,
    technical: technicalScore,
    aiSearch: aiSearchScore,
    performance: performanceScore,
  };

  return {
    id: crypto.randomUUID(),
    url: extracted.finalUrl,
    websiteName,
    auditedAt: new Date().toISOString(),
    isDemo: false,
    aiStatus,
    aiErrorMessage,
    scores,
    scoreExplanations: {
      overall:
        aiStatus === 'completed'
          ? 'Weighted composite of SEO (24%), Technical (24%), Content (20%), AI Search Readiness (18%), and Performance Indicators (14%).'
          : 'Weighted from measured SEO, Technical, and Performance Indicator checks only (AI evaluation unavailable).',
      seo:
        aiStatus === 'completed'
          ? 'Blends measured on-page metadata/structure signals (72%) with AI content relevance review (28%).'
          : deterministic.scoreExplanations.seoBase,
      content:
        aiStatus === 'completed'
          ? `AI evaluation of readability, depth (${extracted.wordCount} HTML words), intent alignment, and CTA clarity.`
          : 'Unavailable because AI analysis could not complete.',
      technical: deterministic.scoreExplanations.technical,
      aiSearch:
        aiStatus === 'completed'
          ? 'AI assessment of structured answers, entity clarity, schema, FAQ coverage, and conversational readiness (not live ranking data).'
          : 'Unavailable because AI analysis could not complete.',
      performance: deterministic.scoreExplanations.performance,
    },
    executiveSummary,
    extracted,
    seoIssues: allSeoIssues,
    technicalChecks: deterministic.technicalChecks,
    contentAnalysis,
    keywords,
    keywordClusters,
    aiSearchOptimization,
    recommendations,
    thirtyDayPlan,
    completedTaskIds: [],
  };
}
