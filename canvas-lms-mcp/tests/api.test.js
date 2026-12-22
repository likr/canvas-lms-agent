const test = require("node:test");
const assert = require("node:assert");
const { allHandlers } = require("../tools/index");
const { callCanvasApi, validateCanvasPath, parseNextLink } = require("../tools/helper");

test("search_canvas_api returns matching results for single keyword", async () => {
  const handler = allHandlers.search_canvas_api;
  const result = await handler(null, { query: "courses" });
  assert.ok(result.results.length > 0, "Should return some results");
  assert.ok(result.total_matches > 0, "Total matches should be > 0");
  assert.strictEqual(result.truncated, result.total_matches > 50);
});

test("search_canvas_api supports multi-word search, method filter, and ranking", async () => {
  const handler = allHandlers.search_canvas_api;

  const getUsers = await handler(null, { query: "get users" });
  assert.ok(getUsers.results.length > 0, "Multi-word query 'get users' should match");
  assert.ok(
    getUsers.results.every(
      (ep) =>
        ep.method === "GET" ||
        ep.path.toLowerCase().includes("get") ||
        (ep.description || "").toLowerCase().includes("get") ||
        Object.keys(ep.parameters || {}).some((k) => k.toLowerCase().includes("get"))
    )
  );

  const deleteCourses = await handler(null, { query: "courses assignments", method: "DELETE" });
  assert.ok(deleteCourses.results.length > 0, "Filtered query should return results");
  assert.ok(deleteCourses.results.every((ep) => ep.method === "DELETE"));

  const ranked = await handler(null, { query: "/api/v1/courses" });
  assert.ok(ranked.results.length > 0);
  assert.strictEqual(ranked.results[0].path, "/api/v1/courses");
});

test("search_canvas_api clamps limit and handles empty query", async () => {
  const handler = allHandlers.search_canvas_api;

  const limited = await handler(null, { query: "courses", limit: 5 });
  assert.strictEqual(limited.results.length, 5);
  assert.strictEqual(limited.truncated, true);

  const minClamped = await handler(null, { query: "courses", limit: 0 });
  assert.strictEqual(minClamped.results.length, 1);

  const maxClamped = await handler(null, { query: "courses", limit: 999 });
  assert.ok(maxClamped.results.length <= 100);

  const empty = await handler(null, { query: "   " });
  assert.deepStrictEqual(empty, { results: [], total_matches: 0, truncated: false });

  const methodOnly = await handler(null, { query: "", method: "GET", limit: 3 });
  assert.strictEqual(methodOnly.results.length, 3);
  assert.ok(methodOnly.results.every((ep) => ep.method === "GET"));
});

test("call_canvas_api_get formats GET request correctly", async () => {
  const handler = allHandlers.call_canvas_api_get;
  let calledConfig = null;
  const mockClient = async (config) => {
    calledConfig = config;
    return { data: { success: true } };
  };

  const result = await handler(mockClient, {
    path: "/api/v1/courses/1",
    query_params: { include: ["term"] },
  });

  assert.strictEqual(calledConfig.method, "get");
  assert.strictEqual(calledConfig.url, "/api/v1/courses/1");
  assert.deepStrictEqual(calledConfig.params, { include: ["term"] });
  assert.deepStrictEqual(result, { success: true });
});

test("call_canvas_api_post formats POST request correctly", async () => {
  const handler = allHandlers.call_canvas_api_post;
  let calledConfig = null;
  const mockClient = async (config) => {
    calledConfig = config;
    return { data: { created: true } };
  };

  const result = await handler(mockClient, {
    path: "/api/v1/courses",
    body_params: { course: { name: "New Course" } },
  });

  assert.strictEqual(calledConfig.method, "post");
  assert.strictEqual(calledConfig.url, "/api/v1/courses");
  assert.deepStrictEqual(calledConfig.data, { course: { name: "New Course" } });
  assert.deepStrictEqual(result, { created: true });
});

test("call_canvas_api_put formats PUT request correctly", async () => {
  const handler = allHandlers.call_canvas_api_put;
  let calledConfig = null;
  const mockClient = async (config) => {
    calledConfig = config;
    return { data: { updated: true } };
  };

  const result = await handler(mockClient, {
    path: "/api/v1/courses/1",
    body_params: { course: { name: "Updated Course" } },
  });

  assert.strictEqual(calledConfig.method, "put");
  assert.strictEqual(calledConfig.url, "/api/v1/courses/1");
  assert.deepStrictEqual(calledConfig.data, { course: { name: "Updated Course" } });
  assert.deepStrictEqual(result, { updated: true });
});

