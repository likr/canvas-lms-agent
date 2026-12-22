const axios = require("axios");
const { version } = require("./package.json");

const DEFAULT_BASE_URL = "https://canvas.instructure.com";
const DEFAULT_TIMEOUT_MS = 30000;

function resolveBaseUrl(rawUrl) {
  const candidate = String(rawUrl || "").trim() || DEFAULT_BASE_URL;
  const parsed = new URL(candidate);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `Invalid CANVAS_BASE_URL protocol '${parsed.protocol}'. Only http: and https: are supported.`
    );
  }
  return candidate.replace(/\/+$/, "");
}

function resolveTimeoutMs(rawTimeout) {
  if (rawTimeout === undefined || rawTimeout === null || rawTimeout === "") {
    return DEFAULT_TIMEOUT_MS;
  }
  const parsed = Number(rawTimeout);
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_TIMEOUT_MS;
}

function stripAuthOnCrossOriginRedirect(baseOrigin, options) {
  if (!options || !options.headers) {
    return;
  }
  const protocol = options.protocol || "https:";
  const rawHost = options.hostname || (options.host ? String(options.host).split(":")[0] : "");
  if (!rawHost) {
    return;
  }
  const hostForUrl = rawHost.includes(":") && !rawHost.startsWith("[") ? `[${rawHost}]` : rawHost;
  const port = options.port ? `:${options.port}` : "";
  let targetOrigin;
  try {
    targetOrigin = new URL(`${protocol}//${hostForUrl}${port}`).origin;
  } catch {
    return;
  }
  if (targetOrigin !== baseOrigin) {
    for (const key of Object.keys(options.headers)) {
      if (key.toLowerCase() === "authorization") {
        delete options.headers[key];
      }
    }
  }
}

function getCanvasClient(env = process.env) {
  const token = String(env.CANVAS_API_TOKEN || "").trim();
  if (!token) {
    throw new Error("CANVAS_API_TOKEN environment variable is not configured.");
  }

  const baseURL = resolveBaseUrl(env.CANVAS_BASE_URL);
  const baseOrigin = new URL(baseURL).origin;
  const timeout = resolveTimeoutMs(env.CANVAS_API_TIMEOUT_MS);

  return axios.create({
    baseURL,
    timeout,
    maxRedirects: 5,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "User-Agent": `@likr/canvas-lms-mcp/${version}`,
    },
    beforeRedirect: (options) => {
      stripAuthOnCrossOriginRedirect(baseOrigin, options);
    },
  });
}

module.exports = {
  getCanvasClient,
  resolveBaseUrl,
  resolveTimeoutMs,
  DEFAULT_BASE_URL,
  DEFAULT_TIMEOUT_MS,
};
