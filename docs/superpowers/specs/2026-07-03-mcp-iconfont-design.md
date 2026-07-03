# `@dawipong/mcp-iconfont` 设计文档

> 本仓库第二个 MCP 服务。包 iconfont.cn 的公开搜索 API,让 AI 直接搜免费的图标和插画。

## 1. 概述

### 1.1 目标

新增一个 MCP server `@dawipong/mcp-iconfont`,暴露 iconfont.cn(阿里巴巴矢量图标库)的公开搜索能力:

- 用户(经 AI 助手)按关键词搜索图标或插画
- 拿到 SVG 源码(直接可用、不需登录)

### 1.2 非目标

- **不**管理用户帐号下的项目(iconfont.cn 的"我的项目"需要登录)
- **不**提供 iconfont 之外的图标服务(Font Awesome / Material Icons 等由其他 MCP 覆盖)
- **不**支持上传 / 编辑图标
- **不**做 SVG 编辑(只读 + 简单颜色替换)

### 1.3 与现有包的关系

| 包 | 形态 |
|----|------|
| `@dawipong/mcp-pixabay` | 调 Pixabay REST API,带 key,搜图片/视频 |
| `@dawipong/mcp-undraw` | unDraw CDN 公开 SVG,无 key,搜插画 |
| `@dawipong/mcp-github` | 调 `gh` CLI,只读仓库元数据 |
| **`@dawipong/mcp-iconfont`** | iconfont.cn 公开 POST API,**无 key 无登录**,搜图标 + 插画 |

跟 unDraw 最像,但走 HTTP API 而非 CDN 文件;跟 pixabay 模板同款(SDK + zod + ESM + strict TS)。

## 2. 架构

```
packages/iconfont/
├── src/
│   ├── index.ts        # MCP server 入口 + 工具注册 + main()
│   ├── iconfont.ts     # API client:两个 POST 搜索 + 一次 GET illustration SVG
│   ├── svg.ts          # 通用:URL 转换、UTF-8 解、缓存包装
│   ├── types.ts        # Icon / Illustration 接口 + 输入 schema
│   └── constants.ts    # UA、TTL、容量、默认 pageSize、端点 URL
├── test/
│   └── server.test.ts  # node:test + 内置 assert
├── package.json        # @dawipong/mcp-iconfont
├── README.md           # 中文
├── README.en.md        # 英文
├── tsconfig.json       # 继承 tsconfig.base.json
└── CHANGELOG.md        # changesets 自动生成
```

依赖:`@modelcontextprotocol/sdk` ^1.29.0,`zod` ^3.24.1,`tsx` ^4.19.2,`rimraf` ^6.0.1(全部跟 pixabay 一致)。

## 3. API 端点

iconfont.cn 公开两个搜索 POST(都返回 JSON,都不需鉴权):

| 端点 | 内容 |
|------|------|
| `https://www.iconfont.cn/api/icon/search.json` | 图标;响应里 `show_svg` 直接含 SVG 源码 |
| `https://www.iconfont.cn/api/illustration/search.json` | 插画;SVG 在 `origin_file` URL 里,需再 GET 一次 |

### 3.1 Icon search body (form-urlencoded)

```
q=房子                                    (必填)
sortType=updated_at|popular                (默认 updated_at)
page=1
pageSize=20                               (1-60)
sType=                                    (固定空串)
fromCollection=1
fills=                                    (空串=全部;1=单填色;0=线框等 — 真实语义以服务端为准)
t=<毫秒时间戳>                             (Date.now())
ctoken=null
line=                                     (1=线型)
fill=                                     (1=填色)
flat=                                     (1=扁平)
hand=                                     (1=手绘)
simple=                                   (1=简洁)
complex=                                  (1=复杂)
```

### 3.2 Illustration search body (form-urlencoded)

```
q=房子
sortType=updated_at|popular
page=1
pageSize=20
sType=
fromCollection=1
t=<ms>
ctoken=null
```

### 3.3 Illustration 单条字段

```ts
interface Illustration {
  id: number;
  name: string;
  type: "illustration" | "illustration_3d";
  ext: ".svg" | ".png" | string;
  preview_image: string;          // PNG 预览
  preview_url: string | null;     // 可能为 null
  origin_file: string | null;     // .svg 真源 (illustration_2d 才有)
  source_file: string | null;     // .blend/.c4d 等 3D 源 (illustration_3d 才有)
  width: number | null;
  height: number | null;
}
```

