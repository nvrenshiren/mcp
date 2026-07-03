import { URLSearchParams } from "node:url";
import {
  CACHE_MAX_ENTRIES,
  CACHE_TTL_MS,
  DEFAULT_PAGE_SIZE,
  ICONFONT_REFERER,
  ICONFONT_USER_AGENT,
  ILLUSTRATION_SEARCH_ENDPOINT,
  ICON_SEARCH_ENDPOINT,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  SORT_TYPES,
  STYLE_FILTERS,
  SVG_FETCH_CONCURRENCY,
  type StyleFilter,
  type SortType,
} from "./constants.js";
import { toAbsoluteUrl } from "./svg.js";
import type {
  CompactIcon,
  CompactIllustration,
  IconRaw,
  IconSearchResponse,
  IllustrationRaw,
  IllustrationSearchResponse,
  SearchInput,
} from "./types.js";

export type SearchResult =
  | { type: "icon"; total: number; hits: CompactIcon[] }
  | { type: "illustration"; total: number; hits: CompactIllustration[] };

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class IconfontError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IconfontError";
  }
}

export class IconfontClient {
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly svgCache = new Map<string, CacheEntry<string>>();
  private readonly fetchImpl: typeof fetch;

  constructor(fetchImpl: typeof fetch = fetch) {
    this.fetchImpl = fetchImpl;
  }

