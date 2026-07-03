---
"@dawipong/mcp-iconfont": minor
---

**Breaking:** 移除 `get_illustration_svg` 工具,并让 `search_icons` 的插画结果直接内联 SVG。

- 插画结果字段 `svg_url` 改为 `svg`:工具在服务端带 `Referer: https://www.iconfont.cn/` 抓取 `origin_file`(iconfont CDN 有防盗链,裸链 403),把 SVG 源码内联,格式与图标的 `svg` 一致,拿到即用。
- `illustration_3d` 及抓取失败的条目 `svg` 为 `null`。
- 代价:插画搜索会为每条结果多发一次下载,更慢、返回更大,建议插画用较小 `limit`。
