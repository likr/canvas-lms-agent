---
name: canvas-lms
description: Use this skill when managing any Canvas LMS tasks, including checking course list, retrieving assignment details, submitting assignments, checking/grading submissions, creating modules, managing discussions, or any operations using the Canvas LMS MCP server. Always consult this skill when the user asks to interact with Canvas LMS APIs.
---

# Canvas LMS Skill Guide

This skill guide provides the entry point for utilizing the Canvas LMS MCP Server (`@likr/canvas-lms-mcp` v2.0.0) tools to interact with Canvas APIs.

## Setup / Initialization

### Standard Usage (via `npx`)
When this skill is installed via `npx skills add likr/canvas-lms-agent@canvas-lms`, configure your MCP client to run the published package:

```bash
npx -y @likr/canvas-lms-mcp
```

### Local Repository Development
When running from a local checkout of `canvas-lms-agent`, start and connect to the MCP server using:

```bash
npm --silent --prefix canvas-lms-mcp start
```

> [!IMPORTANT]
> Always run with the `--silent` flag when invoking `npm` over stdio. If `--silent` is omitted, `npm` writes startup banners to `stdout`, which corrupts the stdio JSON-RPC protocol stream and causes the agent connection to fail.

Make sure the following environment variables are supplied:
- `CANVAS_API_TOKEN`: The API access token generated from Canvas User Settings (not required for offline `search_canvas_api`).
- `CANVAS_BASE_URL`: The URL of your Canvas instance (e.g., `https://<your-institution>.instructure.com`; defaults to `https://canvas.instructure.com`).
- `CANVAS_READ_ONLY` *(optional)*: Set to `true` to hide and block `POST`/`PUT`/`DELETE` tools server-side.
- `CANVAS_API_TIMEOUT_MS` *(optional)*: Request timeout in milliseconds (default `30000`).

---

## Tool Configuration & Pagination Guidelines

### Dynamic Tool Execution
The `canvas-lms` skill no longer uses direct endpoint tools (like `get_courses`). Instead, it provides a set of 5 dynamic tools:
1. `search_canvas_api`: Use this to look up the exact HTTP method, API path, and parameter schema using space-separated keywords (e.g., `query: "get users"` or `query: "courses assignments"`). Optionally pass `method` (`GET`/`POST`/`PUT`/`DELETE`) and `limit` (default `50`, max `100`).
2. Method-specific execution tools: Use these to execute the API call based on the HTTP method of the endpoint:
   - `call_canvas_api_get`: For `GET` requests (read-only). Takes `path`, optional `query_params`, optional `auto_paginate` (boolean), and optional `max_pages` (default `10`, max `50`).
   - `call_canvas_api_post`: For `POST` requests (creates resources). Takes `path`, optional `query_params`, and optional `body_params`.
   - `call_canvas_api_put`: For `PUT` requests (updates resources). Takes `path`, optional `query_params`, and optional `body_params`.
   - `call_canvas_api_delete`: For `DELETE` requests (deletes resources). Takes `path` and optional `query_params`.

Splitting execution tools by HTTP method enables MCP clients to auto-approve read-only calls (`search_canvas_api`, `call_canvas_api_get`) while keeping user confirmation enabled for mutating calls (`call_canvas_api_post`, `call_canvas_api_put`, `call_canvas_api_delete`).

**Note:** The detailed guides (e.g., `student_guide.md`, `teacher_guide.md`) document the REST API endpoints and methods (e.g., "Use `GET /api/v1/courses`"). Call them using the corresponding method-specific tool (e.g., `call_canvas_api_get` for `GET /api/v1/courses`). If an endpoint isn't listed or you are unsure about its parameters, use `search_canvas_api` to look it up.

### Path Construction & Nested Body Parameters
- **Concrete paths**: Always substitute path parameters (e.g., `:course_id`, `:id`, `:user_id`) directly into `path` (e.g., `/api/v1/courses/12345/assignments`). Never send template literals like `:course_id`.
- **Nested `body_params`**: When Canvas API documentation lists bracket-notated parameters (e.g., `assignment[name]`, `enrollment[user_id]`, `submission[posted_grade]`), pass them as nested JSON objects inside `body_params` (e.g., `{ "path": "/api/v1/courses/12345/assignments", "body_params": { "assignment": { "name": "Homework 1" } } }`).

### Pagination
`call_canvas_api_get` returns a single page by default:
- Canvas defaults to a small `per_page` (typically 10, max 100). When you expect multiple results, explicitly pass `page` and `per_page` within `query_params` (e.g., `query_params: { page: 1, per_page: 50 }`), and increment `page` if the returned array length equals `per_page`.
- Alternatively, pass `auto_paginate: true` (and optionally `max_pages`, default `10`, max `50`) to have `call_canvas_api_get` automatically follow Canvas same-origin `Link` `rel="next"` headers for array responses.

---

## Task Delegation by Role (Progressive Disclosure)

Depending on the role of the user (e.g., student vs. teacher/staff) and the objective of the request, navigate to the appropriate role guide below:

### 1. Student Role tasks
If the user is a student or the task involves student-specific operations (e.g., submitting assignments, taking quizzes, checking personal grades and feedback):
- **Go to**: [student_guide.md](references/roles/student_guide.md)

### 2. Teacher / Staff / Admin Role tasks
If the user is a teacher, TA, or administrator, or the task involves managing course structures, grading, creating assignments/quizzes, generating reports, or system administration:
- **Go to**: [teacher_guide.md](references/roles/teacher_guide.md)
