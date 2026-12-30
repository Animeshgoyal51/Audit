import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type {
  AiSearchOptimizationData,
  ContentAnalysisData,
  ExtractedWebsiteData,
  KeywordCluster,
  KeywordSuggestion,
  MarketingRecommendation,
  SeoIssue,
  TechnicalCheckItem,
  ThirtyDayPlanItem,
} from '../src/types/audit.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI-powered insights.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const METRIC_NOTE = 'Estimated opportunity – requires external keyword data verification.';

const aiAuditSchema = z.object({
  websiteName: z.string().min(1),
  executiveSummary: z.string().min(10),
  additionalSeoIssues: z
    .array(
      z.object({
        title: z.string(),
        severity: z.enum(['high', 'medium', 'low']),
        explanation: z.string(),
        whyItMatters: z.string(),
        recommendation: z.string(),
        priority: z.enum(['High', 'Medium', 'Low']),
      })
    )
    .default([]),
  contentAnalysis: z.object({
    aiContentScore: z.number().min(0).max(100),
    readabilityLevel: z.string(),
    readabilityAssessment: z.string(),
    userIntentAlignment: z.string(),
    brandMessagingAssessment: z.string(),
    ctaEffectiveness: z.string(),
    contentDepthSummary: z.string(),
    strengths: z.array(z.string()),
    weaknesses: z.array(z.string()),
    improvementSuggestions: z.array(z.string()),
    suggestedHomepageImprovements: z.array(z.string()),
    betterHeadlines: z.array(z.string()),
    improvedCtaCopy: z.array(z.string()),
    missingContentSections: z.array(z.string()),
    blogTopicSuggestions: z.array(z.string()),
    landingPageIdeas: z.array(z.string()),
    copyExamples: z.array(
      z.object({
        area: z.string(),
        currentIssue: z.string(),
        suggestedCopy: z.string(),
        rationale: z.string(),
      })
    ),
  }),
  keywords: z.array(
    z.object({
      keyword: z.string(),
      category: z.enum([
        'primary',
        'secondary',
        'long_tail',
        'commercial',
        'informational',
        'transactional',
        'local',
      ]),
      intent: z.enum(['Informational', 'Commercial', 'Transactional', 'Navigational', 'Local']),
      relevanceScore: z.number().min(0).max(100),
      suggestedContentType: z.string(),
      priority: z.enum(['High', 'Medium', 'Low']),
    })
  ),
  keywordClusters: z.array(
    z.object({
      clusterName: z.string(),
      primaryTheme: z.string(),
      intent: z.string(),
      keywords: z.array(z.string()),
      recommendedPageType: z.string(),
    })
  ),
  aiSearchOptimization: z.object({
    aiSearchReadinessScore: z.number().min(0).max(100),
    summary: z.string(),
    platformGuidance: z.array(
      z.object({
        platform: z.enum(['Google AI Overviews', 'ChatGPT Search', 'Perplexity', 'Microsoft Copilot']),
        readinessNote: z.string(),
        keyAction: z.string(),
      })
    ),
    strengths: z.array(z.string()),
    missingOpportunities: z.array(z.string()),
    recommendedSchemaTypes: z.array(
      z.object({
        schemaType: z.string(),
        reason: z.string(),
        priority: z.enum(['High', 'Medium', 'Low']),
      })
    ),
    faqOpportunities: z.array(
      z.object({
        question: z.string(),
        suggestedAnswerOutline: z.string(),
      })
    ),
    conversationalQueries: z.array(z.string()),
    entityOptimization: z.array(z.string()),
    contentRestructuring: z.array(z.string()),
    customerQuestions: z.array(z.string()),
    signalChecklist: z.array(
      z.object({
        signal: z.string(),
        status: z.enum(['strong', 'partial', 'missing', 'not_verifiable']),
        note: z.string(),
      })
    ),
  }),
  recommendations: z.array(
    z.object({
      title: z.string(),
      channel: z.enum([
        'SEO',
        'Content Marketing',
        'Social Media',
        'Conversion Optimization',
        'Brand Positioning',
        'Local SEO',
        'AI Search Optimization',
      ]),
      horizon: z.enum(['quick_wins', 'medium_term', 'long_term']),
      currentProblem: z.string(),
      proposedAction: z.string(),
      expectedBenefit: z.string(),
      difficulty: z.enum(['Easy', 'Moderate', 'Complex']),
      priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
      timeline: z.string(),
    })
  ),
  thirtyDayPlan: z.array(
    z.object({
      week: z.enum(['Week 1', 'Week 2', 'Week 3', 'Week 4']),
      focus: z.string(),
      tasks: z.array(
        z.object({
          task: z.string(),
          owner: z.string(),
          impact: z.enum(['High', 'Medium', 'Low']),
        })
      ),
    })
  ),
});

