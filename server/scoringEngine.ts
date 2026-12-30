import type {
  ExtractedWebsiteData,
  SeoIssue,
  TechnicalCheckItem,
} from '../src/types/audit.ts';

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export interface DeterministicAuditResult {
  technicalScore: number;
  seoBaseScore: number;
  performanceScore: number;
  seoIssues: SeoIssue[];
  technicalChecks: TechnicalCheckItem[];
  scoreExplanations: {
    technical: string;
    seoBase: string;
    performance: string;
  };
}

export function runDeterministicAudit(data: ExtractedWebsiteData): DeterministicAuditResult {
  const issues: SeoIssue[] = [];
  const checks: TechnicalCheckItem[] = [];
  const pageLabel = data.finalUrl;

  let techPoints = 0;
  let techMax = 0;
  const recordTech = (passed: boolean, weight: number, partial = 0) => {
    techMax += weight;
    techPoints += passed ? weight : weight * partial;
  };

  let seoPoints = 0;
  let seoMax = 0;
  const recordSeo = (passed: boolean, weight: number, partial = 0) => {
    seoMax += weight;
    seoPoints += passed ? weight : weight * partial;
  };

  let perfPoints = 0;
  let perfMax = 0;
  const recordPerf = (passed: boolean, weight: number, partial = 0) => {
    perfMax += weight;
    perfPoints += passed ? weight : weight * partial;
  };

  // --- ACCESSIBILITY ---
  const isHttps = data.protocol === 'https:';
  recordTech(isHttps, 12);
  checks.push({
    id: 'chk-https',
    category: 'Accessibility',
    name: 'HTTPS Availability',
    status: isHttps ? 'passed' : 'failed',
    valueSummary: isHttps ? 'Served over HTTPS' : 'Insecure HTTP protocol',
    explanation: isHttps
      ? 'The website encrypts visitor traffic using HTTPS.'
      : 'The website responded over unencrypted HTTP instead of HTTPS.',
    suggestedFix: isHttps
      ? 'Maintain automatic TLS certificate renewal and HSTS headers.'
      : 'Install a valid TLS/SSL certificate and serve all pages exclusively over HTTPS.',
    dataSource: 'direct_fetch',
  });
  if (!isHttps) {
    issues.push({
      id: 'iss-https',
      title: 'Website Not Served Over HTTPS',
      severity: 'critical',
      explanation: `The final URL (${data.finalUrl}) uses unencrypted HTTP.`,
      whyItMatters: 'Search engines prefer secure HTTPS sites and browsers warn users about insecure pages.',
      affectedPage: pageLabel,
      recommendation: 'Enable an SSL/TLS certificate and redirect all HTTP requests permanently (301) to HTTPS.',
      priority: 'Immediate',
      source: 'measured',
    });
  }

  checks.push({
    id: 'chk-http-redirect',
    category: 'Accessibility',
    name: 'HTTP to HTTPS Redirect',
    status:
      data.httpToHttpsRedirect === true
        ? 'passed'
        : data.httpToHttpsRedirect === false
        ? 'failed'
        : 'not_tested',
    valueSummary:
      data.httpToHttpsRedirect === true
        ? 'Redirects to HTTPS'
        : data.httpToHttpsRedirect === false
        ? 'No redirect detected'
        : 'Could not verify port 80',
    explanation:
      data.httpToHttpsRedirect === true
        ? 'Requests to the HTTP version redirect securely to HTTPS.'
        : data.httpToHttpsRedirect === false
        ? 'The HTTP version did not redirect automatically to HTTPS.'
        : 'Port 80 could not be probed from this network environment.',
    suggestedFix: 'Configure a 301 permanent redirect at your web server or CDN from http:// to https://.',
    dataSource: 'direct_fetch',
  });

  const statusOk = data.statusCode !== null && data.statusCode >= 200 && data.statusCode < 300;
  recordTech(statusOk, 12, data.statusCode === 403 ? 0.3 : 0);
  checks.push({
    id: 'chk-status-code',
    category: 'Accessibility',
    name: 'HTTP Response Status',
    status: statusOk ? 'passed' : data.statusCode === 403 || data.statusCode === 429 ? 'needs_review' : 'failed',
    valueSummary: data.statusCode ? `HTTP ${data.statusCode}` : 'No response',
    explanation: statusOk
      ? 'The page returned a healthy 2xx status code.'
      : `The server responded with HTTP ${data.statusCode ?? 'unknown'}.`,
    suggestedFix: statusOk
      ? 'No action required.'
      : 'Ensure public landing pages return HTTP 200 OK without bot challenges or broken server routes.',
    dataSource: 'direct_fetch',
  });

  const cleanRedirects = data.redirectChain.length <= 1;
  recordTech(cleanRedirects, 6, data.redirectChain.length === 2 ? 0.6 : 0.2);
  checks.push({
    id: 'chk-redirects',
    category: 'Accessibility',
    name: 'Redirect Chain Length',
    status: cleanRedirects ? 'passed' : 'needs_review',
    valueSummary: `${data.redirectChain.length} hop(s)`,
    explanation: cleanRedirects
      ? 'Minimal or zero redirects before reaching the destination URL.'
      : `The URL passed through ${data.redirectChain.length} redirects before resolving.`,
    suggestedFix: 'Point internal links and canonical URLs directly to the final HTTPS URL to reduce redirect hops.',
    dataSource: 'direct_fetch',
  });

  // --- METADATA ---
  const hasTitle = data.titleLength > 0;
  const goodTitleLength = data.titleLength >= 30 && data.titleLength <= 65;
  recordSeo(goodTitleLength, 14, hasTitle ? 0.55 : 0);
  recordTech(hasTitle, 8);
  checks.push({
    id: 'chk-title',
    category: 'Metadata',
    name: 'Title Tag',
    status: goodTitleLength ? 'passed' : hasTitle ? 'needs_review' : 'failed',
    valueSummary: hasTitle ? `${data.titleLength} chars` : 'Missing',
    explanation: hasTitle
      ? `Detected title: "${data.title.slice(0, 90)}" (${data.titleLength} characters).`
      : 'No <title> tag was found on this page.',
    suggestedFix: 'Write a unique, keyword-relevant title tag between 30 and 60 characters.',
    dataSource: 'html_parse',
  });
  if (!hasTitle) {
    issues.push({
      id: 'iss-title-missing',
      title: 'Missing Title Tag',
      severity: 'critical',
      explanation: 'The HTML document does not contain a <title> tag.',
      whyItMatters: 'Title tags are one of the strongest on-page relevance signals and form the clickable headline in search results.',
      affectedPage: pageLabel,
      recommendation: 'Add a descriptive <title> tag (50–60 characters) summarizing the primary offering and brand name.',
      priority: 'Immediate',
      source: 'measured',
    });
  } else if (!goodTitleLength) {
    issues.push({
      id: 'iss-title-length',
      title: data.titleLength < 30 ? 'Title Tag Is Too Short' : 'Title Tag May Be Truncated in Search',
      severity: 'medium',
      explanation: `The current title is ${data.titleLength} characters ("${data.title.slice(0, 75)}").`,
      whyItMatters: 'Optimal titles (30–65 characters) communicate value clearly without being cut off on desktop or mobile results.',
      affectedPage: pageLabel,
      recommendation: 'Refine the title to stay around 50–60 characters while keeping the primary topic near the front.',
      priority: 'Medium',
      source: 'measured',
    });
  } else {
    issues.push({
      id: 'iss-title-ok',
      title: 'Title Tag Present and Well-Sized',
      severity: 'passed',
      explanation: `Title tag length (${data.titleLength} chars) falls within the recommended range.`,
      whyItMatters: 'A clear, right-sized title helps both search engines and visitors understand the page instantly.',
      affectedPage: pageLabel,
      recommendation: 'Review periodically to ensure strong alignment with target commercial queries.',
      priority: 'Maintained',
      source: 'measured',
    });
  }

  const hasDesc = data.metaDescriptionLength > 0;
  const goodDesc = data.metaDescriptionLength >= 110 && data.metaDescriptionLength <= 165;
  recordSeo(goodDesc, 12, hasDesc ? 0.6 : 0);
  recordTech(hasDesc, 6);
  checks.push({
    id: 'chk-meta-desc',
    category: 'Metadata',
    name: 'Meta Description',
    status: goodDesc ? 'passed' : hasDesc ? 'needs_review' : 'failed',
    valueSummary: hasDesc ? `${data.metaDescriptionLength} chars` : 'Missing',
    explanation: hasDesc
      ? `Meta description detected (${data.metaDescriptionLength} characters).`
      : 'No meta description tag was found.',
    suggestedFix: 'Write a compelling 120–155 character summary encouraging qualified clicks from search results.',
    dataSource: 'html_parse',
  });
  if (!hasDesc) {
    issues.push({
      id: 'iss-meta-desc-missing',
      title: 'Missing Meta Description',
      severity: 'high',
      explanation: 'No <meta name="description"> tag was detected in the page HTML.',
      whyItMatters: 'Search engines may generate an unsuitable snippet from random body copy, lowering click-through rates.',
      affectedPage: pageLabel,
      recommendation: 'Add a unique 120–155 character meta description that clearly summarizes the page and invites action.',
      priority: 'High',
      source: 'measured',
    });
  } else if (!goodDesc) {
    issues.push({
      id: 'iss-meta-desc-len',
      title: data.metaDescriptionLength < 110 ? 'Short Meta Description' : 'Meta Description Exceeds Ideal Length',
      severity: 'low',
      explanation: `Current meta description is ${data.metaDescriptionLength} characters.`,
      whyItMatters: 'Descriptions that are too short miss persuasive context; long ones risk truncation in snippets.',
      affectedPage: pageLabel,
      recommendation: 'Adjust the description to 120–155 characters with a clear benefit and soft call to action.',
      priority: 'Low',
      source: 'measured',
    });
  }

  const hasCanonical = Boolean(data.canonicalUrl);
  recordTech(hasCanonical, 8);
  recordSeo(hasCanonical, 6);
  checks.push({
    id: 'chk-canonical',
    category: 'Metadata',
    name: 'Canonical Tag',
    status: hasCanonical ? (data.signals.hasCanonicalMatch === false ? 'needs_review' : 'passed') : 'failed',
    valueSummary: hasCanonical ? (data.signals.hasCanonicalMatch === false ? 'Points to different URL' : 'Present & self-referencing') : 'Missing',
    explanation: hasCanonical
      ? `Canonical URL is set to ${data.canonicalUrl}.`
      : 'No <link rel="canonical"> tag was found.',
    suggestedFix: 'Add a self-referencing canonical link tag on every indexable page to prevent duplicate URL ambiguity.',
    dataSource: 'html_parse',
  });
  if (!hasCanonical) {
    issues.push({
      id: 'iss-canonical',
      title: 'Missing Canonical URL Tag',
      severity: 'medium',
      explanation: 'The page does not specify a canonical URL.',
      whyItMatters: 'Query parameters or trailing slash variants can split ranking signals without a canonical hint.',
      affectedPage: pageLabel,
      recommendation: `Add <link rel="canonical" href="${data.finalUrl}" /> inside the document <head>.`,
      priority: 'Medium',
      source: 'measured',
    });
  }

  const hasNoindex = /noindex/i.test(data.robotsMeta);
  recordTech(!hasNoindex, 10);
  checks.push({
    id: 'chk-robots-meta',
    category: 'Metadata',
    name: 'Robots Meta Tag',
    status: hasNoindex ? 'failed' : 'passed',
    valueSummary: data.robotsMeta || 'Default (index, follow)',
    explanation: hasNoindex
      ? `Page contains a "noindex" directive: "${data.robotsMeta}".`
      : 'No blocking robots meta directive was detected.',
    suggestedFix: hasNoindex
      ? 'Remove "noindex" if this page should appear in search engine results.'
      : 'Keep default indexability settings for public pages.',
    dataSource: 'html_parse',
  });
  if (hasNoindex) {
    issues.push({
      id: 'iss-noindex',
      title: 'Noindex Directive Detected',
      severity: 'critical',
      explanation: `Meta robots specifies "${data.robotsMeta}".`,
      whyItMatters: 'A noindex directive instructs search engines to exclude this page from search results entirely.',
      affectedPage: pageLabel,
      recommendation: 'Verify whether exclusion is intentional; otherwise remove the noindex directive immediately.',
      priority: 'Immediate',
      source: 'measured',
    });
  }

  // Open Graph check
  const hasOg = Boolean(data.openGraph['og:title'] && (data.openGraph['og:description'] || data.openGraph['og:image']));
  recordSeo(hasOg, 6, Object.keys(data.openGraph).length > 0 ? 0.5 : 0);
  if (!hasOg) {
    issues.push({
      id: 'iss-og-tags',
      title: 'Incomplete Open Graph Social Tags',
      severity: 'low',
      explanation: `Detected ${Object.keys(data.openGraph).length} Open Graph meta tags.`,
      whyItMatters: 'Open Graph metadata controls how links preview when shared across LinkedIn, Slack, Facebook, and messaging apps.',
      affectedPage: pageLabel,
      recommendation: 'Define og:title, og:description, og:image (1200x630), and og:url in the document head.',
      priority: 'Low',
      source: 'measured',
    });
  }

  // --- INDEXABILITY ---
  const robotsOk = data.robotsTxt.status === 'found' && !data.robotsTxt.blocksAllCrawlers;
  recordTech(robotsOk, 8, data.robotsTxt.status === 'error' ? 0.5 : 0);
  checks.push({
    id: 'chk-robots-txt',
    category: 'Indexability',
    name: 'Robots.txt Availability',
    status:
      data.robotsTxt.status === 'found'
        ? data.robotsTxt.blocksAllCrawlers
          ? 'failed'
          : 'passed'
        : data.robotsTxt.status === 'missing'
        ? 'needs_review'
        : 'not_tested',
    valueSummary:
      data.robotsTxt.status === 'found'
        ? data.robotsTxt.blocksAllCrawlers
          ? 'Blocks all crawlers'
          : 'Found & permissive'
        : data.robotsTxt.status === 'missing'
        ? 'Not found (404)'
        : 'Could not retrieve',
    explanation:
      data.robotsTxt.status === 'found'
        ? data.robotsTxt.blocksAllCrawlers
          ? 'robots.txt contains Disallow: / for User-agent: *.'
          : `Accessible at ${data.robotsTxt.url}.`
        : 'robots.txt was not found or could not be fetched.',
    suggestedFix: data.robotsTxt.blocksAllCrawlers
      ? 'Remove "Disallow: /" unless the site should remain completely hidden from search engines.'
      : 'Publish a clean robots.txt referencing your XML sitemap location.',
    dataSource: 'direct_fetch',
  });
  if (data.robotsTxt.blocksAllCrawlers) {
    issues.push({
      id: 'iss-robots-block',
      title: 'Robots.txt Blocks All Crawlers',
      severity: 'critical',
      explanation: 'Your robots.txt file includes a site-wide Disallow: / rule for wildcard user agents.',
      whyItMatters: 'Search engines will respect this directive and avoid crawling your website.',
      affectedPage: data.robotsTxt.url,
      recommendation: 'Update robots.txt to allow crawling of public pages and specify your Sitemap URL.',
      priority: 'Immediate',
      source: 'measured',
    });
  }

  const sitemapFound = data.sitemapXml.status === 'found';
  recordTech(sitemapFound, 8, data.sitemapXml.status === 'error' ? 0.5 : 0);
  checks.push({
    id: 'chk-sitemap',
    category: 'Indexability',
    name: 'XML Sitemap',
    status: sitemapFound ? 'passed' : data.sitemapXml.status === 'missing' ? 'failed' : 'not_tested',
    valueSummary: sitemapFound ? `Found (${data.sitemapXml.urlCountEstimate} URLs)` : data.sitemapXml.status === 'missing' ? 'Missing' : 'Not verified',
    explanation: sitemapFound
      ? `Valid XML sitemap found at ${data.sitemapXml.url} with ${data.sitemapXml.urlCountEstimate} <loc> entries.`
      : 'No valid XML sitemap was found at standard paths or inside robots.txt.',
    suggestedFix: 'Generate an XML sitemap listing canonical, indexable URLs and submit it in Google Search Console.',
    dataSource: 'direct_fetch',
  });
  if (data.sitemapXml.status === 'missing') {
    issues.push({
      id: 'iss-sitemap-missing',
      title: 'XML Sitemap Not Found',
      severity: 'high',
      explanation: `Checked ${data.sitemapXml.url} without finding a valid XML sitemap.`,
      whyItMatters: 'XML sitemaps help search engines discover new and updated pages efficiently.',
      affectedPage: data.sitemapXml.url,
      recommendation: 'Create an auto-updating /sitemap.xml file and link it inside robots.txt.',
      priority: 'High',
      source: 'measured',
    });
  }

  checks.push({
    id: 'chk-noindex-summary',
    category: 'Indexability',
    name: 'Indexability Status',
    status: hasNoindex || data.robotsTxt.blocksAllCrawlers ? 'failed' : 'passed',
    valueSummary: hasNoindex || data.robotsTxt.blocksAllCrawlers ? 'Blocked from indexing' : 'Indexable',
    explanation: hasNoindex || data.robotsTxt.blocksAllCrawlers
      ? 'At least one crawl or index blocker is active on this URL.'
      : 'Neither robots.txt nor meta robots blocks indexing of this page.',
    suggestedFix: 'Keep public conversion pages indexable and restrict only staging or private pages.',
    dataSource: 'html_parse',
  });

  // --- STRUCTURE ---
  const oneH1 = data.h1Count === 1;
  recordSeo(oneH1, 14, data.h1Count > 1 ? 0.6 : 0);
  recordTech(data.h1Count >= 1, 6);
  checks.push({
    id: 'chk-headings',
    category: 'Structure',
    name: 'Heading Hierarchy (H1–H3)',
    status: oneH1 && data.headingHierarchyValid ? 'passed' : data.h1Count === 0 ? 'failed' : 'needs_review',
    valueSummary: `${data.h1Count} H1 · ${data.h2Count} H2 · ${data.h3Count} H3`,
    explanation:
      data.h1Count === 0
        ? 'No H1 heading was detected on the page.'
        : data.headingHierarchyValid
        ? 'Clear heading sequence starting with a single H1.'
        : `Heading count: ${data.h1Count} H1, ${data.h2Count} H2, ${data.h3Count} H3. Hierarchy may skip levels or use multiple H1s.`,
    suggestedFix: 'Use one descriptive H1 for the primary page topic, followed by logically nested H2 and H3 subheadings.',
    dataSource: 'html_parse',
  });
  if (data.h1Count === 0) {
    issues.push({
      id: 'iss-h1-missing',
      title: 'Missing H1 Heading',
      severity: 'high',
      explanation: 'No visible <h1> element was found in the HTML document.',
      whyItMatters: 'The H1 establishes primary topic clarity for visitors, screen readers, and search crawlers.',
      affectedPage: pageLabel,
      recommendation: 'Add a single, clear H1 heading summarizing the core value proposition and primary keyword.',
      priority: 'High',
      source: 'measured',
    });
  } else if (data.h1Count > 1) {
    issues.push({
      id: 'iss-h1-multiple',
      title: 'Multiple H1 Headings Detected',
      severity: 'medium',
      explanation: `Found ${data.h1Count} separate H1 elements on the page.`,
      whyItMatters: 'A single H1 clarifies the main subject of the page and improves document structure for assistive tools.',
      affectedPage: pageLabel,
      recommendation: 'Keep one primary H1 and demote secondary section titles to H2.',
      priority: 'Medium',
      source: 'measured',
    });
  }

  // Image alt attributes
  const allAltsOk = data.images.total === 0 || data.images.missingAlt === 0;
  const altRatio = data.images.total === 0 ? 1 : (data.images.total - data.images.missingAlt) / data.images.total;
  recordSeo(allAltsOk, 10, altRatio);
  recordTech(allAltsOk, 6, altRatio);
  checks.push({
    id: 'chk-img-alt',
    category: 'Structure',
    name: 'Image Alt Attributes',
    status: allAltsOk ? 'passed' : data.images.missingAlt > 3 ? 'failed' : 'needs_review',
    valueSummary: data.images.total === 0 ? 'No <img> tags found' : `${data.images.missingAlt} missing of ${data.images.total}`,
    explanation:
      data.images.total === 0
        ? 'No standard <img> elements were detected in the initial HTML.'
        : `${data.images.missingAlt} out of ${data.images.total} images are missing an alt attribute.`,
    suggestedFix: 'Add concise, descriptive alt text to informative images and empty alt="" to purely decorative ones.',
    dataSource: 'html_parse',
  });
  if (data.images.missingAlt > 0) {
    issues.push({
      id: 'iss-img-alt',
      title: `Missing Image Alt Text (${data.images.missingAlt} Images)`,
      severity: data.images.missingAlt >= 5 ? 'high' : 'medium',
      explanation: `${data.images.missingAlt} of ${data.images.total} detected images lack an alt attribute.`,
      whyItMatters: 'Alt text supports accessibility, image search visibility, and semantic context for crawlers.',
      affectedPage: pageLabel,
      recommendation: 'Provide concise, descriptive alt attributes describing each meaningful image.',
      priority: data.images.missingAlt >= 5 ? 'High' : 'Medium',
      source: 'measured',
    });
  }

  // Internal & external links
  const hasInternalLinks = data.links.internalCount >= 3;
  recordSeo(hasInternalLinks, 10, data.links.internalCount > 0 ? 0.5 : 0);
  checks.push({
    id: 'chk-internal-links',
    category: 'Structure',
    name: 'Internal Linking',
    status: hasInternalLinks ? 'passed' : 'needs_review',
    valueSummary: `${data.links.internalCount} internal · ${data.links.externalCount} external`,
    explanation: `Found ${data.links.internalCount} unique internal links and ${data.links.externalCount} external links on this page.`,
    suggestedFix: 'Link contextually to related service, product, and educational pages using descriptive anchor text.',
    dataSource: 'html_parse',
  });

  checks.push({
    id: 'chk-broken-internal',
    category: 'Structure',
    name: 'Broken Internal Links (Sample)',
    status:
      data.links.brokenInternalChecked === 0
        ? 'not_tested'
        : data.links.brokenInternalCount === 0
        ? 'passed'
        : 'failed',
    valueSummary:
      data.links.brokenInternalChecked === 0
        ? 'No links sampled'
        : `${data.links.brokenInternalCount} broken of ${data.links.brokenInternalChecked} checked`,
    explanation:
      data.links.brokenInternalChecked === 0
        ? 'Not enough internal links were available to sample.'
        : `Sampled ${data.links.brokenInternalChecked} internal link(s); ${data.links.brokenInternalCount} returned HTTP 4xx/5xx.`,
    suggestedFix: 'Run a full-site crawl periodically and fix or redirect any 404/500 internal links.',
    dataSource: 'link_sample',
  });
  if (data.links.brokenInternalCount > 0) {
    issues.push({
      id: 'iss-broken-internal',
      title: 'Broken Internal Link(s) Detected in Sample',
      severity: 'high',
      explanation: `${data.links.brokenInternalCount} of ${data.links.brokenInternalChecked} sampled internal links returned an error status.`,
      whyItMatters: 'Broken links frustrate visitors and waste crawl budget.',
      affectedPage: pageLabel,
      recommendation: 'Update or remove broken internal URLs and add 301 redirects where pages have moved.',
      priority: 'High',
      source: 'measured',
    });
  }

  checks.push({
    id: 'chk-broken-external',
    category: 'Structure',
    name: 'Broken External Links (Sample)',
    status:
      data.links.brokenExternalChecked === 0
        ? 'not_tested'
        : data.links.brokenExternalCount === 0
        ? 'passed'
        : 'needs_review',
    valueSummary:
      data.links.brokenExternalChecked === 0
        ? 'No external links sampled'
        : `${data.links.brokenExternalCount} error of ${data.links.brokenExternalChecked} checked`,
    explanation:
      data.links.brokenExternalChecked === 0
        ? 'No external links were available to sample.'
        : `Sampled ${data.links.brokenExternalChecked} external link(s); note that some third-party servers block HEAD probes.`,
    suggestedFix: 'Verify flagged outbound links manually in a browser and replace dead references.',
    dataSource: 'link_sample',
  });

  checks.push({
    id: 'chk-url-structure',
    category: 'Structure',
    name: 'Clean URL Structure',
    status: data.signals.hasCleanUrlStructure ? 'passed' : 'needs_review',
    valueSummary: data.signals.hasCleanUrlStructure ? 'Readable path' : 'Contains long query/IDs',
    explanation: data.signals.hasCleanUrlStructure
      ? 'The URL uses a readable, human-friendly structure without excessive parameters.'
      : 'The URL includes query parameters, underscores, or long numeric identifiers.',
    suggestedFix: 'Prefer short, lowercase, hyphen-separated slugs that reflect page hierarchy.',
    dataSource: 'html_parse',
  });

  // Word count / content depth signal
  const adequateWords = data.wordCount >= 300;
  recordSeo(adequateWords, 14, data.wordCount >= 120 ? 0.55 : data.wordCount > 30 ? 0.25 : 0);
  if (data.wordCount < 200) {
    issues.push({
      id: 'iss-thin-content',
      title: 'Limited Static HTML Word Count',
      severity: data.wordCount < 60 ? 'high' : 'medium',
      explanation: `Extracted approximately ${data.wordCount} readable words from the initial HTML response.`,
      whyItMatters: 'Search engines and AI answer engines rely on clear, substantive text to understand topical relevance. Client-rendered apps may also hide text from lightweight crawlers.',
      affectedPage: pageLabel,
      recommendation: 'Ensure primary copy is server-rendered (SSR/SSG) and clearly answers core visitor questions.',
      priority: data.wordCount < 60 ? 'High' : 'Medium',
      source: 'measured',
    });
  }

  // --- MOBILE ---
  const hasViewport = data.viewportMeta.toLowerCase().includes('width=device-width');
  recordTech(hasViewport, 8);
  checks.push({
    id: 'chk-viewport',
    category: 'Mobile',
    name: 'Viewport Meta Tag',
    status: hasViewport ? 'passed' : 'failed',
    valueSummary: data.viewportMeta || 'Missing',
    explanation: hasViewport
      ? 'Responsive viewport meta tag (width=device-width) is properly configured.'
      : 'Missing or non-responsive viewport meta tag.',
    suggestedFix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0" /> to your HTML head.',
    dataSource: 'html_parse',
  });
  if (!hasViewport) {
    issues.push({
      id: 'iss-viewport',
      title: 'Missing Responsive Viewport Meta Tag',
      severity: 'high',
      explanation: 'The HTML head does not declare width=device-width in a viewport meta tag.',
      whyItMatters: 'Pages without a mobile viewport render zoomed out on phones, hurting usability and mobile-first indexing.',
      affectedPage: pageLabel,
      recommendation: 'Include <meta name="viewport" content="width=device-width, initial-scale=1" /> on all templates.',
      priority: 'High',
      source: 'measured',
    });
  }

  checks.push({
    id: 'chk-responsive-render',
    category: 'Mobile',
    name: 'Live Mobile Viewport Rendering',
    status: 'not_tested',
    valueSummary: 'Requires headless browser',
    explanation: 'Visual tap-target spacing, horizontal overflow, and mobile layout rendering require a browser rendering check.',
    suggestedFix: 'Test the live URL in Chrome DevTools Device Mode or Google Search Console Mobile Usability reports.',
    dataSource: 'unavailable_provider',
  });

  // --- STRUCTURED DATA ---
  const hasSchema = data.schema.jsonLdCount > 0 || data.schema.microdataCount > 0;
  recordTech(hasSchema, 8);
  recordSeo(hasSchema, 8);
  checks.push({
    id: 'chk-schema-any',
    category: 'Structured Data',
    name: 'JSON-LD / Schema Markup',
    status: hasSchema ? 'passed' : 'failed',
    valueSummary: hasSchema ? data.schema.detectedTypes.slice(0, 3).join(', ') || 'Detected' : 'None detected',
    explanation: hasSchema
      ? `Detected ${data.schema.jsonLdCount} JSON-LD block(s) and ${data.schema.microdataCount} microdata item(s).`
      : 'No structured data (JSON-LD or Microdata) was found in the page HTML.',
    suggestedFix: 'Add JSON-LD schema matching your page type (Organization, WebSite, Product, Article, BreadcrumbList, FAQPage).',
    dataSource: 'html_parse',
  });
  if (!hasSchema) {
    issues.push({
      id: 'iss-schema-missing',
      title: 'No Structured Data (Schema.org) Detected',
      severity: 'medium',
      explanation: 'Neither JSON-LD nor Microdata markup was found in the initial HTML.',
      whyItMatters: 'Structured data helps search engines and AI systems identify entities, services, FAQs, and rich result eligibility.',
      affectedPage: pageLabel,
      recommendation: 'Implement Organization and WebSite JSON-LD on the homepage, plus Product, Article, or FAQPage schema where applicable.',
      priority: 'Medium',
      source: 'measured',
    });
  }

  checks.push({
    id: 'chk-schema-org',
    category: 'Structured Data',
    name: 'Organization Schema',
    status: data.schema.hasOrganization ? 'passed' : 'needs_review',
    valueSummary: data.schema.hasOrganization ? 'Detected' : 'Not found',
    explanation: data.schema.hasOrganization
      ? 'Organization/LocalBusiness schema type is present.'
      : 'No Organization or LocalBusiness schema type was detected on this page.',
    suggestedFix: 'Add Organization JSON-LD with name, url, logo, contactPoint, and sameAs social profile links.',
    dataSource: 'html_parse',
  });

  checks.push({
    id: 'chk-schema-product',
    category: 'Structured Data',
    name: 'Product / Service Schema',
    status: data.schema.hasProduct ? 'passed' : 'not_tested',
    valueSummary: data.schema.hasProduct ? 'Detected' : 'Not present on page',
    explanation: 'Product or Service schema depends on whether this specific page presents an offer or product catalog.',
    suggestedFix: 'Apply Product/Service schema on dedicated offering pages when accurate pricing or offer details exist.',
    dataSource: 'html_parse',
  });

  checks.push({
    id: 'chk-schema-article',
    category: 'Structured Data',
    name: 'Article / Blog Schema',
    status: data.schema.hasArticle ? 'passed' : 'not_tested',
    valueSummary: data.schema.hasArticle ? 'Detected' : 'Not present on page',
    explanation: 'Article schema is recommended on editorial guides, news posts, and blog articles.',
    suggestedFix: 'Add Article/BlogPosting JSON-LD including headline, author, datePublished, and dateModified on editorial pages.',
    dataSource: 'html_parse',
  });

  checks.push({
    id: 'chk-schema-breadcrumb',
    category: 'Structured Data',
    name: 'Breadcrumb Schema',
    status: data.schema.hasBreadcrumb ? 'passed' : 'needs_review',
    valueSummary: data.schema.hasBreadcrumb ? 'Detected' : 'Not found',
    explanation: data.schema.hasBreadcrumb
      ? 'BreadcrumbList schema helps clarify site hierarchy.'
      : 'No BreadcrumbList structured data was found.',
    suggestedFix: 'Add BreadcrumbList JSON-LD on deeper category, service, and article pages.',
    dataSource: 'html_parse',
  });

  // --- PERFORMANCE INDICATORS (honestly separating HTML lab hints from CrUX Core Web Vitals) ---
  const fastResponse = data.responseTimeMs !== null && data.responseTimeMs < 800;
  const mediumResponse = data.responseTimeMs !== null && data.responseTimeMs < 1800;
  recordPerf(fastResponse, 35, mediumResponse ? 0.65 : 0.3);
  checks.push({
    id: 'chk-ttfb',
    category: 'Performance',
    name: 'Server Response Timing (TTFB Proxy)',
    status: fastResponse ? 'passed' : mediumResponse ? 'needs_review' : 'failed',
    valueSummary: data.responseTimeMs !== null ? `${data.responseTimeMs} ms` : 'Unavailable',
    explanation:
      data.responseTimeMs !== null
        ? `Measured initial HTTP fetch completed in ${data.responseTimeMs} ms from the audit server.`
        : 'Response time could not be measured.',
    suggestedFix: 'Enable edge caching/CDN, HTTP compression, and optimize server-side database or template rendering.',
    dataSource: 'direct_fetch',
  });

  const htmlKb = Math.round(data.htmlSizeBytes / 1024);
  const leanHtml = htmlKb <= 150;
  recordPerf(leanHtml, 25, htmlKb <= 350 ? 0.6 : 0.25);
  checks.push({
    id: 'chk-html-weight',
    category: 'Performance',
    name: 'HTML Document Weight',
    status: leanHtml ? 'passed' : htmlKb <= 350 ? 'needs_review' : 'failed',
    valueSummary: `${htmlKb} KB`,
    explanation: `Raw HTML payload size is ${htmlKb} KB.`,
    suggestedFix: 'Remove excessive inline scripts/JSON payloads and enable Brotli or Gzip compression.',
    dataSource: 'direct_fetch',
  });

  const lowBlocking = data.signals.renderBlockingScripts <= 1;
  recordPerf(lowBlocking, 20, data.signals.renderBlockingScripts <= 3 ? 0.5 : 0.15);
  checks.push({
    id: 'chk-render-blocking',
    category: 'Performance',
    name: 'Render-Blocking Head Scripts',
    status: lowBlocking ? 'passed' : data.signals.renderBlockingScripts <= 3 ? 'needs_review' : 'failed',
    valueSummary: `${data.signals.renderBlockingScripts} blocking script(s)`,
    explanation: `Found ${data.signals.renderBlockingScripts} synchronous <script src> tag(s) inside <head> without async/defer/module.`,
    suggestedFix: 'Add defer or async attributes to non-critical scripts, or load them as ES modules.',
    dataSource: 'html_parse',
  });

  const compressionOn = data.signals.hasCompressionHeader;
  recordPerf(compressionOn, 20, 0.4);
  checks.push({
    id: 'chk-compression',
    category: 'Performance',
    name: 'Response Compression',
    status: compressionOn ? 'passed' : 'needs_review',
    valueSummary: compressionOn ? 'Enabled' : 'Header not observed',
    explanation: compressionOn
      ? 'HTTP response included a content-encoding compression header.'
      : 'No content-encoding header (gzip/br) was observed in the response.',
    suggestedFix: 'Enable Brotli or Gzip compression on your CDN or origin server for text-based resources.',
    dataSource: 'direct_fetch',
  });

  // Core Web Vitals explicitly marked Not Tested (no CrUX / Lighthouse provider configured)
  checks.push({
    id: 'chk-cwv-lcp',
    category: 'Performance',
    name: 'Largest Contentful Paint (LCP)',
    status: 'not_tested',
    valueSummary: 'Not tested (no CWV API)',
    explanation: 'Real-user or Lighthouse LCP requires a connected Core Web Vitals API (e.g., CrUX or PageSpeed Insights) and browser rendering.',
    suggestedFix: 'Verify LCP (< 2.5s) in Google Search Console or PageSpeed Insights.',
    dataSource: 'unavailable_provider',
  });
  checks.push({
    id: 'chk-cwv-inp',
    category: 'Performance',
    name: 'Interaction to Next Paint (INP)',
    status: 'not_tested',
    valueSummary: 'Not tested (no CWV API)',
    explanation: 'Field responsiveness (INP) requires real browser interaction telemetry from Chrome UX Report.',
    suggestedFix: 'Target INP under 200ms by breaking up long JavaScript tasks and minimizing main-thread hydration.',
    dataSource: 'unavailable_provider',
  });
  checks.push({
    id: 'chk-cwv-cls',
    category: 'Performance',
    name: 'Cumulative Layout Shift (CLS)',
    status: 'not_tested',
    valueSummary: 'Not tested (no CWV API)',
    explanation: 'Visual stability (CLS) requires browser layout rendering; explicit image dimensions help reduce shift.',
    suggestedFix: 'Reserve width/height attributes or CSS aspect ratios on all images, embeds, and dynamic banners.',
    dataSource: 'unavailable_provider',
  });

  // Sort issues: critical -> high -> medium -> low -> passed
  const order: Record<SeoIssue['severity'], number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
    passed: 4,
  };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);

  const technicalScore = techMax > 0 ? clamp((techPoints / techMax) * 100) : 0;
  const seoBaseScore = seoMax > 0 ? clamp((seoPoints / seoMax) * 100) : 0;
  const performanceScore = perfMax > 0 ? clamp((perfPoints / perfMax) * 100) : 0;

  return {
    technicalScore,
    seoBaseScore,
    performanceScore,
    seoIssues: issues,
    technicalChecks: checks,
    scoreExplanations: {
      technical: `Computed from ${checks.filter((c) => c.status !== 'not_tested').length} verified HTTPS, metadata, indexability, structure, mobile, and schema checks.`,
      seoBase: `Weighted from title tag, meta description, H1 structure, image alt text, internal links, Open Graph, canonical, and content depth.`,
      performance: `Estimated from measurable HTML delivery indicators (TTFB proxy, HTML weight, blocking head scripts, compression). Field Core Web Vitals (LCP, INP, CLS) are marked Not Tested.`,
    },
  };
}