## 4. MCP 工具

### 4.1 `search_icons`

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `q` | string | 是 | 搜索关键词(支持中文) |
| `type` | `"icon"` \| `"illustration"` | **是** | 内容类型 |
| `limit` | number | 否,默认 20,范围 1-60 | 返回条数上限 |
| `sortType` | `"updated_at"` \| `"popular"` | 否,默认 `"updated_at"` | 排序 |
| `fills` | `"0"` \| `"1"` \| `""` | 否,默认 `""` | 颜色过滤(空串=全部) |
| `line` \| `fill` \| `flat` \| `hand` \| `simple` \| `complex` | `"1"` \| `""` | 否 | 风格过滤(空串=全部,`"1"`=启用) |

返回:紧凑 JSON 数组,每条 schema 见下表:

| 字段 | icon | illustration_2d | illustration_3d |
|------|------|-----------------|-----------------|
| `type` | `"icon"` | `"illustration"` | `"illustration_3d"` |
| `id` | ✓ | ✓ | ✓ |
| `name` | ✓ | ✓ | ✓ |
| `font_class` | ✓(`"fangzi"`) | — | — |
| `unicode` | ✓(`"59647"`) | — | — |
| `fills` | ✓(色数) | — | — |
| `width`, `height` | ✓ | ✓(`null` 可能) | ✓ |
| `svg` | ✓(完整 `<svg>`) | — | — |
| `svg_url` | — | ✓(绝对 URL) | — |
| `preview_image` | ✓(PNG 预览) | ✓ | ✓ |

### 4.2 `get_illustration_svg`

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | number | 二选一 | 插画 ID(内部从 search 结果里查 `origin_file` URL) |
| `url` | string | 二选一 | 直接传 `svg_url`(跳过查表) |

返回:`<svg>...</svg>` 字符串(content-type:text)。

## 5. 数据流

### 5.1 `search_icons(q="房子", type="icon")`

```
AI → MCP SDK → server.registerTool.search_icons handler
  ↓
iconfont.searchIcons({ q, type:"icon", limit, sortType, fills, line, fill, ... })
  ↓
缓存层查:key = icon:q=房子&limit=20&sortType=updated_at&fills=...
  ↓
miss → 构造 URLSearchParams:
  q = encodeURIComponent("房子")
  sortType = "updated_at"
  pageSize = 20 (clamped)
  page = 1
  sType = ""  (固定空串,所有 filter 同款)
  fromCollection = "1"
  t = String(Date.now())
  ctoken = "null"
  fills/line/fill/... = 用户传或 "" (空)
  ↓
fetch POST https://www.iconfont.cn/api/icon/search.json
  Content-Type: application/x-www-form-urlencoded; charset=UTF-8
  User-Agent: mcp-iconfont/<version>
  ↓
response.json() → { code, data: { icons, count } }
  ↓
非 200 / code != 200 → throw
  ↓
compact: 每条 icons[] 拆出 id/name/font_class/unicode/fills/svg(=show_svg)
         丢 user_id / repositorie_id / created_at 等冗余
  ↓
入缓存 → JSON 返回
```

### 5.2 `get_illustration_svg(id)`

```
AI → handler
  ↓
若传 url:直接用
若传 id:  缓存查 id → url (来自最近 search 的结果)
        miss → searchIllustrations({...最近一次查询...}) 不行,因为 id 单查不到
              → **要求传 url**,或者先 search 拿到 id 对应的 svg_url 再调
  ↓
GET svg_url (iconfont.alicdn.com 上的 .svg)
  ↓
response.text() → 入缓存 → 返回
```

> 简化决策:`get_illustration_svg` **必须**传 `url`(或 `id` 来自最近的 search 结果缓存)。不主动再做一次 search 找 id。

## 6. 缓存

- **位置**:内存(`Map`)
- **key**:`icon:<完整 urlencoded params>` / `illustration:<完整 urlencoded params>` / `illustration-svg:<完整 url>`
- **TTL**:24 小时(尊重服务端,跟 pixabay 同款)
- **容量**:100 条,超出 LRU 淘汰(用插入顺序,删最旧的)
- **不写磁盘**:API 响应 < 50KB,不需要
- **不共享**:每个进程实例独立(纯内存)