const GEMINI_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    websiteName: { type: 'string' },
    executiveSummary: { type: 'string' },
    additionalSeoIssues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          explanation: { type: 'string' },
          whyItMatters: { type: 'string' },
          recommendation: { type: 'string' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
        },
        required: ['title', 'severity', 'explanation', 'whyItMatters', 'recommendation', 'priority'],
      },
    },
    contentAnalysis: {
      type: 'object',
      properties: {
        aiContentScore: { type: 'number' },
        readabilityLevel: { type: 'string' },
        readabilityAssessment: { type: 'string' },
        userIntentAlignment: { type: 'string' },
        brandMessagingAssessment: { type: 'string' },
        ctaEffectiveness: { type: 'string' },
        contentDepthSummary: { type: 'string' },
        strengths: { type: 'array', items: { type: 'string' } },
        weaknesses: { type: 'array', items: { type: 'string' } },
        improvementSuggestions: { type: 'array', items: { type: 'string' } },
        suggestedHomepageImprovements: { type: 'array', items: { type: 'string' } },
        betterHeadlines: { type: 'array', items: { type: 'string' } },
        improvedCtaCopy: { type: 'array', items: { type: 'string' } },
        missingContentSections: { type: 'array', items: { type: 'string' } },
        blogTopicSuggestions: { type: 'array', items: { type: 'string' } },
        landingPageIdeas: { type: 'array', items: { type: 'string' } },
        copyExamples: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              area: { type: 'string' },
              currentIssue: { type: 'string' },
              suggestedCopy: { type: 'string' },
              rationale: { type: 'string' },
            },
            required: ['area', 'currentIssue', 'suggestedCopy', 'rationale'],
          },
        },
      },
      required: [
        'aiContentScore',
        'readabilityLevel',
        'readabilityAssessment',
        'userIntentAlignment',
        'brandMessagingAssessment',
        'ctaEffectiveness',
        'contentDepthSummary',
        'strengths',
        'weaknesses',
        'improvementSuggestions',
        'suggestedHomepageImprovements',
        'betterHeadlines',
        'improvedCtaCopy',
        'missingContentSections',
        'blogTopicSuggestions',
        'landingPageIdeas',
        'copyExamples',
      ],
    },
    keywords: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          keyword: { type: 'string' },
          category: {
            type: 'string',
            enum: ['primary', 'secondary', 'long_tail', 'commercial', 'informational', 'transactional', 'local'],
          },
          intent: {
            type: 'string',
            enum: ['Informational', 'Commercial', 'Transactional', 'Navigational', 'Local'],
          },
          relevanceScore: { type: 'number' },
          suggestedContentType: { type: 'string' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
        },
        required: ['keyword', 'category', 'intent', 'relevanceScore', 'suggestedContentType', 'priority'],
      },
    },
    keywordClusters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          clusterName: { type: 'string' },
          primaryTheme: { type: 'string' },
          intent: { type: 'string' },
          keywords: { type: 'array', items: { type: 'string' } },
          recommendedPageType: { type: 'string' },
        },
        required: ['clusterName', 'primaryTheme', 'intent', 'keywords', 'recommendedPageType'],
      },
    },
    aiSearchOptimization: {
      type: 'object',
      properties: {
        aiSearchReadinessScore: { type: 'number' },
        summary: { type: 'string' },
        platformGuidance: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              platform: {
                type: 'string',
                enum: ['Google AI Overviews', 'ChatGPT Search', 'Perplexity', 'Microsoft Copilot'],
              },
              readinessNote: { type: 'string' },
              keyAction: { type: 'string' },
            },
            required: ['platform', 'readinessNote', 'keyAction'],
          },
        },
        strengths: { type: 'array', items: { type: 'string' } },
        missingOpportunities: { type: 'array', items: { type: 'string' } },
        recommendedSchemaTypes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              schemaType: { type: 'string' },
              reason: { type: 'string' },
              priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
            },
            required: ['schemaType', 'reason', 'priority'],
          },
        },
        faqOpportunities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              suggestedAnswerOutline: { type: 'string' },
            },
            required: ['question', 'suggestedAnswerOutline'],
          },
        },
        conversationalQueries: { type: 'array', items: { type: 'string' } },
        entityOptimization: { type: 'array', items: { type: 'string' } },
        contentRestructuring: { type: 'array', items: { type: 'string' } },
        customerQuestions: { type: 'array', items: { type: 'string' } },
        signalChecklist: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              signal: { type: 'string' },
              status: { type: 'string', enum: ['strong', 'partial', 'missing', 'not_verifiable'] },
              note: { type: 'string' },
            },
            required: ['signal', 'status', 'note'],
          },
        },
      },
      required: [
        'aiSearchReadinessScore',
        'summary',
        'platformGuidance',
        'strengths',
        'missingOpportunities',
        'recommendedSchemaTypes',
        'faqOpportunities',
        'conversationalQueries',
        'entityOptimization',
        'contentRestructuring',
        'customerQuestions',
        'signalChecklist',
      ],
    },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          channel: {
            type: 'string',
            enum: [
              'SEO',
              'Content Marketing',
              'Social Media',
              'Conversion Optimization',
              'Brand Positioning',
              'Local SEO',
              'AI Search Optimization',
            ],
          },
          horizon: { type: 'string', enum: ['quick_wins', 'medium_term', 'long_term'] },
          currentProblem: { type: 'string' },
          proposedAction: { type: 'string' },
          expectedBenefit: { type: 'string' },
          difficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Complex'] },
          priority: { type: 'string', enum: ['Critical', 'High', 'Medium', 'Low'] },
          timeline: { type: 'string' },
        },
        required: [
          'title',
          'channel',
          'horizon',
          'currentProblem',
          'proposedAction',
          'expectedBenefit',
          'difficulty',
          'priority',
          'timeline',
        ],
      },
    },
    thirtyDayPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          week: { type: 'string', enum: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] },
          focus: { type: 'string' },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                task: { type: 'string' },
                owner: { type: 'string' },
                impact: { type: 'string', enum: ['High', 'Medium', 'Low'] },
              },
              required: ['task', 'owner', 'impact'],
            },
          },
        },
        required: ['week', 'focus', 'tasks'],
      },
    },
  },
  required: [
    'websiteName',
    'executiveSummary',
    'additionalSeoIssues',
    'contentAnalysis',
    'keywords',
    'keywordClusters',
    'aiSearchOptimization',
    'recommendations',
    'thirtyDayPlan',
  ],
};

