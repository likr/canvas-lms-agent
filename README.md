# Canvas LMS Agent

AI agent integration for **Canvas LMS**, combining a lightweight Model Context Protocol (MCP) server with a role-adaptive agent skill.

## Deliverables

- **Canvas LMS MCP Server ([`@likr/canvas-lms-mcp`](canvas-lms-mcp/README.md), v2.0.0)**: A stdio MCP server in plain JavaScript that exposes **1,087** Canvas LMS REST API endpoints through 5 dynamic, HTTP-method-specific tools.
- **Canvas LMS Agent Skill ([`canvas-lms`](.agents/skills/canvas-lms/SKILL.md))**: Structured guidance, role-based workflows (Student vs. Teacher/TA/Admin), and endpoint references for using the MCP server effectively.

---

## Architecture & Available MCP Tools (v2.0.0)

Instead of registering over a thousand individual tool schemas, `@likr/canvas-lms-mcp` exposes a compact set of 5 dynamic tools backed by `canvas-lms-mcp/tools/endpoints.json`:

| Tool | Purpose | Parameters |
| --- | --- | --- |
| `search_canvas_api` | Search Canvas API endpoints and parameter schemas by keyword | `query` (required) |
| `call_canvas_api_get` | Execute a `GET` request to read resources | `path` (required), `query_params` |
| `call_canvas_api_post` | Execute a `POST` request to create resources | `path` (required), `query_params`, `body_params` |
| `call_canvas_api_put` | Execute a `PUT` request to update resources | `path` (required), `query_params`, `body_params` |
| `call_canvas_api_delete` | Execute a `DELETE` request to delete resources | `path` (required), `query_params` |

### Key Design Details

- **HTTP-method split for auto-approve safety**: In v2.0.0, execution was split by HTTP method so MCP clients can auto-approve read-only tools (`search_canvas_api`, `call_canvas_api_get`) while prompting for user confirmation on mutating tools (`call_canvas_api_post`, `call_canvas_api_put`, `call_canvas_api_delete`).
- **Concrete paths**: Construct concrete API paths with IDs filled in (e.g., `/api/v1/courses/12345/assignments`). Do not pass placeholders such as `:course_id`.
- **Manual pagination**: Execution tools do not auto-paginate. Pass `page` and `per_page` inside `query_params` and request subsequent pages when the returned array length equals `per_page`.

---

## Quick Start

### Prerequisites

- **Node.js** 18 or higher
- **Canvas API Token**: Generate one under **Account** > **Settings** > **Approved Integrations** > **New Access Token**
- **Canvas Base URL**: Your Canvas instance URL (e.g., `https://<your-institution>.instructure.com` or `https://canvas.instructure.com`)

### 1. Run the MCP Server

```json
{
  "mcpServers": {
    "canvas-lms": {
      "command": "npx",
      "args": ["-y", "@likr/canvas-lms-mcp"],
      "env": {
        "CANVAS_BASE_URL": "https://canvas.instructure.com",
        "CANVAS_API_TOKEN": "YOUR_CANVAS_API_TOKEN_HERE"
      }
    }
  }
}
```

See [canvas-lms-mcp/README.md](canvas-lms-mcp/README.md) for client-specific setup instructions (Claude Desktop, Cursor, and Cline / Roo-Code), parameter usage notes, and v1.x-to-v2.0.0 migration details.

### 2. Install the Agent Skill

```bash
npx skills add likr/canvas-lms-agent@canvas-lms
```

See [.agents/skills/canvas-lms/SKILL.md](.agents/skills/canvas-lms/SKILL.md) for workflow guidance and role/feature references.

---

## Repository Structure

```text
.
├── canvas-lms-mcp/            # @likr/canvas-lms-mcp Node.js MCP server (v2.0.0)
│   ├── index.js               # stdio MCP server entrypoint
│   ├── client.js              # Axios client factory configured from env vars
│   ├── tools/
│   │   ├── index.js           # Tool definitions and handlers (5 dynamic tools)
│   │   ├── helper.js          # Shared Axios request helper
│   │   └── endpoints.json     # Generated index of 1,087 Canvas REST API endpoints
│   ├── tests/                 # Offline unit tests (node:test)
│   └── generate_tools.py      # Generates tools/endpoints.json from docs/
├── .agents/
│   ├── AGENTS.md              # Project-scoped rules for AI agents
│   ├── references/
│   │   └── git_workflow.md    # Testing, commit, and Pull Request workflow
│   └── skills/
│       └── canvas-lms/        # Distributable canvas-lms skill and references
│           ├── SKILL.md
│           └── references/
│               ├── roles/     # Student and Teacher/Admin guides
│               └── features/  # Domain-specific REST endpoint references
├── download_docs.py           # Downloads Instructure Canvas developer docs into docs/
└── verify_docs.py             # Checks downloaded docs and rewritten links
```

---

## Development & Updating API Definitions

### Install and Run Tests

```bash
npm --prefix canvas-lms-mcp install
npm --prefix canvas-lms-mcp test
```

### Start the Server Locally (stdio MCP)

```bash
npm --silent --prefix canvas-lms-mcp start
```

Always pass `--silent` when launching via `npm` inside an MCP client configuration; otherwise npm startup banners written to `stdout` will corrupt the stdio JSON-RPC stream.

### Update `endpoints.json`

1. Download official Instructure Canvas developer docs into the gitignored `docs/` directory:
   ```bash
   python3 download_docs.py
   ```
2. Verify downloaded pages and internal link rewriting:
   ```bash
   python3 verify_docs.py
   ```
3. Regenerate `canvas-lms-mcp/tools/endpoints.json` using `canvas-lms-mcp/generate_tools.py` (note: update `WORKSPACE_DIR` in `generate_tools.py` to match your local checkout path before running it).

---

## Contributing & Git Workflow

Direct commits to `master` are restricted. Perform all changes on the `dev` branch, run `npm --prefix canvas-lms-mcp test`, and open a Pull Request to merge `dev` into `master`. See [.agents/AGENTS.md](.agents/AGENTS.md) and [.agents/references/git_workflow.md](.agents/references/git_workflow.md) for full guidelines.

## License

This project is licensed under the MIT License. See [canvas-lms-mcp/LICENSE](canvas-lms-mcp/LICENSE) for details.