test("call_canvas_api_delete formats DELETE request correctly", async () => {
  const handler = allHandlers.call_canvas_api_delete;
  let calledConfig = null;
  const mockClient = async (config) => {
    calledConfig = config;
    return { data: { deleted: true } };
  };

  const result = await handler(mockClient, {
    path: "/api/v1/courses/1",
  });

  assert.strictEqual(calledConfig.method, "delete");
  assert.strictEqual(calledConfig.url, "/api/v1/courses/1");
  assert.deepStrictEqual(result, { deleted: true });
});

test("validateCanvasPath accepts valid Canvas paths and rejects unsafe/template paths", () => {
  const validPaths = [
    "/api/v1/courses/1",
    "/api/quiz/v1/courses/1/quizzes",
    "/files/10/download",
    "/api/v1/courses/sis_course_id:CS101/users",
    "/api/v1/courses/1/assignments?per_page=50",
  ];
  for (const p of validPaths) {
    assert.strictEqual(validateCanvasPath(p), p, `Expected valid path: ${p}`);
  }

  const invalidPaths = [
    "",
    "api/v1/courses",
    "https://evil.example/x",
    "//evil.example/x",
    "/api/v1/../secret",
    "/api/v1/%2e%2e/secret",
    "/api/v1/%2f..%2fsecret",
    "/api/v1/courses/:course_id",
    "/api/v1/courses/{id}",
    "/api/v1/*splat",
    "/api/v1/courses with space",
    "/api/v1/courses\\evil",
  ];
  for (const p of invalidPaths) {
    assert.throws(() => validateCanvasPath(p), `Expected invalid path to throw: ${p}`);
  }
});

test("parseNextLink parses RFC 5988 Link headers", () => {
  assert.strictEqual(
    parseNextLink(
      '<https://canvas.example.com/api/v1/courses?page=1>; rel="current", <https://canvas.example.com/api/v1/courses?page=2>; rel="next"'
    ),
    "https://canvas.example.com/api/v1/courses?page=2"
  );
  assert.strictEqual(
    parseNextLink("</api/v1/courses?page=3>; rel=next"),
    "/api/v1/courses?page=3"
  );
  assert.strictEqual(
    parseNextLink('<https://canvas.example.com/api/v1/courses?page=2>; rel="last"'),
    null
  );
  assert.strictEqual(parseNextLink(undefined), null);
});

test("callCanvasApi supports autoPaginate, maxPages, non-array passthrough, and rejects cross-origin links", async () => {
  const calls = [];
  const mockClient = async (config) => {
    calls.push(config);
    if (calls.length === 1) {
      return {
        data: [{ id: 1 }],
        headers: {
          link: '<https://canvas.example.com/api/v1/courses?page=2>; rel="next"',
        },
      };
    }
    if (calls.length === 2) {
      return {
        data: [{ id: 2 }],
        headers: {
          link: '<https://canvas.example.com/api/v1/courses?page=3>; rel="next"',
        },
      };
    }
    return { data: [{ id: 3 }], headers: {} };
  };
  mockClient.defaults = { baseURL: "https://canvas.example.com" };

  // Default: single page only
  const singlePage = await callCanvasApi(mockClient, "GET", "/api/v1/courses", { per_page: 1 });
  assert.deepStrictEqual(singlePage, [{ id: 1 }]);
  assert.strictEqual(calls.length, 1);

  // Auto-paginate all 3 pages
  calls.length = 0;
  const allPages = await callCanvasApi(
    mockClient,
    "GET",
    "/api/v1/courses",
    { per_page: 1 },
    {},
    { autoPaginate: true }
  );
  assert.deepStrictEqual(allPages, [{ id: 1 }, { id: 2 }, { id: 3 }]);
  assert.strictEqual(calls.length, 3);
  assert.strictEqual(calls[1].url, "/api/v1/courses?page=2");
  assert.strictEqual(calls[1].params, undefined);

  // Respect maxPages cap
  calls.length = 0;
  const capped = await callCanvasApi(
    mockClient,
    "GET",
    "/api/v1/courses",
    {},
    {},
    { autoPaginate: true, maxPages: 2 }
  );
  assert.deepStrictEqual(capped, [{ id: 1 }, { id: 2 }]);
  assert.strictEqual(calls.length, 2);

  // Non-array response passthrough
  const objClient = async () => ({
    data: { id: 42 },
    headers: { link: '</api/v1/courses?page=2>; rel="next"' },
  });
  objClient.defaults = { baseURL: "https://canvas.example.com" };
  const objRes = await callCanvasApi(objClient, "GET", "/api/v1/courses/42", {}, {}, { autoPaginate: true });
  assert.deepStrictEqual(objRes, { id: 42 });

  // Cross-origin Link rejected
  const crossOriginClient = async () => ({
    data: [{ id: 1 }],
    headers: { link: '<https://evil.example.com/steal?page=2>; rel="next"' },
  });
  crossOriginClient.defaults = { baseURL: "https://canvas.example.com" };
  await assert.rejects(
    () => callCanvasApi(crossOriginClient, "GET", "/api/v1/courses", {}, {}, { autoPaginate: true }),
    /cross-origin/i
  );

  // Forward auto_paginate and max_pages via call_canvas_api_get handler
  calls.length = 0;
  const viaHandler = await allHandlers.call_canvas_api_get(mockClient, {
    path: "/api/v1/courses",
    auto_paginate: true,
    max_pages: 2,
  });
  assert.deepStrictEqual(viaHandler, [{ id: 1 }, { id: 2 }]);
});

