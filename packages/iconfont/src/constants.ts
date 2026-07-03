export const ICONFONT_VERSION = "0.1.0";

export const ICON_SEARCH_ENDPOINT =
  "https://www.iconfont.cn/api/icon/search.json";

export const ILLUSTRATION_SEARCH_ENDPOINT =
  "https://www.iconfont.cn/api/illustration/search.json";

export const ICONFONT_USER_AGENT = `mcp-iconfont/${ICONFONT_VERSION}`;

export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const CACHE_MAX_ENTRIES = 100;

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 60;
export const MIN_PAGE_SIZE = 1;

export const STYLE_FILTERS = [
  "line",
  "fill",
  "flat",
  "hand",
  "simple",
  "complex",
] as const;

export type StyleFilter = (typeof STYLE_FILTERS)[number];

export const SORT_TYPES = ["updated_at", "popular"] as const;
export type SortType = (typeof SORT_TYPES)[number];