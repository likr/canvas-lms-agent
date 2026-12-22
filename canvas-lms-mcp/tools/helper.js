const DEFAULT_MAX_PAGES = 10;
const MAX_PAGES_LIMIT = 50;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_BASE_DELAY_MS = 500;
const MAX_RETRY_AFTER_MS = 30000;

const TEMPLATE_COLON_REGEX = /(?:^|\/):[a-zA-Z0-9_]+(?:\/|$)/;
const TEMPLATE_BRACE_REGEX = /\{[a-zA-Z0-9_]+\}/;
const TEMPLATE_WILDCARD_REGEX = /(?:^|\/)\*[a-zA-Z0-9_]+(?:\/|$)/;
const INVALID_CHARS_REGEX = /[\s\x00-\x1f\x7f]/;

function validateCanvasPath(rawPath) {
  if (typeof rawPath !== "string" || rawPath.length === 0) {
    throw new Error("Invalid path: path must be a non-empty string.");
  }
  if (!rawPath.startsWith("/") || rawPath.startsWith("//")) {
    throw new Error("Invalid path: path must be a relative path starting with a single '/'.");
  }
  if (rawPath.includes("://")) {
    throw new Error("Invalid path: absolute URLs are not allowed.");
  }
  if (rawPath.includes("\\")) {
    throw new Error("Invalid path: backslashes are not allowed.");
  }
  if (INVALID_CHARS_REGEX.test(rawPath)) {
    throw new Error("Invalid path: whitespace and control characters are not allowed.");
  }

  const pathname = rawPath.split(/[?#]/, 1)[0];
  const segments = pathname.split("/");
  for (const segment of segments) {
    if (segment === "..") {
      throw new Error("Invalid path: path traversal segments ('..') are not allowed.");
    }
    try {
      const decoded = decodeURIComponent(segment);
      if (decoded.split(/[/\\]/).includes("..")) {
        throw new Error("Invalid path: encoded path traversal segments are not allowed.");
      }
    } catch (err) {
      if (err instanceof URIError) {
        // Ignore undecodable percent sequences and validate raw segment only
      } else {
        throw err;
      }
    }
  }

  if (
    TEMPLATE_COLON_REGEX.test(pathname) ||
    TEMPLATE_BRACE_REGEX.test(pathname) ||
    TEMPLATE_WILDCARD_REGEX.test(pathname)
  ) {
    throw new Error(
      `Invalid path '${rawPath}': replace path parameter templates (e.g., :course_id, {id}) with concrete values.`
    );
  }

  let parsed;
  try {
    parsed = new URL(rawPath, "https://canvas.invalid");
  } catch {
    throw new Error(`Invalid path '${rawPath}': could not parse path as a relative URL.`);
  }
  if (parsed.origin !== "https://canvas.invalid") {
    throw new Error("Invalid path: resolved URL must remain on the configured Canvas origin.");
  }

  return rawPath;
}

function parseNextLink(linkHeader) {
  if (!linkHeader || typeof linkHeader !== "string") {
    return null;
  }
  const entryRegex = /<([^>]+)>\s*((?:;\s*[^;,]+)*)/g;
  let match;
  while ((match = entryRegex.exec(linkHeader)) !== null) {
    const url = match[1].trim();
    const params = match[2];
    const relMatch = /;\s*rel\s*=\s*(?:"([^"]+)"|([^\s;,]+))/i.exec(params);
    if (relMatch) {
      const relValue = (relMatch[1] || relMatch[2] || "").trim();
      const relTokens = relValue.toLowerCase().split(/\s+/);
      if (relTokens.includes("next")) {
        return url;
      }
    }
  }
  return null;
}

function resolveNextPagePath(nextUrl, baseURL) {
  if (typeof nextUrl !== "string" || nextUrl.length === 0) {
    throw new Error("Invalid pagination Link URL.");
  }
  if (nextUrl.startsWith("/")) {
    return validateCanvasPath(nextUrl);
  }
  if (!baseURL) {
    throw new Error("Cannot follow absolute pagination Link URL without a configured baseURL.");
  }
  const parsed = new URL(nextUrl);
  const base = new URL(baseURL);
  if (parsed.origin !== base.origin) {
    throw new Error(
      `Refusing to follow cross-origin pagination link '${parsed.origin}' (expected '${base.origin}').`
    );
  }
  return validateCanvasPath(parsed.pathname + parsed.search);
}

function clampMaxPages(raw) {
  if (raw === undefined || raw === null) {
    return DEFAULT_MAX_PAGES;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_MAX_PAGES;
  }
  return Math.min(Math.max(Math.floor(parsed), 1), MAX_PAGES_LIMIT);
}

function parseRetryAfterMs(headerValue) {
  if (headerValue === undefined || headerValue === null || headerValue === "") {
    return null;
  }
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, MAX_RETRY_AFTER_MS);
  }
  return null;
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function executeWithRetry(client, config, upperMethod, retryOptions) {
  const { maxRetries, baseDelayMs, sleep } = retryOptions;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await client(config);
    } catch (error) {
      const status = error && error.response ? error.response.status : undefined;
      const isRetryable5xx =
        upperMethod === "GET" && (status === 502 || status === 503 || status === 504);
      const shouldRetry = attempt < maxRetries && (status === 429 || isRetryable5xx);
      if (!shouldRetry) {
        throw error;
      }

      const headers = error.response && error.response.headers ? error.response.headers : {};
      const retryAfter = headers["retry-after"] ?? headers["Retry-After"];
      const retryAfterMs = parseRetryAfterMs(retryAfter);
      const delayMs = retryAfterMs !== null ? retryAfterMs : baseDelayMs * 2 ** attempt;
      await sleep(delayMs);
    }
  }
}