export interface GeminiAuditOutput {
  websiteName: string;
  executiveSummary: string;
  additionalSeoIssues: SeoIssue[];
  contentAnalysis: ContentAnalysisData;
  keywords: KeywordSuggestion[];
  keywordClusters: KeywordCluster[];
  aiSearchOptimization: AiSearchOptimizationData;
  recommendations: MarketingRecommendation[];
  thirtyDayPlan: ThirtyDayPlanItem[];
}

export async function runGeminiWebsiteAudit(
  extracted: ExtractedWebsiteData,
  technicalChecks: TechnicalCheckItem[],
  deterministicIssues: SeoIssue[]
): Promise<GeminiAuditOutput> {
  const ai = getGeminiClient();

  const auditBrief = {
    url: extracted.finalUrl,
    hostname: extracted.hostname,
    statusCode: extracted.statusCode,
    responseTimeMs: extracted.responseTimeMs,
    title: extracted.title,
    metaDescription: extracted.metaDescription,
    canonicalUrl: extracted.canonicalUrl,
    robotsMeta: extracted.robotsMeta,
    language: extracted.language,
    headings: extracted.headings.slice(0, 25),
    h1Count: extracted.h1Count,
    h2Count: extracted.h2Count,
    h3Count: extracted.h3Count,
    wordCount: extracted.wordCount,
    imagesSummary: {
      total: extracted.images.total,
      missingAlt: extracted.images.missingAlt,
      withLazyLoading: extracted.images.withLazyLoading,
    },
    linksSummary: {
      internalCount: extracted.links.internalCount,
      externalCount: extracted.links.externalCount,
      brokenInternalCount: extracted.links.brokenInternalCount,
      socialLinks: extracted.signals.hasSocialLinks,
    },
    schemaDetected: extracted.schema.detectedTypes,
    robotsTxtStatus: extracted.robotsTxt.status,
    sitemapStatus: extracted.sitemapXml.status,
    sitemapUrlCount: extracted.sitemapXml.urlCountEstimate,
    contentSignals: {
      hasFaqSection: extracted.signals.hasFaqSection,
      questionHeadingCount: extracted.signals.questionHeadingCount,
      hasAuthorSignal: extracted.signals.hasAuthorSignal,
      hasContactSignal: extracted.signals.hasContactSignal,
      hasPrivacyPolicyLink: extracted.signals.hasPrivacyPolicyLink,
      hasTermsLink: extracted.signals.hasTermsLink,
    },
    fetchLimitations: extracted.fetchLimitations,
    measuredIssuesSummary: deterministicIssues.slice(0, 12).map((i) => ({
      title: i.title,
      severity: i.severity,
    })),
    failedOrReviewChecks: technicalChecks
      .filter((c) => c.status === 'failed' || c.status === 'needs_review')
      .map((c) => ({ name: c.name, status: c.status, value: c.valueSummary })),
    extractedBodyTextExcerpt: extracted.mainTextExcerpt.slice(0, 4800),
  };

  const systemInstruction = `You are a senior digital marketing strategist, technical SEO specialist, and GEO/AEO (Generative Engine Optimization / Answer Engine Optimization) consultant writing a client-ready audit.
Ground every single observation, rewrite, keyword, and recommendation specifically in the provided extracted website data. Never write generic filler.
Rules:
1. Never invent Google search volumes, CPC, keyword difficulty scores, plagiarism verification, or actual ranking/mention counts in ChatGPT, Perplexity, Google AI Overviews, or Copilot.
2. Distinguish clearly between observed facts on the fetched page and inferred strategic opportunities. If static HTML text is thin or blocked by a firewall, explicitly acknowledge that limitation in your summary and scores.
3. Produce thorough, practical outputs:
   - 3–5 specific additional SEO content/structure issues (beyond the measured ones already listed).
   - Rich content analysis including 3+ practical copy rewrite examples referencing actual page topics/headings, 4+ improved headline ideas, 4+ CTA copy ideas, 5+ blog topic suggestions, and 3+ landing page ideas.
   - 18–24 keyword opportunities spanning all 7 categories (primary, secondary, long_tail, commercial, informational, transactional, local) with realistic relevance scores (0–100).
   - 4 cohesive keyword clusters.
   - Complete AI Search Optimization (GEO/AEO) audit with guidance for all 4 platforms (Google AI Overviews, ChatGPT Search, Perplexity, Microsoft Copilot), 4+ recommended schema types, 4+ FAQ opportunities, 6+ conversational queries, entity & restructuring recommendations, **exactly 10 natural-language questions** potential customers would ask AI search engines when seeking this business's products/services, and an 8-item GEO signal checklist.
   - 9–12 digital marketing recommendations covering SEO, Content Marketing, Social Media, Conversion Optimization, Brand Positioning, Local SEO, and AI Search Optimization, evenly distributed across quick_wins, medium_term, and long_term.
   - A structured 4-week 30-Day Action Plan (Week 1 through Week 4, 3 concrete tasks per week).
4. Write in clear, executive business prose. Never use code-comment prefixes or hype buzzwords.`;

  const prompt = `Analyze the following real extracted website data and technical audit results, and return the complete structured JSON audit:\n\n${JSON.stringify(
    auditBrief,
    null,
    2
  )}`;

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GEMINI_RESPONSE_JSON_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty audit response.');
      }

      const parsedJson = JSON.parse(rawText);
      const validated = aiAuditSchema.parse(parsedJson);

      const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

      return {
        websiteName: validated.websiteName,
        executiveSummary: validated.executiveSummary,
        additionalSeoIssues: validated.additionalSeoIssues.map((item, idx) => ({
          id: `ai-iss-${idx + 1}`,
          title: item.title,
          severity: item.severity,
          explanation: item.explanation,
          whyItMatters: item.whyItMatters,
          affectedPage: extracted.finalUrl,
          recommendation: item.recommendation,
          priority: item.priority,
          source: 'ai',
        })),
        contentAnalysis: {
          ...validated.contentAnalysis,
          aiContentScore: clamp(validated.contentAnalysis.aiContentScore),
          originalitySignalNote:
            'Automated plagiarism or duplicate-content verification is not connected. Originality observations reflect only textual specificity and brand voice cues present on the fetched page.',
        },
        keywords: validated.keywords.map((kw, idx) => ({
          id: `kw-${idx + 1}`,
          keyword: kw.keyword,
          category: kw.category,
          intent: kw.intent,
          relevanceScore: clamp(kw.relevanceScore),
          suggestedContentType: kw.suggestedContentType,
          priority: kw.priority,
          metricNote: METRIC_NOTE,
        })),
        keywordClusters: validated.keywordClusters,
        aiSearchOptimization: {
          ...validated.aiSearchOptimization,
          aiSearchReadinessScore: clamp(validated.aiSearchOptimization.aiSearchReadinessScore),
          customerQuestions: validated.aiSearchOptimization.customerQuestions.slice(0, 10),
          monitoringDisclaimer:
            'AI visibility monitoring is not connected to live citation feeds. Scores and platform guidance evaluate structural content readiness only — not measured mentions or rankings on Google AI Overviews, ChatGPT Search, Perplexity, or Microsoft Copilot.',
        },
        recommendations: validated.recommendations.map((rec, idx) => ({
          id: `rec-${idx + 1}`,
          ...rec,
        })),
        thirtyDayPlan: validated.thirtyDayPlan.map((week, wIdx) => ({
          week: week.week,
          focus: week.focus,
          tasks: week.tasks.map((t, tIdx) => ({
            id: `plan-w${wIdx + 1}-t${tIdx + 1}`,
            task: t.task,
            owner: t.owner,
            impact: t.impact,
          })),
        })),
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : 'Failed to parse AI website audit output.';
  throw new Error(message);
}

const contentIdeasSchema = z.object({
  ideas: z.array(
    z.object({
      title: z.string(),
      format: z.string(),
      targetIntent: z.string(),
      outline: z.array(z.string()),
    })
  ),
});

export async function generateKeywordContentIdeas(
  keywords: string[],
  websiteContext: string
): Promise<Array<{ title: string; format: string; targetIntent: string; outline: string[] }>> {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    store: false,
    system_instruction:
      'You are an editorial SEO strategist. Return 4 concrete, high-value content piece ideas tailored to the requested keywords and website domain.',
    input: `Website context: ${websiteContext}\nKeywords: ${keywords.slice(0, 10).join(', ')}\nGenerate 4 practical content ideas with brief 3-point outlines.`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          ideas: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                format: { type: 'string' },
                targetIntent: { type: 'string' },
                outline: { type: 'array', items: { type: 'string' } },
              },
              required: ['title', 'format', 'targetIntent', 'outline'],
            },
          },
        },
        required: ['ideas'],
      },
    },
    generation_config: { thinking_level: 'low' },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini returned empty content ideas.');
  }
  const parsed = contentIdeasSchema.parse(JSON.parse(text));
  return parsed.ideas;
}
