# @dawipong/mcp-github

## 0.2.2

### Patch Changes

- 985684a: 升级 `zod` 到 `^4.0.0`,`@modelcontextprotocol/sdk` 的 peer 范围(`^3.25 || ^4.0`)天然满足。

  修复 `@modelcontextprotocol/sdk@^1.29.0` 启动即抛 `ERR_PACKAGE_PATH_NOT_EXPORTED` 的问题:其 `dist/esm/server/zod-compat.js` 顶层静态 `import 'zod/v3'` 与 `import 'zod/v4-mini'`,而这两个 subpath 仅在 zod v4 的 `exports` 中定义 —— 本仓库历史写的是 `zod@^3.24.1`,与 sdk 的 zod subpath 需求不兼容。

  零源码改动,仅 `dependencies` 范围调整。

## 0.2.1

### Patch Changes

- b7931b5: Trim README of internals-focused sections so the published npm pages stay focused on user-facing setup and usage:

  - `@dawipong/mcp-undraw`: drop "工作原理" and "智能 catalog 同步策略" sections from the Chinese README.
  - `@dawipong/mcp-github`: drop "Why this exists" / "为什么写它" from both Chinese and English READMEs.

## 0.2.0

### Minor Changes

- 0bbeea7: Initial release of `@dawipong/mcp-github` — MCP server wrapping the `gh` CLI. Read-only tools: `gh_pr_view`, `gh_pr_list`, `gh_run_list`, `gh_run_view`, `gh_run_log` (with job/step/grep/head/tail/failed_only filters), `gh_issue_view`, `gh_issue_list`, and `gh_api` (GET/HEAD escape hatch). Uses `execFile` (no shell) for safety. Auth handled entirely by local `gh` keyring — no env vars needed.