const callCanvasApi = async (
  client,
  method,
  url,
  queryParams = {},
  bodyParams = {},
  options = {}
) => {
  const validatedPath = validateCanvasPath(url);
  const upperMethod = String(method).toUpperCase();
  const autoPaginate = Boolean(options.autoPaginate);
  const maxPages = clampMaxPages(options.maxPages);
  const retryOptions = {
    maxRetries:
      options.maxRetries !== undefined ? options.maxRetries : DEFAULT_MAX_RETRIES,
    baseDelayMs:
      options.baseDelayMs !== undefined ? options.baseDelayMs : DEFAULT_BASE_DELAY_MS,
    sleep: options.sleep || defaultSleep,
  };

  const config = {
    method: upperMethod.toLowerCase(),
    url: validatedPath,
  };

  if (queryParams && Object.keys(queryParams).length > 0) {
    config.params = queryParams;
  }

  if (bodyParams && Object.keys(bodyParams).length > 0) {
    config.data = bodyParams;
  }

  let response = await executeWithRetry(client, config, upperMethod, retryOptions);

  if (upperMethod !== "GET" || !autoPaginate || !Array.isArray(response.data)) {
    return response.data;
  }

  const results = [...response.data];
  let pagesFetched = 1;
  const baseURL = client && client.defaults ? client.defaults.baseURL : undefined;

  while (pagesFetched < maxPages) {
    const headers = response.headers || {};
    const linkHeader = headers.link ?? headers.Link;
    const nextUrl = parseNextLink(linkHeader);
    if (!nextUrl) {
      break;
    }

    const nextPath = resolveNextPagePath(nextUrl, baseURL);
    response = await executeWithRetry(
      client,
      { method: "get", url: nextPath },
      upperMethod,
      retryOptions
    );
    if (!Array.isArray(response.data)) {
      break;
    }
    results.push(...response.data);
    pagesFetched += 1;
  }

  return results;
};

module.exports = {
  callCanvasApi,
  validateCanvasPath,
  parseNextLink,
  resolveNextPagePath,
};
