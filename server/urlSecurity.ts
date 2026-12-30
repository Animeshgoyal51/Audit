import dns from 'node:dns/promises';
import net from 'node:net';

export interface SafeFetchResult {
  finalUrl: string;
  statusCode: number;
  headers: Record<string, string>;
  body: string;
  redirectChain: string[];
  responseTimeMs: number;
  byteSize: number;
}

export class UnsafeUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafeUrlError';
  }
}

export class FetchLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FetchLimitError';
  }
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.internal',
]);

function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 127) return true; // Loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // Private 172.16.0.0/12
  if (a === 192 && b === 168) return true; // Private 192.168.0.0/16
  if (a === 192 && b === 0 && parts[2] === 0) return true; // IETF protocol 192.0.0.0/24
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking 198.18.0.0/15
  if (a >= 224) return true; // Multicast & reserved 224.0.0.0/4+
  return false;
}

function isBlockedIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();
  if (normalized === '::' || normalized === '::1') return true;
  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) {
      return isBlockedIPv4(mapped);
    }
    const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const high = parseInt(hexMatch[1], 16);
      const low = parseInt(hexMatch[2], 16);
      const reconstructed = `${(high >> 8) & 255}.${high & 255}.${(low >> 8) & 255}.${low & 255}`;
      return isBlockedIPv4(reconstructed);
    }
    return true;
  }
  // Unique Local Addresses fc00::/7
  if (/^f[cd][0-9a-f]{2}:/.test(normalized)) return true;
  // Link-local fe80::/10
  if (/^fe[89ab][0-9a-f]:/.test(normalized)) return true;
  // Multicast ff00::/8
  if (normalized.startsWith('ff')) return true;
  // Documentation 2001:db8::/32
  if (normalized.startsWith('2001:db8:')) return true;
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const kind = net.isIP(ip);
  if (kind === 4) return isBlockedIPv4(ip);
  if (kind === 6) return isBlockedIPv6(ip);
  return true;
}

export function normalizeAndValidateInputUrl(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new UnsafeUrlError('Please enter a website URL to audit.');
  }
  if (trimmed.length > 2048) {
    throw new UnsafeUrlError('URL is too long. Please enter a standard website address.');
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
      throw new UnsafeUrlError('Only HTTP and HTTPS website URLs are supported.');
    }
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new UnsafeUrlError('The URL format is invalid. Example: https://example.com');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UnsafeUrlError('Only HTTP and HTTPS protocols are permitted.');
  }

  if (parsed.username || parsed.password) {
    throw new UnsafeUrlError('URLs containing embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    throw new UnsafeUrlError('The URL must include a valid domain name.');
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.home.arpa')
  ) {
    throw new UnsafeUrlError('Internal, local, and private network addresses cannot be audited.');
  }

  if (net.isIP(hostname) && isBlockedIp(hostname)) {
    throw new UnsafeUrlError('Private, loopback, and reserved IP addresses cannot be audited.');
  }

  if (!hostname.includes('.') && net.isIP(hostname) === 0) {
    throw new UnsafeUrlError('Please enter a publicly accessible domain name (for example, example.com).');
  }

  return parsed;
}

export async function assertSafeResolvedHost(url: URL): Promise<void> {
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.home.arpa')
  ) {
    throw new UnsafeUrlError('Internal, local, and private network addresses cannot be audited.');
  }

  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new UnsafeUrlError('Private or reserved IP addresses cannot be audited.');
    }
    return;
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error(`Could not resolve domain "${hostname}". Please verify the website address exists.`);
  }

  if (!records || records.length === 0) {
    throw new Error(`No DNS records found for "${hostname}".`);
  }

  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new UnsafeUrlError(`Domain "${hostname}" resolves to a restricted network address and cannot be audited.`);
    }
  }
}

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  method?: 'GET' | 'HEAD';
  accept?: string;
}

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (compatible; AIWebsiteAuditPro/1.0; +https://aiwebsiteauditpro.app)';

export async function safeFetchText(
  initialUrl: string | URL,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? 10000;
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024;
  const maxRedirects = options.maxRedirects ?? 5;
  const method = options.method ?? 'GET';
  const accept = options.accept ?? 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5';

  let currentUrl = typeof initialUrl === 'string' ? normalizeAndValidateInputUrl(initialUrl) : new URL(initialUrl.toString());
  const redirectChain: string[] = [];
  const startTime = Date.now();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertSafeResolvedHost(currentUrl);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetch(currentUrl.toString(), {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': DEFAULT_USER_AGENT,
          Accept: accept,
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`Request to ${currentUrl.hostname} timed out after ${Math.round(timeoutMs / 1000)} seconds.`);
      }
      throw new Error(`Unable to connect to ${currentUrl.hostname}. The server may be unreachable or blocking automated requests.`);
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      clearTimeout(timer);
      const location = response.headers.get('location');
      if (!location) {
        throw new Error(`Received redirect (${response.status}) without a valid Location header.`);
      }
      if (hop === maxRedirects) {
        throw new Error(`Exceeded maximum redirect limit (${maxRedirects} hops).`);
      }
      redirectChain.push(currentUrl.toString());
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        throw new UnsafeUrlError('Website redirected to an invalid URL.');
      }
      if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') {
        throw new UnsafeUrlError('Website attempted to redirect to a non-HTTP protocol.');
      }
      if (nextUrl.username || nextUrl.password) {
        throw new UnsafeUrlError('Website attempted to redirect to a URL with embedded credentials.');
      }
      currentUrl = nextUrl;
      continue;
    }

    const headersRecord: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headersRecord[key.toLowerCase()] = value;
    });

    if (method === 'HEAD') {
      clearTimeout(timer);
      return {
        finalUrl: currentUrl.toString(),
        statusCode: response.status,
        headers: headersRecord,
        body: '',
        redirectChain,
        responseTimeMs: Date.now() - startTime,
        byteSize: 0,
      };
    }

    const contentLengthHeader = headersRecord['content-length'];
    if (contentLengthHeader) {
      const declared = parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declared) && declared > maxBytes * 2) {
        clearTimeout(timer);
        await response.body?.cancel().catch(() => undefined);
        throw new FetchLimitError(`Response size (${Math.round(declared / 1024)} KB) exceeds the audit safety limit.`);
      }
    }

    const reader = response.body?.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    try {
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            totalBytes += value.byteLength;
            if (totalBytes > maxBytes) {
              await reader.cancel().catch(() => undefined);
              chunks.push(value.subarray(0, Math.max(0, maxBytes - (totalBytes - value.byteLength))));
              totalBytes = maxBytes;
              break;
            }
            chunks.push(value);
          }
        }
      }
    } finally {
      clearTimeout(timer);
    }

    const combined = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const decoder = new TextDecoder('utf-8', { fatal: false });
    const body = decoder.decode(combined);

    return {
      finalUrl: currentUrl.toString(),
      statusCode: response.status,
      headers: headersRecord,
      body,
      redirectChain,
      responseTimeMs: Date.now() - startTime,
      byteSize: totalBytes,
    };
  }

  throw new Error('Failed to retrieve website response.');
}
