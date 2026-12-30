import * as cheerio from 'cheerio';
import type {
  ExtractedImageInfo,
  ExtractedLinkInfo,
  ExtractedWebsiteData,
  HeadingItem,
} from '../src/types/audit.ts';
import { normalizeAndValidateInputUrl, safeFetchText, UnsafeUrlError } from './urlSecurity.ts';

function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function collectSchemaTypes(node: unknown, types: Set<string>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) {
      collectSchemaTypes(item, types);
    }
    return;
  }
  const obj = node as Record<string, unknown>;
  if (typeof obj['@type'] === 'string') {
    types.add(obj['@type']);
  } else if (Array.isArray(obj['@type'])) {
    for (const t of obj['@type']) {
      if (typeof t === 'string') types.add(t);
    }
  }
  if (Array.isArray(obj['@graph'])) {
    collectSchemaTypes(obj['@graph'], types);
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      collectSchemaTypes(val, types);
    }
  }
}

function isBotBlocked(statusCode: number, html: string): boolean {
  if (statusCode === 403 || statusCode === 429 || statusCode === 503) {
    const lower = html.toLowerCase();
    return (
      lower.includes('cloudflare') ||
      lower.includes('captcha') ||
      lower.includes('attention required') ||
      lower.includes('access denied') ||
      lower.includes('bot protection') ||
      lower.includes('ddos-guard') ||
      lower.includes('just a moment')
    );
  }
  return false;
}

export interface ExtractionProgressCallback {
  (stage: string, detail: string, status?: 'running' | 'done' | 'warning'): void;
}

