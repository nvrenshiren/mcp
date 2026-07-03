# @dawipong/mcp-iconfont

## 0.2.0

### Minor Changes

- 15e9e43: 新增 `@dawipong/mcp-iconfont` 包 —— MCP server 接入 iconfont.cn 公开搜索 API,不需登录、不需 key,提供 `search_icons` (icon / illustration) + `get_illustration_svg` 两个工具。

  - `/api/icon/search.json` 搜索图标,响应里 `show_svg` 直接含完整 SVG 源码
  - `/api/illustration/search.json` 搜索插画,`illustration` 类型 SVG 在 `origin_file` URL 里(`illustration_3d` 类型没有 SVG,只有 3D 源)
  - 24h 内存 LRU 缓存(尊重 iconfont 服务端),cache key 排除 `t=` 时间戳避免假 miss
  - 风格过滤(line / fill / flat / hand / simple / complex)+ 颜色过滤(fills)+ 排序(updated_at / popular)全暴露为工具参数
  - 完整 README 中英双语文档,接入 6 个主流 AI 工具(Claude Desktop / Cursor / Claude Code / Windsurf / OpenCode / Codex CLI)的配置示例