  async searchIcons(
    input: SearchInput
  ): Promise<{ total: number; hits: CompactIcon[] }> {
    const { cacheKey, body } = this.buildRequest(input, {
      includeStyleFilters: true,
    });
    const cached = this.cacheGet<IconSearchResponse>(`icon:${cacheKey}`);
    if (cached) return compactIcon(cached);

    const res = await this.fetchImpl(ICON_SEARCH_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "User-Agent": ICONFONT_USER_AGENT,
        Accept: "application/json",
      },
      body,
    });
    const json = await this.handleResponse<IconSearchResponse>(res, "icon");
    this.cacheSet(`icon:${cacheKey}`, json);
    return compactIcon(json);
  }

  async searchIllustrations(
    input: SearchInput
  ): Promise<{ total: number; hits: CompactIllustration[] }> {
    const { cacheKey, body } = this.buildRequest(input, {
      includeStyleFilters: false,
    });
    const cached = this.cacheGet<IllustrationSearchResponse>(
      `illustration:${cacheKey}`
    );
    if (cached) return this.compactIllustration(cached);

    const res = await this.fetchImpl(ILLUSTRATION_SEARCH_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "User-Agent": ICONFONT_USER_AGENT,
        Accept: "application/json",
      },
      body,
    });
    const json = await this.handleResponse<IllustrationSearchResponse>(
      res,
      "illustration"
    );
    this.cacheSet(`illustration:${cacheKey}`, json);
    return this.compactIllustration(json);
  }

  /**
   * Download the raw SVG markup for an illustration file. iconfont's CDN
   * hotlink-protects these URLs (a bare GET returns 403), so we must send a
   * Referer header. Results are cached for CACHE_TTL_MS.
   */
  private async fetchSvg(url: string): Promise<string> {
    const cached = this.svgCache.get(url);
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    const res = await this.fetchImpl(url, {
      headers: {
        "User-Agent": ICONFONT_USER_AGENT,
        Referer: ICONFONT_REFERER,
        Accept: "image/svg+xml,*/*",
      },
    });
    if (!res.ok) {
      throw new IconfontError(
        `iconfont HTTP ${res.status} ${res.statusText} while fetching SVG`
      );
    }
    const svg = await res.text();
    this.svgCacheSet(url, svg);
    return svg;
  }

  private buildRequest(
    input: SearchInput,
    opts: { includeStyleFilters: boolean }
  ): { cacheKey: string; body: string } {
    const cacheParams = new URLSearchParams();
    cacheParams.set("q", input.q);
    cacheParams.set("sortType", this.normalizeSortType(input.sortType));
    cacheParams.set("page", "1");
    cacheParams.set("pageSize", String(this.normalizeLimit(input.limit)));
    cacheParams.set("sType", "");
    cacheParams.set("fromCollection", "1");
    cacheParams.set("fills", input.fills ?? "");
    cacheParams.set("ctoken", "null");

    if (opts.includeStyleFilters) {
      for (const f of STYLE_FILTERS) {
        cacheParams.set(f, this.normalizeStyleFilter(input[f as StyleFilter]));
      }
    }

    const bodyParams = new URLSearchParams(cacheParams);
    bodyParams.set("t", String(Date.now()));

    return { cacheKey: cacheParams.toString(), body: bodyParams.toString() };
  }

  private normalizeLimit(limit?: number): number {
    if (typeof limit !== "number" || Number.isNaN(limit))
      return DEFAULT_PAGE_SIZE;
    return Math.max(MIN_PAGE_SIZE, Math.min(MAX_PAGE_SIZE, Math.floor(limit)));
  }

  private normalizeSortType(s?: SortType): string {
    return s && (SORT_TYPES as readonly string[]).includes(s)
      ? s
      : "updated_at";
  }

  private normalizeStyleFilter(v: "" | "1" | undefined): "" | "1" {
    return v === "1" ? "1" : "";
  }

  private async handleResponse<T>(
    res: Response,
    kind: "icon" | "illustration"
  ): Promise<T> {
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new IconfontError(
        `iconfont HTTP ${res.status} ${res.statusText}${
          body ? `: ${body.slice(0, 200)}` : ""
        }`
      );
    }
    const json = (await res.json()) as {
      code: number;
      message?: string;
      data?: unknown;
    };
    if (json.code !== 200) {
      throw new IconfontError(
        `iconfont ${kind} API error: ${json.message ?? "unknown"} (code ${
          json.code
        })`
      );
    }
    return json as T;
  }

  private async compactIllustration(
    res: IllustrationSearchResponse
  ): Promise<{ total: number; hits: CompactIllustration[] }> {
    const hits = await mapWithConcurrency(
      res.data.icons.filter((n) => n.origin_file?.includes("svg")),
      SVG_FETCH_CONCURRENCY,
      (raw) => this.compactIllustrationItem(raw)
    );
    return { total: res.data.count, hits };
  }

  /**
   * Illustrations carry their SVG as a URL (origin_file), not inline. We fetch
   * it here so the returned `svg` field is a ready-to-use SVG string, matching
   * the icon shape. illustration_3d has no SVG; a failed fetch yields null.
   */
  private async compactIllustrationItem(
    raw: IllustrationRaw
  ): Promise<CompactIllustration> {
    const svgUrl =
      raw.type === "illustration" && raw.origin_file
        ? toAbsoluteUrl(raw.origin_file)
        : null;
    let svg: string | null = null;
    if (svgUrl) {
      try {
        svg = await this.fetchSvg(svgUrl);
      } catch {
        svg = null;
      }
    }
    return {
      type: raw.type,
      id: raw.id,
      name: raw.name,
      width: raw.width,
      height: raw.height,
      svg,
      preview_image: raw.preview_image,
    };
  }

  private cacheGet<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.cache.delete(key);
      return null;
    }
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry.value as T;
  }

  private cacheSet<T>(key: string, value: T): void {
    this.cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    while (this.cache.size > CACHE_MAX_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (!oldest) break;
      this.cache.delete(oldest);
    }
  }

  private svgCacheSet(key: string, value: string): void {
    this.svgCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    while (this.svgCache.size > CACHE_MAX_ENTRIES) {
      const oldest = this.svgCache.keys().next().value;
      if (!oldest) break;
      this.svgCache.delete(oldest);
    }
  }
}

function compactIcon(res: IconSearchResponse): {
  total: number;
  hits: CompactIcon[];
} {
  return {
    total: res.data.count,
    hits: res.data.icons.map(compactIconItem),
  };
}

function compactIconItem(raw: IconRaw): CompactIcon {
  return {
    type: "icon",
    id: raw.id,
    name: raw.name,
    font_class: raw.font_class,
    unicode: raw.unicode,
    fills: raw.fills,
    width: raw.width,
    height: raw.height,
    svg: raw.show_svg,
    preview_image: raw.preview_image,
  };
}

/** Run `fn` over `items` with at most `limit` in flight, preserving order. */
async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workerCount = Math.max(1, Math.min(limit, items.length));
  const workers = Array.from({ length: workerCount }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]!);
    }
  });
  await Promise.all(workers);
  return results;
}
