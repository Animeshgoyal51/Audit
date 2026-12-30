export type ScoreStatusLabel = 'Excellent' | 'Good' | 'Needs Improvement' | 'Critical';

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low' | 'passed';

export type TechnicalCheckStatus = 'passed' | 'failed' | 'needs_review' | 'not_tested';

export type CheckCategory =
  | 'Accessibility'
  | 'Metadata'
  | 'Indexability'
  | 'Structure'
  | 'Mobile'
  | 'Structured Data'
  | 'Performance';

export type KeywordCategory =
  | 'primary'
  | 'secondary'
  | 'long_tail'
  | 'commercial'
  | 'informational'
  | 'transactional'
  | 'local';

export type RecommendationChannel =
  | 'SEO'
  | 'Content Marketing'
  | 'Social Media'
  | 'Conversion Optimization'
  | 'Brand Positioning'
  | 'Local SEO'
  | 'AI Search Optimization';

export type RecommendationHorizon = 'quick_wins' | 'medium_term' | 'long_term';

export type AppPage =
  | 'landing'
  | 'dashboard'
  | 'new-audit'
  | 'results'
  | 'seo'
  | 'content'
  | 'keywords'
  | 'technical'
  | 'ai-search'
  | 'recommendations'
  | 'history'
  | 'reports'
  | 'settings';

export interface ScoreBreakdownItem {
  key: 'overall' | 'seo' | 'content' | 'technical' | 'aiSearch' | 'performance';
  label: string;
  score: number;
  status: ScoreStatusLabel;
  explanation: string;
  source: 'measured' | 'hybrid' | 'ai';
}

export interface ExtractedImageInfo {
  src: string;
  alt: string;
  hasAlt: boolean;
  hasLazyLoading: boolean;
  hasDimensions: boolean;
}

export interface ExtractedLinkInfo {
  href: string;
  text: string;
  type: 'internal' | 'external';
  status?: number | 'error' | 'timeout' | 'unchecked';
}

export interface HeadingItem {
  level: 1 | 2 | 3;
  text: string;
}

export interface ExtractedWebsiteData {
  requestedUrl: string;
  finalUrl: string;
  hostname: string;
  protocol: string;
  httpToHttpsRedirect: boolean | null;
  redirectChain: string[];
  statusCode: number | null;
  contentType: string;
  responseTimeMs: number | null;
  htmlSizeBytes: number;
  title: string;
  titleLength: number;
  metaDescription: string;
  metaDescriptionLength: number;
  canonicalUrl: string;
  robotsMeta: string;
  viewportMeta: string;
  language: string;
  charset: string;
  openGraph: Record<string, string>;
  twitterCard: Record<string, string>;
  headings: HeadingItem[];
  h1Count: number;
  h2Count: number;
  h3Count: number;
  headingHierarchyValid: boolean;
  wordCount: number;
  mainTextExcerpt: string;
  images: {
    total: number;
    missingAlt: number;
    withEmptyAlt: number;
    withLazyLoading: number;
    samples: ExtractedImageInfo[];
  };
  links: {
    internalCount: number;
    externalCount: number;
    brokenInternalChecked: number;
    brokenInternalCount: number;
    brokenExternalChecked: number;
    brokenExternalCount: number;
    samples: ExtractedLinkInfo[];
  };
  schema: {
    jsonLdCount: number;
    microdataCount: number;
    detectedTypes: string[];
    hasOrganization: boolean;
    hasProduct: boolean;
    hasArticle: boolean;
    hasBreadcrumb: boolean;
    hasFaq: boolean;
    rawSnippets: string[];
  };
  robotsTxt: {
    status: 'found' | 'missing' | 'blocked' | 'error';
    statusCode: number | null;
    url: string;
    hasSitemapDirective: boolean;
    blocksAllCrawlers: boolean;
    sitemapUrls: string[];
  };
  sitemapXml: {
    status: 'found' | 'missing' | 'blocked' | 'error';
    statusCode: number | null;
    url: string;
    urlCountEstimate: number;
  };
  signals: {
    hasFaqSection: boolean;
    questionHeadingCount: number;
    hasAuthorSignal: boolean;
    hasContactSignal: boolean;
    hasPrivacyPolicyLink: boolean;
    hasTermsLink: boolean;
    hasSocialLinks: string[];
    hasCanonicalMatch: boolean | null;
    renderBlockingScripts: number;
    inlineStyleCount: number;
    totalScriptTags: number;
    totalStylesheetLinks: number;
    hasCleanUrlStructure: boolean;
    hasSemanticLandmarks: boolean;
    hasHstsHeader: boolean;
    hasCompressionHeader: boolean;
  };
  fetchLimitations: string[];
}

