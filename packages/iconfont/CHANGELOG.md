# @dawipong/mcp-iconfont

## 0.3.1

### Patch Changes

- 985684a: 升级 `zod` 到 `^4.0.0`,`@modelcontextprotocol/sdk` 的 peer 范围(`^3.25 || ^4.0`)天然满足。

  修复 `@modelcontextprotocol/sdk@^1.29.0` 启动即抛 `ERR_PACKAGE_PATH_NOT_EXPORTED` 的问题:其 `dist/esm/server/zod-compat.js` 顶层静态 `import 'zod/v3'` 与 `import 'zod/v4-mini'`,而这两个 subpath 仅在 zod v4 的 `exports` 中定义 —— 本仓库历史写的是 `zod@^3.24.1`,与 sdk 的 zod subpath 需求不兼容。

  零源码改动,仅 `dependencies` 范围调整。

## 0.3.0

### Minor Changes

- 3e836c7: **Breaking:** 移除 `get_illustration_svg` 工具,并让 `search_icons` 的插画结果直接内联 SVG。

  - 插画结果字段 `svg_url` 改为 `svg`:工具在服务端带 `Referer: https://www.iconfont.cn/` 抓取 `origin_file`(iconfont CDN 有防盗链,裸链 403),把 SVG 源码内联,格式与图标的 `svg` 一致,拿到即用。
  - `illustration_3d` 及抓取失败的条目 `svg` 为 `null`。
  - 代价:插画搜索会为每条结果多发一次下载,更慢、返回更大,建议插画用较小 `limit`。

## 0.2.0

### Minor Changes

- 15e9e43: 新增 `@dawipong/mcp-iconfont` 包 —— MCP server 接入 iconfont.cn 公开搜索 API,不需登录、不需 key,提供 `search_icons` (icon / illustration) + `get_illustration_svg` 两个工具。

  - `/api/icon/search.json` 搜索图标,响应里 `show_svg` 直接含完整 SVG 源码
  - `/api/illustration/search.json` 搜索插画,`illustration` 类型 SVG 在 `origin_file` URL 里(`illustration_3d` 类型没有 SVG,只有 3D 源)
  - 24h 内存 LRU 缓存(尊重 iconfont 服务端),cache key 排除 `t=` 时间戳避免假 miss
  - 风格过滤(line / fill / flat / hand / simple / complex)+ 颜色过滤(fills)+ 排序(updated_at / popular)全暴露为工具参数
  - 完整 README 中英双语文档,接入 6 个主流 AI 工具(Claude Desktop / Cursor / Claude Code / Windsurf / OpenCode / Codex CLI)的配置示例
