const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { spawn } = require("node:child_process");
const readline = require("node:readline");
const axios = require("axios");

const pkg = require("../package.json");
const { getCanvasClient, resolveBaseUrl, resolveTimeoutMs, DEFAULT_TIMEOUT_MS } = require("../client");
const { formatToolError, isReadOnlyMode } = require("../index");

function createAxiosError(status, data, headers = {}) {
  const error = new axios.AxiosError(`Request failed with status code ${status}`, "ERR_BAD_REQUEST");
  error.response = { status, data, headers, statusText: String(status), config: {} };
  return error;
}

function sendJsonRpcSession(envOverrides, requests) {
  return new Promise((resolve, reject) => {
    const indexPath = path.join(__dirname, "../index.js");
    const env = { ...process.env, ...envOverrides };
    delete env.CANVAS_API_TOKEN;
    if (envOverrides.CANVAS_API_TOKEN !== undefined) {
      env.CANVAS_API_TOKEN = envOverrides.CANVAS_API_TOKEN;
    }

    const child = spawn(process.execPath, [indexPath], {
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    const stdoutLines = [];
    const stderrChunks = [];
    const rl = readline.createInterface({ input: child.stdout });
    const responses = new Map();
    const expectedIds = requests.filter((r) => r.id !== undefined).map((r) => r.id);

    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Timed out waiting for MCP responses. stderr=${stderrChunks.join("")}`));
    }, 5000);

    rl.on("line", (line) => {
      stdoutLines.push(line);
      let msg;
      try {
        msg = JSON.parse(line);
      } catch (err) {
        clearTimeout(timer);
        child.kill();
        reject(new Error(`Non-JSON line on stdout: ${JSON.stringify(line)}`));
        return;
      }
      if (msg.id !== undefined) {
        responses.set(msg.id, msg);
      }
      if (expectedIds.every((id) => responses.has(id))) {
        clearTimeout(timer);
        child.kill();
        resolve({ responses, stdoutLines, stderr: stderrChunks.join("") });
      }
    });

    child.stderr.on("data", (chunk) => {
      stderrChunks.push(chunk.toString());
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
  });
}

test("client.js validates token, base URL protocol, timeout, User-Agent, and redirect auth stripping", () => {
  assert.throws(() => getCanvasClient({}), /CANVAS_API_TOKEN/);
  assert.throws(() => getCanvasClient({ CANVAS_API_TOKEN: "   " }), /CANVAS_API_TOKEN/);

  assert.throws(() => resolveBaseUrl("file:///etc/passwd"), /protocol/i);
  assert.throws(() => resolveBaseUrl("ftp://canvas.example.com"), /protocol/i);
  assert.strictEqual(
    resolveBaseUrl("https://school.instructure.com///"),
    "https://school.instructure.com"
  );

  assert.strictEqual(resolveTimeoutMs(undefined), DEFAULT_TIMEOUT_MS);
  assert.strictEqual(resolveTimeoutMs("invalid"), DEFAULT_TIMEOUT_MS);
  assert.strictEqual(resolveTimeoutMs("-10"), DEFAULT_TIMEOUT_MS);
  assert.strictEqual(resolveTimeoutMs("15000"), 15000);

  const client = getCanvasClient({
    CANVAS_API_TOKEN: "secret-token",
    CANVAS_BASE_URL: "https://school.instructure.com/",
    CANVAS_API_TIMEOUT_MS: "12345",
  });
  assert.strictEqual(client.defaults.baseURL, "https://school.instructure.com");
  assert.strictEqual(client.defaults.timeout, 12345);
  assert.strictEqual(client.defaults.headers["User-Agent"], `@likr/canvas-lms-mcp/${pkg.version}`);
  assert.strictEqual(client.defaults.headers.Authorization, "Bearer secret-token");

  // Same-origin redirect keeps Authorization
  const sameOriginOpts = {
    protocol: "https:",
    hostname: "school.instructure.com",
    port: "443",
    headers: { Authorization: "Bearer secret-token" },
  };
  client.defaults.beforeRedirect(sameOriginOpts);
  assert.strictEqual(sameOriginOpts.headers.Authorization, "Bearer secret-token");

  // Cross-origin redirect strips Authorization (case-insensitive)
  const crossOriginOpts = {
    protocol: "https:",
    hostname: "cdn.other.example",
    port: "",
    headers: { Authorization: "Bearer secret-token", authorization: "Bearer secret-token" },
  };
  client.defaults.beforeRedirect(crossOriginOpts);
  assert.strictEqual(crossOriginOpts.headers.Authorization, undefined);
  assert.strictEqual(crossOriginOpts.headers.authorization, undefined);
});

test("isReadOnlyMode recognizes truthy values only", () => {
  assert.strictEqual(isReadOnlyMode({}), false);
  assert.strictEqual(isReadOnlyMode({ CANVAS_READ_ONLY: "false" }), false);
  assert.strictEqual(isReadOnlyMode({ CANVAS_READ_ONLY: "true" }), true);
  assert.strictEqual(isReadOnlyMode({ CANVAS_READ_ONLY: "1" }), true);
  assert.strictEqual(isReadOnlyMode({ CANVAS_READ_ONLY: "YES" }), true);
});

test("formatToolError preserves Canvas API response details for 401/403/404/429", () => {
  const err401 = createAxiosError(401, { errors: [{ message: "Invalid access token." }] });
  const msg401 = formatToolError("call_canvas_api_get", err401);
  assert.match(msg401, /Unauthorized \(401\)/);
  assert.match(msg401, /Invalid access token/);

  const err403 = createAxiosError(403, { message: "Forbidden action" });
  const msg403 = formatToolError("call_canvas_api_post", err403);
  assert.match(msg403, /Forbidden \(403\)/);
  assert.match(msg403, /Forbidden action/);

  const err404 = createAxiosError(404, { errors: [{ message: "Course not found" }] });
  const msg404 = formatToolError("call_canvas_api_get", err404);
  assert.match(msg404, /Not Found \(404\)/);
  assert.match(msg404, /Course not found/);

  const err429 = createAxiosError(429, { message: "Rate Limit Exceeded" }, { "retry-after": "5" });
  const msg429 = formatToolError("call_canvas_api_get", err429);
  assert.match(msg429, /Rate Limited \(429\)/);
  assert.match(msg429, /Retry-After: 5/);
  assert.match(msg429, /Rate Limit Exceeded/);
});

test("stdio MCP server exposes matching version, annotations, and works offline for search_canvas_api", async () => {
  const { responses, stderr } = await sendJsonRpcSession({}, [
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "test-client", version: "1.0.0" },
      },
    },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "search_canvas_api", arguments: { query: "courses", limit: 2 } },
    },
  ]);

  assert.strictEqual(responses.get(1).result.serverInfo.version, pkg.version);
  assert.match(stderr, new RegExp(`v${pkg.version.replace(/\./g, "\\.")}`));

  const tools = responses.get(2).result.tools;
  assert.strictEqual(tools.length, 5);
  for (const tool of tools) {
    assert.ok(tool.annotations, `Missing annotations on ${tool.name}`);
  }
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
  assert.strictEqual(byName.search_canvas_api.annotations.readOnlyHint, true);
  assert.strictEqual(byName.call_canvas_api_get.annotations.readOnlyHint, true);
  assert.strictEqual(byName.call_canvas_api_post.annotations.readOnlyHint, false);
  assert.strictEqual(byName.call_canvas_api_put.annotations.readOnlyHint, false);
  assert.strictEqual(byName.call_canvas_api_delete.annotations.destructiveHint, true);

  const searchCall = responses.get(3).result;
  assert.ok(!searchCall.isError);
  const parsed = JSON.parse(searchCall.content[0].text);
  assert.strictEqual(parsed.results.length, 2);
});

test("stdio MCP server enforces CANVAS_READ_ONLY mode", async () => {
  const { responses } = await sendJsonRpcSession(
    { CANVAS_READ_ONLY: "true", CANVAS_API_TOKEN: "dummy" },
    [
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "test-client", version: "1.0.0" },
        },
      },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "tools/list" },
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "call_canvas_api_post",
          arguments: { path: "/api/v1/courses", body_params: { course: { name: "Blocked" } } },
        },
      },
    ]
  );

  const toolNames = responses.get(2).result.tools.map((t) => t.name);
  assert.deepStrictEqual(toolNames, ["search_canvas_api", "call_canvas_api_get"]);

  const blocked = responses.get(3).result;
  assert.strictEqual(blocked.isError, true);
  assert.match(blocked.content[0].text, /CANVAS_READ_ONLY/);
});