test("callCanvasApi retries 429 on GET/POST and 503 only on GET", async () => {
  const sleepCalls = [];
  const fakeSleep = async (ms) => {
    sleepCalls.push(ms);
  };

  // 429 with Retry-After on POST
  let post429Attempts = 0;
  const post429Client = async () => {
    post429Attempts += 1;
    if (post429Attempts === 1) {
      const err = new Error("Rate limited");
      err.response = { status: 429, headers: { "retry-after": "2" }, data: {} };
      throw err;
    }
    return { data: { ok: true } };
  };
  const post429Res = await callCanvasApi(
    post429Client,
    "POST",
    "/api/v1/courses",
    {},
    { name: "Test" },
    { sleep: fakeSleep, baseDelayMs: 100 }
  );
  assert.deepStrictEqual(post429Res, { ok: true });
  assert.strictEqual(post429Attempts, 2);
  assert.deepStrictEqual(sleepCalls, [2000]);

  // 503 on GET retries with exponential backoff
  sleepCalls.length = 0;
  let get503Attempts = 0;
  const get503Client = async () => {
    get503Attempts += 1;
    if (get503Attempts <= 2) {
      const err = new Error("Unavailable");
      err.response = { status: 503, headers: {}, data: {} };
      throw err;
    }
    return { data: { recovered: true } };
  };
  const get503Res = await callCanvasApi(
    get503Client,
    "GET",
    "/api/v1/courses",
    {},
    {},
    { sleep: fakeSleep, baseDelayMs: 100, maxRetries: 2 }
  );
  assert.deepStrictEqual(get503Res, { recovered: true });
  assert.strictEqual(get503Attempts, 3);
  assert.deepStrictEqual(sleepCalls, [100, 200]);

  // 503 on POST does NOT retry
  sleepCalls.length = 0;
  let post503Attempts = 0;
  const post503Client = async () => {
    post503Attempts += 1;
    const err = new Error("Unavailable");
    err.response = { status: 503, headers: {}, data: {} };
    throw err;
  };
  await assert.rejects(
    () =>
      callCanvasApi(
        post503Client,
        "POST",
        "/api/v1/courses",
        {},
        {},
        { sleep: fakeSleep, baseDelayMs: 100 }
      ),
    /Unavailable/
  );
  assert.strictEqual(post503Attempts, 1);
  assert.deepStrictEqual(sleepCalls, []);

  // Stops after maxRetries on repeated 429
  sleepCalls.length = 0;
  let always429Attempts = 0;
  const always429Client = async () => {
    always429Attempts += 1;
    const err = new Error("Still rate limited");
    err.response = { status: 429, headers: {}, data: {} };
    throw err;
  };
  await assert.rejects(
    () =>
      callCanvasApi(
        always429Client,
        "GET",
        "/api/v1/courses",
        {},
        {},
        { sleep: fakeSleep, baseDelayMs: 50, maxRetries: 2 }
      ),
    /Still rate limited/
  );
  assert.strictEqual(always429Attempts, 3);
  assert.deepStrictEqual(sleepCalls, [50, 100]);
});
