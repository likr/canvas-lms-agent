const path = require("path");
const fs = require("fs");
const { callCanvasApi } = require("./helper");

// Load endpoints synchronously since it's just a JSON file and needed at startup
const endpointsPath = path.join(__dirname, "endpoints.json");
const endpointsData = JSON.parse(fs.readFileSync(endpointsPath, "utf-8"));

const MUTATING_TOOLS = new Set([
  "call_canvas_api_post",
  "call_canvas_api_put",
  "call_canvas_api_delete",
]);

const DEFAULT_SEARCH_LIMIT = 50;
const MAX_SEARCH_LIMIT = 100;

const allDefinitions = [
  {
    name: "search_canvas_api",
    description:
      "Search for Canvas LMS API endpoints and their schemas using space-separated keywords. Use this when you need to find the correct path, method, or parameters for a Canvas LMS API call.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Space-separated search keywords matched across method, path, description, and parameter names (e.g., 'courses', 'get users', 'submissions grade').",
        },
        method: {
          type: "string",
          enum: ["GET", "POST", "PUT", "DELETE"],
          description: "Optional HTTP method filter.",
        },
        limit: {
          type: "integer",
          description: "Maximum number of matching endpoints to return (default 50, max 100).",
        },
      },
      required: ["query"],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "call_canvas_api_get",
    description:
      "Call a Canvas LMS API endpoint using GET method. Use this for retrieving resources. You must construct the path yourself (e.g., /api/v1/courses/1). Do NOT use path templates like :course_id.",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Relative API path starting with a single slash (e.g., /api/v1/courses/1).",
        },
        query_params: {
          type: "object",
          description: "Query parameters (optional)",
        },
        auto_paginate: {
          type: "boolean",
          description:
            "When true, automatically follow Canvas Link rel=\"next\" headers for array responses (default false).",
        },
        max_pages: {
          type: "integer",
          description:
            "Maximum number of pages to fetch when auto_paginate is true (default 10, max 50).",
        },
      },
      required: ["path"],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "call_canvas_api_post",
    description:
      "Call a Canvas LMS API endpoint using POST method. Use this for creating resources. You must construct the path yourself.",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Relative API path starting with a single slash (e.g., /api/v1/courses).",
        },
        query_params: {
          type: "object",
          description: "Query parameters (optional)",
        },
        body_params: {
          type: "object",
          description: "Body parameters (optional)",
        },
      },
      required: ["path"],
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
  },
  {
    name: "call_canvas_api_put",
    description:
      "Call a Canvas LMS API endpoint using PUT method. Use this for updating resources. You must construct the path yourself.",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Relative API path starting with a single slash (e.g., /api/v1/courses/1).",
        },
        query_params: {
          type: "object",
          description: "Query parameters (optional)",
        },
        body_params: {
          type: "object",
          description: "Body parameters (optional)",
        },
      },
      required: ["path"],
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "call_canvas_api_delete",
    description:
      "Call a Canvas LMS API endpoint using DELETE method. Use this for deleting resources. You must construct the path yourself.",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Relative API path starting with a single slash (e.g., /api/v1/courses/1).",
        },
        query_params: {
          type: "object",
          description: "Query parameters (optional)",
        },
      },
      required: ["path"],
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
];

function clampLimit(rawLimit) {
  if (rawLimit === undefined || rawLimit === null) {
    return DEFAULT_SEARCH_LIMIT;
  }
  const parsed = Number(rawLimit);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_SEARCH_LIMIT;
  }
  return Math.min(Math.max(Math.floor(parsed), 1), MAX_SEARCH_LIMIT);
}

function getToolDefinitions({ readOnly = false } = {}) {
  if (!readOnly) {
    return allDefinitions;
  }
  return allDefinitions.filter((tool) => !MUTATING_TOOLS.has(tool.name));
}

const allHandlers = {
  search_canvas_api: async (_client, args = {}) => {
    const trimmedQuery = String(args.query || "").trim().toLowerCase();
    const tokens = trimmedQuery ? trimmedQuery.split(/\s+/).filter(Boolean) : [];
    const methodFilter = args.method ? String(args.method).trim().toUpperCase() : null;
    const limit = clampLimit(args.limit);

    if (tokens.length === 0 && !methodFilter) {
      return {
        results: [],
        total_matches: 0,
        truncated: false,
      };
    }

    const scored = [];

    for (const ep of endpointsData) {
      if (methodFilter && ep.method.toUpperCase() !== methodFilter) {
        continue;
      }

      if (tokens.length === 0) {
        scored.push({ ep, score: 0 });
        continue;
      }

      const epMethod = ep.method.toLowerCase();
      const epPath = ep.path.toLowerCase();
      const pathSegments = epPath.split("/").filter(Boolean);
      const epDesc = (ep.description || "").toLowerCase();
      const paramNames = Object.keys(ep.parameters || {}).map((key) => key.toLowerCase());

      let allMatched = true;
      let score = 0;

      for (const token of tokens) {
        const matchesMethod = epMethod === token;
        const matchesPathSegment = pathSegments.includes(token);
        const matchesPath = epPath.includes(token);
        const matchesDesc = epDesc.includes(token);
        const matchesParam = paramNames.some((name) => name.includes(token));

        if (!matchesMethod && !matchesPath && !matchesDesc && !matchesParam) {
          allMatched = false;
          break;
        }

        if (matchesPathSegment) {
          score += 30;
        } else if (matchesPath) {
          score += 20;
        }
        if (matchesMethod) {
          score += 15;
        }
        if (matchesDesc) {
          score += 5;
        }
        if (matchesParam) {
          score += 3;
        }
      }

      if (!allMatched) {
        continue;
      }

      if (epPath.includes(trimmedQuery)) {
        score += 100;
      }
      if (epDesc.includes(trimmedQuery)) {
        score += 10;
      }

      scored.push({ ep, score });
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (a.ep.path.length !== b.ep.path.length) {
        return a.ep.path.length - b.ep.path.length;
      }
      const pathCmp = a.ep.path.localeCompare(b.ep.path);
      if (pathCmp !== 0) {
        return pathCmp;
      }
      return a.ep.method.localeCompare(b.ep.method);
    });

    return {
      results: scored.slice(0, limit).map((item) => item.ep),
      total_matches: scored.length,
      truncated: scored.length > limit,
    };
  },
  call_canvas_api_get: async (client, args = {}) => {
    return callCanvasApi(client, "GET", args.path, args.query_params || {}, {}, {
      autoPaginate: Boolean(args.auto_paginate),
      maxPages: args.max_pages,
    });
  },
  call_canvas_api_post: async (client, args = {}) => {
    return callCanvasApi(client, "POST", args.path, args.query_params || {}, args.body_params || {});
  },
  call_canvas_api_put: async (client, args = {}) => {
    return callCanvasApi(client, "PUT", args.path, args.query_params || {}, args.body_params || {});
  },
  call_canvas_api_delete: async (client, args = {}) => {
    return callCanvasApi(client, "DELETE", args.path, args.query_params || {}, {});
  },
};

module.exports = {
  allDefinitions,
  allHandlers,
  getToolDefinitions,
  MUTATING_TOOLS,
};
