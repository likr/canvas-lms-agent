# Git Workflow & Task Completion Guide

This document details the mandatory workflow to execute upon completing any task in the Canvas LMS Agent workspace. All agents must follow this workflow to ensure code quality and adhere to branch protection policies.

## Workflow Overview

```mermaid
graph TD
    A[Complete Code Changes] --> B[Run Node.js Tests]
    B -->|Tests Pass| C[Check Current Branch]
    B -->|Tests Fail| A
    C -->|On dev branch| D[Commit & Push]
    D --> E[Create Pull Request to master]
```

---

## 1. Run Unit & Integration Tests
Before committing any changes, you must ensure that all tests pass. Never commit broken code.

### Node.js Tests
Run the unit and integration tests under `canvas-lms-mcp`:
```bash
npm --prefix canvas-lms-mcp test
```
All tests must pass. Note that `npm --prefix canvas-lms-mcp test` runs offline unit tests using Node's built-in `node:test` runner and does not require a `.env` file. A `.env` file with `CANVAS_API_TOKEN` and `CANVAS_BASE_URL` is only required when running the MCP server against a live Canvas instance. If any test fails, fix the code and re-run.

---

## 2. Document and Persist Learnings (AGENTS.md)
Before committing, evaluate whether this task yielded reusable patterns, API usage gotchas, technical guidelines, or process optimizations that should apply to future tasks.

### Enforce Progressive Disclosure
When persisting rules to [AGENTS.md](../AGENTS.md), you must keep the main rules file clean, concise, and scannable:

1. **High-Level Bullet in AGENTS.md**: Add only a brief description of the rule under the relevant header in `AGENTS.md`.
2. **Detailed Document in references/**: Place code snippets, exhaustive command options, error logs, and detailed descriptions in a new Markdown file within `.agents/references/` (e.g., `.agents/references/new_guideline.md`).
3. **Link**: Insert a relative Markdown link in `AGENTS.md` pointing to the new detail file (e.g., `[new_guideline.md](references/new_guideline.md)`).

---

## 3. Prepare and Commit Changes
Verify that you are on the `dev` branch. Direct commits to `master` are prohibited.

### Check Status
Ensure all modified files (including `AGENTS.md` and any newly added reference files in `.agents/references/`) are tracked.
```bash
git status
```

### Commit Changes
Use clean, descriptive commit messages outlining what was changed and why:
```bash
git add .
git commit -m "feat(mcp): implement new API endpoint and update rules"
```

---

## 4. Push and Create Pull Request
Once committed, push your changes to the remote repository and create a Pull Request to merge `dev` into `master`.

### Push Changes
```bash
git push origin dev
```

### Create Pull Request
Use the `gh` CLI (`gh pr create`) or the `github-mcp-server` tool `create_pull_request` to create a Pull Request.

**PR Parameters:**
- **Repository**: `likr/canvas-lms-agent`
- **Base**: `master` (protected branch)
- **Head**: `dev`
- **Title**: Describe the feature or fix (e.g., `Merge dev into master: Implement task completion workflow`)
- **Body**: Summarize:
  1. Key changes made
  2. Verification status (unit test results from `npm --prefix canvas-lms-mcp test`)
  3. Any manual verification performed

After creating the PR, do not attempt to merge it directly. Report the PR link to the user and conclude your task.
