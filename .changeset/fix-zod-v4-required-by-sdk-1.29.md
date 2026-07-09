---
"@dawipong/mcp-pixabay": patch
"@dawipong/mcp-undraw": patch
"@dawipong/mcp-iconfont": patch
"@dawipong/mcp-github": patch
---

升级 `zod` 到 `^4.0.0`,`@modelcontextprotocol/sdk` 的 peer 范围(`^3.25 || ^4.0`)天然满足。

修复 `@modelcontextprotocol/sdk@^1.29.0` 启动即抛 `ERR_PACKAGE_PATH_NOT_EXPORTED` 的问题:其 `dist/esm/server/zod-compat.js` 顶层静态 `import 'zod/v3'` 与 `import 'zod/v4-mini'`,而这两个 subpath 仅在 zod v4 的 `exports` 中定义 —— 本仓库历史写的是 `zod@^3.24.1`,与 sdk 的 zod subpath 需求不兼容。

零源码改动,仅 `dependencies` 范围调整。
