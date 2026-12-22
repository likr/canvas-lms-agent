# Canvas LMS MCP Server

A Model Context Protocol (MCP) server that connects Large Language Models (LLMs) to Canvas LMS APIs, enabling AI agents to manage courses, assignments, student submissions, discussions, announcements, analytics, and more.

## Features

- **Dynamic Full-API Coverage (1,087 endpoints)**: Search and invoke Canvas LMS REST API endpoints through 5 compact, HTTP-method-specific tools instead of bloating context with 1,000+ individual tool schemas.
- **Course Management**: List courses, search users, inspect sections, manage modules/pages, and check course files and rubrics.
- **Assignment Operations**: Retrieve, create, update, and delete assignments and quizzes (including New Quizzes under `/api/quiz/v1`).
- **Submissions & Grading**: Retrieve student submissions, submit work, post grades/comments, and handle role-adaptive workflows (student vs. educator).
- **Discussions & Announcements**: Create, read, and reply to discussion topics, announcements, and inbox conversations.
- **Calendar & Planning**: Fetch planner items, calendar events, and appointment groups.
- **Analytics & Administration**: Query course/account analytics, run reports, manage blueprints and content migrations, and handle SIS imports and LTI tools.

---

## Available Tools

| Tool | Description | Arguments |
| --- | --- | --- |
| `search_canvas_api` | Search Canvas LMS API endpoints and parameter schemas by path or description (returns up to 50 matches plus `total_matches` and `truncated`). | `query` (string, required) |
| `call_canvas_api_get` | Execute a `GET` request to retrieve Canvas resources. | `path` (string, required), `query_params` (object) |
| `call_canvas_api_post` | Execute a `POST` request to create Canvas resources. | `path` (string, required), `query_params` (object), `body_params` (object) |
| `call_canvas_api_put` | Execute a `PUT` request to update Canvas resources. | `path` (string, required), `query_params` (object), `body_params` (object) |
| `call_canvas_api_delete` | Execute a `DELETE` request to delete Canvas resources. | `path` (string, required), `query_params` (object) |

### Recommended Auto-Approve Configuration

Because tools are separated by HTTP method, MCP clients can safely apply fine-grained approval rules:

- **Auto-approve (read-only)**: `search_canvas_api`, `call_canvas_api_get`
- **Require confirmation (mutating)**: `call_canvas_api_post`, `call_canvas_api_put`, `call_canvas_api_delete`

### Important Usage Notes

- **Concrete paths**: Replace path parameter placeholders (e.g., `:course_id`, `:id`) before calling. Pass `/api/v1/courses/12345/assignments`, not `/api/v1/courses/:course_id/assignments`.
- **Manual pagination**: The execution tools do **not** auto-paginate. Pass `page` and `per_page` in `query_params` (Canvas typically defaults to 10 items per page, max 100), and fetch the next page when the returned array length equals `per_page`.
- **Nested body parameters**: When a Canvas API endpoint documents bracket-notated parameters (e.g., `assignment[name]`, `enrollment[user_id]`), pass a nested JSON object inside `body_params`:
  ```json
  {
    "path": "/api/v1/courses/12345/assignments",
    "body_params": {
      "assignment": {
        "name": "Homework 1",
        "points_possible": 100,
        "submission_types": ["online_text_entry"],
        "published": false
      }
    }
  }
  ```

### Upgrading from v1.x to v2.0.0

v2.0.0 introduces a **breaking change**: the single `call_canvas_api` tool from v1.x has been split into four HTTP-method-specific tools (`call_canvas_api_get`, `call_canvas_api_post`, `call_canvas_api_put`, and `call_canvas_api_delete`). Update any client allowlists, auto-approve configurations, or agent prompts accordingly.

---

## Prerequisites