## 7. 错误处理

| 场景 | 行为 |
|------|------|
| `fetch` 抛错(ECONNREFUSED、DNS) | `errorResult(err)` → `isError:true`,text 含原 error.message |
| 4xx / 5xx HTTP | `throw new Error(\`iconfont HTTP <status> ${statusText}\`)` → `errorResult` |
| `code != 200`(业务错) | `throw new Error(\`iconfont API error: <message>\`)` |
| `data.icons` 空数组 | 正常返回 `[]` |
| `limit > 60` | clamp 到 60 |
| `limit < 1` | clamp 到 1 |
| `page < 1` | clamp 到 1 |
| 风格 filter 值非 `"1"` 非 `""` | 静默忽略,按 `""` 处理 |
| `sortType` 无效 | 默认 `updated_at` |

## 8. 测试

`test/server.test.ts`,沿用 pixabay 的 `node:test` + 内置 `assert` + fake fetch 套路:

1. `createServer()` 不抛错
2. `search_icons` URL/body 拼装 — 验证 Content-Type 是 form-urlencoded,body 含 `q=...&sortType=updated_at&pageSize=...&sType=&t=<ms>&ctoken=null`,**风格过滤**字段也按空串发出
3. `search_icons` 返回 compact 字段 — 喂 mock JSON,验证只返回 type/id/name/font_class/unicode/fills/svg/svg_url/preview_image,不含 user_id 等冗余
4. `search_icons type=icon` 只调 `/api/icon/search.json`
5. `search_icons type=illustration` 只调 `/api/illustration/search.json`
6. `limit>60` clamp 到 60
7. `fills=1` 等风格过滤值原样传递
8. 4xx 抛带状态码的 Error
9. illustration `origin_file` 相对路径转绝对 URL
10. illustration `_3d` 类型没有 `svg_url` 字段
11. `get_illustration_svg(url)` GET 该 URL 拿 SVG 字符串
12. 同一查询第二次走缓存(fake fetch 调用计数为 1)

## 9. README

跟 pixabay 同款结构:

- 顶部 npm badge + 中英切换链接
- 工具表
- 快速开始(无 key,直接装)
- 接入 6 个主流 AI 工具配置:Claude Desktop / Cursor / Claude Code CLI / Windsurf / OpenCode / Codex CLI
- 参数参考表
- iconfont 服务条款要点:不需登录、请求加 UA、API 偶发 500 时重试
- 开发 & 调试

## 10. 发布

- 第一次发布 minor:`0.1.0`
- changeset:`feat(iconfont): add @dawipong/mcp-iconfont package`
- 走已有 release pipeline,master 合入后 changesets action 自动开 Version Packages PR → auto-merge → npm publish

## 11. 待确认(已确认的删掉)

- ~~要不要内嵌 collection ID 列表?~~  不要,直接走公开搜索 API
- ~~要不要 disk cache?~~  不要,内存 LRU 够用
- ~~要不要鉴权?~~  不要,公开 API 无 key
- ~~`sType` 发还是不发?~~  发空串(`sType=`),跟其它风格 filter 一致

## 12. 已知风险

1. **API 稳定性**:iconfont 是阿里非官方公开接口,可能改 schema 或下线。监控:`code != 200` 频率。**应对**:catch 后给 AI 友好错误消息,让其稍后重试或换源。
2. **ToS**:iconfont.cn 服务条款对自动化抓取没明确表态,但搜索 + 单图 GET 应该算合理使用。**应对**:UA 标识 `mcp-iconfont/<version>`,不并发爆破,24h 缓存减少请求量。
3. **3D illustrations 不可用**:返回结果里 `illustration_3d` 类型没有 SVG,只有 PNG 预览和 3D 源文件(`.blend`/`.c4d`)。AI 用不到,只能作"找到有这个图"的提示。
4. **英文查询结果少**:iconfont 图标名主要是中文,英文关键词匹配差(如搜 "house" 几乎无结果)。**应对**:工具 description 里提示 AI 优先用中文搜。