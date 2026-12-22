#!/usr/bin/env node

const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} = require("@modelcontextprotocol/sdk/types.js");
const axios = require("axios");

const { version } = require("./package.json");
const { getCanvasClient } = require("./client");
const { allHandlers, getToolDefinitions, MUTATING_TOOLS } = require("./tools");

function isReadOnlyMode(env = process.env) {
  return ["true", "1", "yes"].includes(
    String(env.CANVAS_READ_ONLY || "").trim().toLowerCase()
  );
}

function formatToolError(name, error) {
  let errorMsg = error ? error.message : String(error);

  if (axios.isAxiosError(error) && error.response) {
    const status = error.response.status;
    const data = error.response.data;
    const serializedData = typeof data === "string" ? data : JSON.stringify(data);
    const headers = error.response.headers || {};
    const retryAfter = headers["retry-after"] ?? headers["Retry-After"];

    if (status === 401) {
      errorMsg = `Unauthorized (401): Please verify that CANVAS_API_TOKEN is valid. Canvas response: ${serializedData}`;
    } else if (status === 403) {
      errorMsg = `Forbidden (403): Insufficient permissions or rate limit exceeded. Canvas response: ${serializedData}`;
    } else if (status === 404) {
      errorMsg = `Not Found (404): The requested endpoint or resource was not found on Canvas. Canvas response: ${serializedData}`;
    } else if (status === 429) {
      const retryNote = retryAfter !== undefined ? ` (Retry-After: ${retryAfter})` : "";
      errorMsg = `Rate Limited (429): Too many requests${retryNote}. Canvas response: ${serializedData}`;
    } else {
      errorMsg = `Canvas API returned status code ${status}: ${serializedData}`;
    }
  }

  return `Error executing tool '${name}': ${errorMsg}`;
}

function createServer({ env = process.env, getClient = () => getCanvasClient(env) } = {}) {
  const server = new Server(
    {
      name: "canvas-lms-mcp",
      version,
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // List available tools
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: getToolDefinitions({ readOnly: isReadOnlyMode(env) }),
    };
  });

  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      const handler = allHandlers[name];
      if (!handler) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Unknown tool: ${name}`,
            },
          ],
        };
      }

      if (isReadOnlyMode(env) && MUTATING_TOOLS.has(name)) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Error executing tool '${name}': Write operations are disabled because CANVAS_READ_ONLY is enabled.`,
            },
          ],
        };
      }

      const client = name === "search_canvas_api" ? null : getClient();
      const result = await handler(client, args || {});

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: formatToolError(name, error),
          },
        ],
      };
    }
  });

  return server;
}

// Start the server when run directly
async function main() {
  require("dotenv").config({ quiet: true });
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`Canvas LMS MCP Server v${version} started successfully (stdio)`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Fatal error starting Canvas LMS MCP Server:", error);
    process.exit(1);
  });
}

module.exports = {
  createServer,
  formatToolError,
  isReadOnlyMode,
  main,
};