export async function extractWebsiteData(
  rawUrl: string,
  onProgress?: ExtractionProgressCallback
): Promise<ExtractedWebsiteData> {
  onProgress?.('Validating URL', 'Checking URL syntax and ensuring target is a public web address.', 'running');
  const parsedInput = normalizeAndValidateInputUrl(rawUrl);
  const fetchLimitations: string[] = [];

  onProgress?.('Fetching Website HTML', `Requesting ${parsedInput.hostname} with timeout and redirect protection.`, 'running');
  const mainResponse = await safeFetchText(parsedInput, {
    timeoutMs: 12000,
    maxBytes: 2 * 1024 * 1024,
    maxRedirects: 5,
  });

  if (isBotBlocked(mainResponse.statusCode, mainResponse.body)) {
    fetchLimitations.push(
      `The website returned HTTP ${mainResponse.statusCode} with automated-access or firewall protection (e.g., CAPTCHA or bot challenge). Some content and technical checks could not be completed.`
    );
  } else if (mainResponse.statusCode >= 400) {
    fetchLimitations.push(
      `The target URL responded with HTTP status ${mainResponse.statusCode}. Audit signals reflect the returned page content.`
    );
  }

  const finalParsed = new URL(mainResponse.finalUrl);
  const origin = finalParsed.origin;

  // Check HTTP -> HTTPS redirect behavior safely
  let httpToHttpsRedirect: boolean | null = null;
  if (finalParsed.protocol === 'https:') {
    try {
      const httpProbe = await safeFetchText(`http://${finalParsed.hostname}${finalParsed.pathname}`, {
        method: 'HEAD',
        timeoutMs: 5000,
        maxRedirects: 3,
      });
      httpToHttpsRedirect = httpProbe.finalUrl.startsWith('https://');
    } catch {
      httpToHttpsRedirect = null;
      fetchLimitations.push('Could not verify HTTP-to-HTTPS redirect behavior (port 80 unreachable or timed out).');
    }
  } else {
    httpToHttpsRedirect = false;
  }

  // Robots.txt and XML sitemap checks
  onProgress?.('Checking Robots.txt & Sitemap', `Inspecting crawl directives and XML sitemap on ${finalParsed.hostname}.`, 'running');
  const robotsUrl = `${origin}/robots.txt`;
  let robotsTxt: ExtractedWebsiteData['robotsTxt'] = {
    status: 'error',
    statusCode: null,
    url: robotsUrl,
    hasSitemapDirective: false,
    blocksAllCrawlers: false,
    sitemapUrls: [],
  };

  try {
    const robotsResp = await safeFetchText(robotsUrl, {
      timeoutMs: 6000,
      maxBytes: 256 * 1024,
      accept: 'text/plain,*/*;q=0.5',
    });
    robotsTxt.statusCode = robotsResp.statusCode;
    if (robotsResp.statusCode === 200 && robotsResp.body.trim().length > 0 && !robotsResp.body.trim().startsWith('<')) {
      robotsTxt.status = 'found';
      const lines = robotsResp.body.split(/\r?\n/);
      const sitemapUrls: string[] = [];
      let inWildcardAgent = false;
      let blocksAll = false;
      for (const rawLine of lines) {
        const line = rawLine.split('#')[0].trim();
        if (!line) continue;
        const lower = line.toLowerCase();
        if (lower.startsWith('sitemap:')) {
          const sm = line.slice(8).trim();
          if (sm) sitemapUrls.push(sm);
        } else if (lower.startsWith('user-agent:')) {
          const agent = line.slice(11).trim();
          inWildcardAgent = agent === '*';
        } else if (inWildcardAgent && lower.startsWith('disallow:')) {
          const rule = line.slice(9).trim();
          if (rule === '/') blocksAll = true;
        }
      }
      robotsTxt.sitemapUrls = sitemapUrls;
      robotsTxt.hasSitemapDirective = sitemapUrls.length > 0;
      robotsTxt.blocksAllCrawlers = blocksAll;
    } else if (robotsResp.statusCode === 404) {
      robotsTxt.status = 'missing';
    } else if (robotsResp.statusCode === 403) {
      robotsTxt.status = 'blocked';
    } else {
      robotsTxt.status = 'missing';
    }
  } catch {
    robotsTxt.status = 'error';
    fetchLimitations.push('robots.txt could not be retrieved due to timeout or connection restriction.');
  }

  const candidateSitemapUrl = robotsTxt.sitemapUrls[0] || `${origin}/sitemap.xml`;
  let sitemapXml: ExtractedWebsiteData['sitemapXml'] = {
    status: 'error',
    statusCode: null,
    url: candidateSitemapUrl,
    urlCountEstimate: 0,
  };

  try {
    const smResp = await safeFetchText(candidateSitemapUrl, {
      timeoutMs: 6000,
      maxBytes: 512 * 1024,
      accept: 'application/xml,text/xml,*/*;q=0.5',
    });
    sitemapXml.statusCode = smResp.statusCode;
    const isXml =
      smResp.body.includes('<urlset') ||
      smResp.body.includes('<sitemapindex') ||
      (smResp.headers['content-type'] || '').includes('xml');
    if (smResp.statusCode === 200 && isXml) {
      sitemapXml.status = 'found';
      const locMatches = smResp.body.match(/<loc>/gi);
      sitemapXml.urlCountEstimate = locMatches ? locMatches.length : 0;
    } else if (smResp.statusCode === 404) {
      sitemapXml.status = 'missing';
    } else if (smResp.statusCode === 403) {
      sitemapXml.status = 'blocked';
    } else {
      sitemapXml.status = 'missing';
    }
  } catch (err) {
    if (err instanceof UnsafeUrlError) {
      sitemapXml.status = 'blocked';
    } else {
      sitemapXml.status = 'error';
      fetchLimitations.push('XML sitemap could not be retrieved within the timeout window.');
    }
  }

  // Parse HTML DOM with cheerio
  onProgress?.('Parsing On-Page & Schema Signals', 'Extracting metadata, headings, content, images, links, and JSON-LD.', 'running');
  const $ = cheerio.load(mainResponse.body);

  const title = cleanText($('title').first().text());
  const metaDescription = cleanText($('meta[name="description" i]').attr('content') || '');
  const canonicalUrl = cleanText($('link[rel="canonical" i]').attr('href') || '');
  const robotsMeta = cleanText($('meta[name="robots" i]').attr('content') || '');
  const viewportMeta = cleanText($('meta[name="viewport" i]').attr('content') || '');
  const language = cleanText($('html').attr('lang') || '');
  const charset = cleanText(
    $('meta[charset]').attr('charset') ||
      $('meta[http-equiv="content-type" i]').attr('content') ||
      ''
  );

  const openGraph: Record<string, string> = {};
  $('meta[property^="og:" i]').each((_, el) => {
    const prop = $(el).attr('property')?.toLowerCase();
    const content = cleanText($(el).attr('content') || '');
    if (prop && content) openGraph[prop] = content;
  });

  const twitterCard: Record<string, string> = {};
  $('meta[name^="twitter:" i]').each((_, el) => {
    const name = $(el).attr('name')?.toLowerCase();
    const content = cleanText($(el).attr('content') || '');
    if (name && content) twitterCard[name] = content;
  });

  // Headings
  const headings: HeadingItem[] = [];
  let h1Count = 0;
  let h2Count = 0;
  let h3Count = 0;
  let headingHierarchyValid = true;
  let lastLevel = 0;

  $('h1, h2, h3').each((_, el) => {
    const tag = el.tagName.toLowerCase();
    const level = tag === 'h1' ? 1 : tag === 'h2' ? 2 : 3;
    const text = cleanText($(el).text()).slice(0, 180);
    if (!text) return;
    if (level === 1) h1Count++;
    if (level === 2) h2Count++;
    if (level === 3) h3Count++;
    if (lastLevel > 0 && level > lastLevel + 1) {
      headingHierarchyValid = false;
    }
    lastLevel = level;
    if (headings.length < 40) {
      headings.push({ level, text });
    }
  });

  if (h1Count === 0) headingHierarchyValid = false;

  // JSON-LD and Microdata
  const schemaTypesSet = new Set<string>();
  const rawSnippets: string[] = [];
  let jsonLdCount = 0;
  $('script[type="application/ld+json" i]').each((_, el) => {
    const raw = $(el).html()?.trim() || '';
    if (!raw) return;
    jsonLdCount++;
    if (rawSnippets.length < 3) {
      rawSnippets.push(raw.slice(0, 500));
    }
    try {
      const parsed = JSON.parse(raw);
      collectSchemaTypes(parsed, schemaTypesSet);
    } catch {
      // Ignore malformed JSON-LD snippet
    }
  });
  const microdataCount = $('[itemscope][itemtype]').length;
  $('[itemtype]').each((_, el) => {
    const t = $(el).attr('itemtype') || '';
    const lastSeg = t.split('/').pop();
    if (lastSeg) schemaTypesSet.add(lastSeg);
  });
  const detectedTypes = Array.from(schemaTypesSet);
  const lowerTypes = detectedTypes.map((t) => t.toLowerCase());

  // Images
  const imageSamples: ExtractedImageInfo[] = [];
  let totalImages = 0;
  let missingAlt = 0;
  let withEmptyAlt = 0;
  let withLazyLoading = 0;

  $('img').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src') || '';
    if (!src) return;
    totalImages++;
    const altAttr = $(el).attr('alt');
    const hasAlt = altAttr !== undefined;
    const alt = altAttr ? cleanText(altAttr) : '';
    if (!hasAlt) missingAlt++;
    else if (alt.length === 0) withEmptyAlt++;
    const hasLazy = ($(el).attr('loading') || '').toLowerCase() === 'lazy';
    if (hasLazy) withLazyLoading++;
    const hasDimensions = Boolean($(el).attr('width') && $(el).attr('height'));

    if (imageSamples.length < 20) {
      let resolvedSrc = src;
      try {
        if (!src.startsWith('data:')) {
          resolvedSrc = new URL(src, finalParsed).toString();
        } else {
          resolvedSrc = '[inline-data-image]';
        }
      } catch {
        // Keep raw
      }
      imageSamples.push({
        src: resolvedSrc,
        alt: alt.slice(0, 120),
        hasAlt,
        hasLazyLoading: hasLazy,
        hasDimensions,
      });
    }
  });

  // Links
  const internalUrls: ExtractedLinkInfo[] = [];
  const externalUrls: ExtractedLinkInfo[] = [];
  const seenInternal = new Set<string>();
  const seenExternal = new Set<string>();
  const socialSet = new Set<string>();
  let hasPrivacyPolicyLink = false;
  let hasTermsLink = false;
  let hasContactSignal = false;

  $('a[href]').each((_, el) => {
    const rawHref = ($(el).attr('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) return;
    const linkText = cleanText($(el).text()).slice(0, 90);
    const lowerText = linkText.toLowerCase();
    const lowerHref = rawHref.toLowerCase();

    if (rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      hasContactSignal = true;
      return;
    }

    if (lowerText.includes('privacy') || lowerHref.includes('/privacy')) hasPrivacyPolicyLink = true;
    if (lowerText.includes('terms') || lowerHref.includes('/terms')) hasTermsLink = true;
    if (lowerText.includes('contact') || lowerHref.includes('/contact')) hasContactSignal = true;

    let resolved: URL;
    try {
      resolved = new URL(rawHref, finalParsed);
    } catch {
      return;
    }
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;

    const hostLower = resolved.hostname.toLowerCase();
    if (hostLower.includes('linkedin.com')) socialSet.add('LinkedIn');
    if (hostLower.includes('twitter.com') || hostLower === 'x.com') socialSet.add('X / Twitter');
    if (hostLower.includes('facebook.com')) socialSet.add('Facebook');
    if (hostLower.includes('instagram.com')) socialSet.add('Instagram');
    if (hostLower.includes('youtube.com')) socialSet.add('YouTube');
    if (hostLower.includes('github.com')) socialSet.add('GitHub');

    const normalizedHref = resolved.toString();
    if (resolved.hostname === finalParsed.hostname) {
      if (!seenInternal.has(normalizedHref)) {
        seenInternal.add(normalizedHref);
        internalUrls.push({ href: normalizedHref, text: linkText, type: 'internal', status: 'unchecked' });
      }
    } else if (!seenExternal.has(normalizedHref)) {
      seenExternal.add(normalizedHref);
      externalUrls.push({ href: normalizedHref, text: linkText, type: 'external', status: 'unchecked' });
    }
  });

  // Sample link checking (up to 4 internal + 3 external, fast & SSRF-safe)
  onProgress?.('Sampling Links for Availability', 'Testing a representative sample of internal and external links.', 'running');
  let brokenInternalChecked = 0;
  let brokenInternalCount = 0;
  let brokenExternalChecked = 0;
  let brokenExternalCount = 0;

  const checkLink = async (item: ExtractedLinkInfo): Promise<void> => {
    try {
      const resp = await safeFetchText(item.href, {
        method: 'HEAD',
        timeoutMs: 4000,
        maxRedirects: 3,
      });
      item.status = resp.statusCode;
      if (resp.statusCode >= 400 && resp.statusCode !== 405 && resp.statusCode !== 403) {
        if (item.type === 'internal') brokenInternalCount++;
        else brokenExternalCount++;
      }
    } catch {
      item.status = 'timeout';
    }
    if (item.type === 'internal') brokenInternalChecked++;
    else brokenExternalChecked++;
  };

  const toCheck = [...internalUrls.slice(0, 4), ...externalUrls.slice(0, 3)];
  await Promise.allSettled(toCheck.map(checkLink));

  // Performance / script / semantic HTML indicators
  const totalScriptTags = $('script[src]').length;
  let renderBlockingScripts = 0;
  $('head script[src]').each((_, el) => {
    const isAsync = $(el).attr('async') !== undefined;
    const isDefer = $(el).attr('defer') !== undefined;
    const isModule = ($(el).attr('type') || '').toLowerCase() === 'module';
    if (!isAsync && !isDefer && !isModule) {
      renderBlockingScripts++;
    }
  });
  const totalStylesheetLinks = $('link[rel="stylesheet" i]').length;
  const inlineStyleCount = $('style').length;
  const hasSemanticLandmarks =
    $('main').length > 0 || $('header').length > 0 || $('nav').length > 0 || $('footer').length > 0;

  // Main readable text extraction (clone so we don't mutate DOM)
  const contentClone = $.root().clone();
  contentClone.find('script, style, noscript, svg, iframe').remove();
  const bodyText = cleanText(contentClone.find('body').text());
  const words = bodyText ? bodyText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const mainTextExcerpt = bodyText.slice(0, 6500);

  if (wordCount < 60 && totalScriptTags > 2) {
    fetchLimitations.push(
      'This page returned very little static HTML text and loads multiple JavaScript bundles. It may rely on client-side JavaScript rendering, which is not executed by our static HTML fetcher.'
    );
  }

  // Content & GEO/AEO structural signals
  const lowerBody = bodyText.toLowerCase();
  const hasFaqSection =
    lowerTypes.some((t) => t.includes('faq')) ||
    headings.some((h) => /\bfaq\b|frequently asked|questions/i.test(h.text)) ||
    $('details summary').length >= 2;
  const questionHeadingCount = headings.filter(
    (h) => h.text.includes('?') || /^(what|how|why|when|where|who|can|does|is|are)\b/i.test(h.text)
  ).length;
  const hasAuthorSignal =
    Boolean($('meta[name="author" i]').attr('content')) ||
    lowerTypes.some((t) => t.includes('person') || t.includes('article')) ||
    /\bby\s+[a-z]+\s+[a-z]+\b/i.test(lowerBody.slice(0, 2500)) ||
    $('[rel="author"], .author, .byline').length > 0;

  let hasCanonicalMatch: boolean | null = null;
  if (canonicalUrl) {
    try {
      const canonicalResolved = new URL(canonicalUrl, finalParsed).toString().replace(/\/$/, '');
      const finalClean = finalParsed.toString().replace(/\/$/, '');
      hasCanonicalMatch = canonicalResolved === finalClean;
    } catch {
      hasCanonicalMatch = false;
    }
  }

  const hasCleanUrlStructure =
    finalParsed.search.length <= 20 &&
    !finalParsed.pathname.includes('_') &&
    !/\d{6,}/.test(finalParsed.pathname);

  return {
    requestedUrl: parsedInput.toString(),
    finalUrl: mainResponse.finalUrl,
    hostname: finalParsed.hostname,
    protocol: finalParsed.protocol,
    httpToHttpsRedirect,
    redirectChain: mainResponse.redirectChain,
    statusCode: mainResponse.statusCode,
    contentType: mainResponse.headers['content-type'] || 'unknown',
    responseTimeMs: mainResponse.responseTimeMs,
    htmlSizeBytes: mainResponse.byteSize,
    title,
    titleLength: title.length,
    metaDescription,
    metaDescriptionLength: metaDescription.length,
    canonicalUrl,
    robotsMeta,
    viewportMeta,
    language,
    charset,
    openGraph,
    twitterCard,
    headings,
    h1Count,
    h2Count,
    h3Count,
    headingHierarchyValid,
    wordCount,
    mainTextExcerpt,
    images: {
      total: totalImages,
      missingAlt,
      withEmptyAlt,
      withLazyLoading,
      samples: imageSamples,
    },
    links: {
      internalCount: internalUrls.length,
      externalCount: externalUrls.length,
      brokenInternalChecked,
      brokenInternalCount,
      brokenExternalChecked,
      brokenExternalCount,
      samples: [...internalUrls.slice(0, 12), ...externalUrls.slice(0, 8)],
    },
    schema: {
      jsonLdCount,
      microdataCount,
      detectedTypes,
      hasOrganization: lowerTypes.some((t) => t.includes('organization') || t.includes('localbusiness') || t.includes('corporation')),
      hasProduct: lowerTypes.some((t) => t.includes('product') || t.includes('service') || t.includes('offer')),
      hasArticle: lowerTypes.some((t) => t.includes('article') || t.includes('blogposting') || t.includes('newsarticle')),
      hasBreadcrumb: lowerTypes.some((t) => t.includes('breadcrumb')),
      hasFaq: lowerTypes.some((t) => t.includes('faqpage')),
      rawSnippets,
    },
    robotsTxt,
    sitemapXml,
    signals: {
      hasFaqSection,
      questionHeadingCount,
      hasAuthorSignal,
      hasContactSignal,
      hasPrivacyPolicyLink,
      hasTermsLink,
      hasSocialLinks: Array.from(socialSet),
      hasCanonicalMatch,
      renderBlockingScripts,
      inlineStyleCount,
      totalScriptTags,
      totalStylesheetLinks,
      hasCleanUrlStructure,
      hasSemanticLandmarks,
      hasHstsHeader: Boolean(mainResponse.headers['strict-transport-security']),
      hasCompressionHeader: Boolean(mainResponse.headers['content-encoding']),
    },
    fetchLimitations,
  };
}