export interface SeoIssue {
  id: string;
  title: string;
  severity: IssueSeverity;
  explanation: string;
  whyItMatters: string;
  affectedPage: string;
  recommendation: string;
  priority: 'Immediate' | 'High' | 'Medium' | 'Low' | 'Maintained';
  source: 'measured' | 'ai';
}

export interface TechnicalCheckItem {
  id: string;
  category: CheckCategory;
  name: string;
  status: TechnicalCheckStatus;
  valueSummary: string;
  explanation: string;
  suggestedFix: string;
  dataSource: 'direct_fetch' | 'html_parse' | 'link_sample' | 'unavailable_provider';
}

export interface ContentAnalysisData {
  aiContentScore: number;
  readabilityLevel: string;
  readabilityAssessment: string;
  userIntentAlignment: string;
  brandMessagingAssessment: string;
  originalitySignalNote: string;
  ctaEffectiveness: string;
  contentDepthSummary: string;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  suggestedHomepageImprovements: string[];
  betterHeadlines: string[];
  improvedCtaCopy: string[];
  missingContentSections: string[];
  blogTopicSuggestions: string[];
  landingPageIdeas: string[];
  copyExamples: Array<{
    area: string;
    currentIssue: string;
    suggestedCopy: string;
    rationale: string;
  }>;
}

export interface KeywordSuggestion {
  id: string;
  keyword: string;
  category: KeywordCategory;
  intent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational' | 'Local';
  relevanceScore: number;
  suggestedContentType: string;
  priority: 'High' | 'Medium' | 'Low';
  metricNote: string;
}

export interface KeywordCluster {
  clusterName: string;
  primaryTheme: string;
  intent: string;
  keywords: string[];
  recommendedPageType: string;
}

export interface AiSearchOptimizationData {
  aiSearchReadinessScore: number;
  summary: string;
  platformGuidance: Array<{
    platform: 'Google AI Overviews' | 'ChatGPT Search' | 'Perplexity' | 'Microsoft Copilot';
    readinessNote: string;
    keyAction: string;
  }>;
  strengths: string[];
  missingOpportunities: string[];
  recommendedSchemaTypes: Array<{
    schemaType: string;
    reason: string;
    priority: 'High' | 'Medium' | 'Low';
  }>;
  faqOpportunities: Array<{
    question: string;
    suggestedAnswerOutline: string;
  }>;
  conversationalQueries: string[];
  entityOptimization: string[];
  contentRestructuring: string[];
  customerQuestions: string[];
  signalChecklist: Array<{
    signal: string;
    status: 'strong' | 'partial' | 'missing' | 'not_verifiable';
    note: string;
  }>;
  monitoringDisclaimer: string;
}

export interface MarketingRecommendation {
  id: string;
  title: string;
  channel: RecommendationChannel;
  horizon: RecommendationHorizon;
  currentProblem: string;
  proposedAction: string;
  expectedBenefit: string;
  difficulty: 'Easy' | 'Moderate' | 'Complex';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  timeline: string;
}

export interface ThirtyDayPlanItem {
  week: 'Week 1' | 'Week 2' | 'Week 3' | 'Week 4';
  focus: string;
  tasks: Array<{
    id: string;
    task: string;
    owner: string;
    impact: 'High' | 'Medium' | 'Low';
  }>;
}

export interface AuditScores {
  overall: number;
  seo: number;
  content: number;
  technical: number;
  aiSearch: number;
  performance: number;
}

export interface AuditRecord {
  id: string;
  url: string;
  websiteName: string;
  auditedAt: string;
  isDemo: boolean;
  demoDisclaimer?: string;
  aiStatus: 'completed' | 'partial' | 'unavailable';
  aiErrorMessage?: string;
  scores: AuditScores;
  scoreExplanations: Record<keyof AuditScores, string>;
  executiveSummary: string;
  extracted: ExtractedWebsiteData;
  seoIssues: SeoIssue[];
  technicalChecks: TechnicalCheckItem[];
  contentAnalysis: ContentAnalysisData;
  keywords: KeywordSuggestion[];
  keywordClusters: KeywordCluster[];
  aiSearchOptimization: AiSearchOptimizationData;
  recommendations: MarketingRecommendation[];
  thirtyDayPlan: ThirtyDayPlanItem[];
  completedTaskIds: string[];
}

export interface AuditProgressEvent {
  step: number;
  totalSteps: number;
  stage: string;
  detail: string;
  status: 'running' | 'done' | 'warning' | 'error';
  result?: AuditRecord;
  error?: string;
}

export interface AppSettings {
  userName: string;
  userRole: string;
  agencyName: string;
  reportFooterNote: string;
  defaultRegion: string;
  showMeasuredAiLabels: boolean;
}

export interface AuditHistorySummary {
  id: string;
  url: string;
  websiteName: string;
  auditedAt: string;
  isDemo: boolean;
  scores: AuditScores;
  issueCount: number;
}