- **Node.js**: Version 18 or higher.
- **Canvas API Token**: Generate a token from your Canvas instance under **Account** > **Settings** > **Approved Integrations** > **New Access Token**.
- **Canvas Base URL**: The URL of your Canvas instance (e.g., `https://canvas.instructure.com` or `https://<your-institution>.instructure.com`).

---

## Configuration & Usage

The easiest way to run the MCP server is via `npx`, which downloads and runs the server automatically.

### 1. Claude Desktop

Add the following configuration to your Claude Desktop configuration file:
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "canvas-lms": {
      "command": "npx",
      "args": [
        "-y",
        "@likr/canvas-lms-mcp"
      ],
      "env": {
        "CANVAS_BASE_URL": "https://canvas.instructure.com",
        "CANVAS_API_TOKEN": "YOUR_CANVAS_API_TOKEN_HERE"
      }
    }
  }
}
```

### 2. Cursor

1. Open Cursor and go to **Settings** > **Features** > **MCP**.
2. Click **+ Add New MCP Server**.
3. Configure the following:
   - **Name**: `canvas-lms`
   - **Type**: `command`
   - **Command**: `npx -y @likr/canvas-lms-mcp`
4. Set the following Environment Variables in the Cursor interface:
   - `CANVAS_BASE_URL`: `https://canvas.instructure.com` (or your custom instance URL)
   - `CANVAS_API_TOKEN`: `YOUR_CANVAS_API_TOKEN_HERE`

### 3. Cline / Roo-Code

Add the server configuration to your Cline / Roo-Code MCP settings file (`cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "canvas-lms": {
      "command": "npx",
      "args": [
        "-y",
        "@likr/canvas-lms-mcp"
      ],
      "env": {
        "CANVAS_BASE_URL": "https://canvas.instructure.com",
        "CANVAS_API_TOKEN": "YOUR_CANVAS_API_TOKEN_HERE"
      }
    }
  }
}
```

### Running from a Local Clone

When pointing an MCP client at a local checkout via `npm`, always include `--silent` so npm startup banners do not corrupt the stdio JSON-RPC stream:

```json
{
  "mcpServers": {
    "canvas-lms": {
      "command": "npm",
      "args": [
        "--silent",
        "--prefix",
        "/path/to/canvas-lms-agent/canvas-lms-mcp",
        "start"
      ],
      "env": {
        "CANVAS_BASE_URL": "https://canvas.instructure.com",
        "CANVAS_API_TOKEN": "YOUR_CANVAS_API_TOKEN_HERE"
      }
    }
  }
}
```

---

## Canvas LMS Skill

The companion repository provides a dedicated [`canvas-lms` skill](https://github.com/likr/canvas-lms-agent/blob/master/.agents/skills/canvas-lms/SKILL.md) for AI agents (supporting Antigravity or standard skill configurations). This skill provides structured best practices, role-adaptive behaviors (student vs. educator workflows), and REST endpoint reference guides to interact with the Canvas LMS APIs effectively.

To install this skill in your agent workspace, run:

```bash
npx skills add likr/canvas-lms-agent@canvas-lms
```

---

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `CANVAS_BASE_URL` | The base URL of your Canvas LMS instance (e.g., `https://canvas.instructure.com`). | `https://canvas.instructure.com` |
| `CANVAS_API_TOKEN` | Your Canvas API personal access token. **(Required)** | None |

---

## Development

If you wish to run the server locally for development:

1. Clone the repository and navigate to the directory:
   ```bash
   git clone https://github.com/likr/canvas-lms-agent.git
   cd canvas-lms-agent/canvas-lms-mcp
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables in a `.env` file (required when connecting to a live Canvas instance):
   ```env
   CANVAS_BASE_URL=https://canvas.instructure.com
   CANVAS_API_TOKEN=your_token_here
   ```
4. Start the server (use `npm --silent start` when attaching to an MCP client over stdio):
   ```bash
   npm --silent start
   ```
5. Run offline unit tests (uses Node's built-in `node:test` runner):
   ```bash
   npm test
   ```

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
