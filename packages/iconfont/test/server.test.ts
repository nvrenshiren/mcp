import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/index.js";
import { IconfontClient, IconfontError } from "../src/iconfont.js";

function makeIconResponse(overrides: Record<string, unknown> = {}) {
  return {
    code: 200,
    data: {
      count: 1,
      icons: [
        {
          id: 4055804,
          name: "房子",
          status: 1,
          is_private: 0,
          category_id: "1",
          slug: "房子",
          unicode: "59647",
          width: 1024,
          height: 1024,
          defs: null,
          path_attributes: 'fill="#3D3D3D"',
          fills: 1,
          font_class: "fangzi",
          user_id: 236930,
          repositorie_id: 42405,
          created_at: "2018-03-12T03:41:24.000Z",
          updated_at: "2022-11-30T14:38:27.000Z",
          preview_image: "t/x.png",
          show_svg: '<svg viewBox="0 0 1024 1024"><path d="M0 0"/></svg>',
          svg_hash: "abc",
          svg_fill_hash: "def",
          fork_from: null,
          deleted_at: null,
          ...overrides,
        },
      ],
    },
  };
}

function makeIllustrationResponse(overrides: Record<string, unknown> = {}) {
  return {
    code: 200,
    data: {
      count: 1,
      icons: [
        {
          id: 168615,
          target_id: null,
          name: "房子",
          description: null,
          type: "illustration",
          svg: null,
          png_file: null,
          source_file: null,
          source_file_name: null,
          source_file_type: null,
          source_file_size: null,
          ext: ".svg",
          width: 500,
          height: 500,
          status: 1,
          user_id: 12194985,
          created_at: "2023-11-20T05:53:38.000Z",
          updated_at: "2023-11-20T10:22:41.000Z",
          deleted_at: null,
          file: "//iconfont.alicdn.com/t/x.png",
          preview_url: "//iconfont.alicdn.com/t/x.png",
          origin_file: "//iconfont.alicdn.com/p/illus/file/x.svg",
          preview_image: "//iconfont.alicdn.com/p/illus/preview_image/x.png",
          preview_video: null,
          meta: {},
          ...overrides,
        },
      ],
    },
  };
}

describe("@dawipong/mcp-iconfont", () => {
  it("createServer returns an MCP server instance", () => {
    const fakeFetch = async () => new Response("{}", { status: 200 });
    const server = createServer(new IconfontClient(fakeFetch as typeof fetch));
    assert.ok(server, "server should be defined");
  });

  it("searchIcons builds correct form-urlencoded body", async () => {
    let capturedUrl = "";
    let capturedBody = "";
    let capturedHeaders: Record<string, string> = {};
    const fakeFetch = async (url: string | URL | Request, init?: RequestInit) => {
      capturedUrl = typeof url === "string" ? url : url.toString();
      capturedBody = typeof init?.body === "string" ? init.body : "";
      capturedHeaders = Object.fromEntries(
        Object.entries(init?.headers ?? {}).map(([k, v]) => [k, String(v)]),
      );
      return new Response(JSON.stringify(makeIconResponse()), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };
    const client = new IconfontClient(fakeFetch as typeof fetch);
    await client.searchIcons({ q: "房子", limit: 5, fills: "1", line: "1" });

    assert.equal(capturedUrl, "https://www.iconfont.cn/api/icon/search.json");
    assert.equal(
      capturedHeaders["Content-Type"],
      "application/x-www-form-urlencoded; charset=UTF-8",
    );
    assert.match(capturedBody, /q=%E6%88%BF%E5%AD%90/);
    assert.match(capturedBody, /sortType=updated_at/);
    assert.match(capturedBody, /pageSize=5/);
    assert.match(capturedBody, /page=1/);
    assert.match(capturedBody, /sType=/);
    assert.match(capturedBody, /fromCollection=1/);
    assert.match(capturedBody, /fills=1/);
    assert.match(capturedBody, /line=1/);
    assert.match(capturedBody, /fill=/);
    assert.match(capturedBody, /flat=/);
    assert.match(capturedBody, /hand=/);
    assert.match(capturedBody, /simple=/);
    assert.match(capturedBody, /complex=/);
    assert.match(capturedBody, /ctoken=null/);
    assert.match(capturedBody, /t=\d+/);
  });

  it("searchIcons compact result drops server-only fields", async () => {
    const fakeFetch = async () =>
      new Response(JSON.stringify(makeIconResponse()), { status: 200 });
    const client = new IconfontClient(fakeFetch as typeof fetch);
    const res = await client.searchIcons({ q: "房子" });

    assert.equal(res.total, 1);
    assert.equal(res.hits.length, 1);
    const hit = res.hits[0]!;
    assert.equal(hit.type, "icon");
    assert.equal(hit.id, 4055804);
    assert.equal(hit.name, "房子");
    assert.equal(hit.font_class, "fangzi");
    assert.equal(hit.unicode, "59647");
    assert.equal(hit.fills, 1);
    assert.match(hit.svg, /^<svg/);
    assert.ok(!("user_id" in hit));
    assert.ok(!("repositorie_id" in hit));
    assert.ok(!("created_at" in hit));
    assert.ok(!("path_attributes" in hit));
  });

  it("searchIcons clamps limit > 60 to 60", async () => {
    let capturedBody = "";
    const fakeFetch = async (_url: string | URL | Request, init?: RequestInit) => {
      capturedBody = typeof init?.body === "string" ? init.body : "";
      return new Response(JSON.stringify(makeIconResponse()), { status: 200 });
    };
    const client = new IconfontClient(fakeFetch as typeof fetch);
    await client.searchIcons({ q: "x", limit: 999 });
    assert.match(capturedBody, /pageSize=60/);
  });

  it("searchIcons routes type=icon to icon endpoint only", async () => {
    const calls: string[] = [];
    const fakeFetch = async (url: string | URL | Request) => {
      calls.push(typeof url === "string" ? url : url.toString());
      return new Response(JSON.stringify(makeIconResponse()), { status: 200 });
    };
    const client = new IconfontClient(fakeFetch as typeof fetch);
    await client.searchIcons({ q: "房子" });
    assert.equal(calls.length, 1);
    assert.match(calls[0]!, /\/api\/icon\/search\.json/);
  });

  it("searchIllustrations inlines the SVG, fetched with a Referer header", async () => {
    const svgBody = '<svg viewBox="0 0 10 10"><rect width="10" height="10" /></svg>';
    let searchUrl = "";
    let svgUrl = "";
    let svgReferer = "";
    const fakeFetch = async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === "string" ? url : url.toString();
      if (u.includes("/api/illustration/search.json")) {
        searchUrl = u;
        return new Response(JSON.stringify(makeIllustrationResponse()), { status: 200 });
      }
      svgUrl = u;
      svgReferer = String((init?.headers as Record<string, string> | undefined)?.Referer ?? "");
      return new Response(svgBody, {
        status: 200,
        headers: { "Content-Type": "image/svg+xml" },
      });
    };
    const client = new IconfontClient(fakeFetch as typeof fetch);
    const res = await client.searchIllustrations({ q: "房子" });

    assert.match(searchUrl, /\/api\/illustration\/search\.json/);
    assert.equal(svgUrl, "https://iconfont.alicdn.com/p/illus/file/x.svg");
    assert.equal(svgReferer, "https://www.iconfont.cn/");
    const hit = res.hits[0]!;
    assert.equal(hit.type, "illustration");
    assert.equal(hit.svg, svgBody);
    assert.ok(!("svg_url" in hit));
  });

  it("illustration_3d (no origin_file) is filtered out and triggers no SVG fetch", async () => {
    let svgFetches = 0;
    const fakeFetch = async (url: string | URL | Request) => {
      const u = typeof url === "string" ? url : url.toString();
      if (u.includes("/api/illustration/search.json")) {
        return new Response(
          JSON.stringify(
            makeIllustrationResponse({
              type: "illustration_3d",
              origin_file: null,
              source_file: "//iconfont.alicdn.com/auth/x.blend",
              ext: ".png",
            }),
          ),
          { status: 200 },
        );
      }
      svgFetches++;
      return new Response("<svg/>", { status: 200 });
    };
    const client = new IconfontClient(fakeFetch as typeof fetch);
    const res = await client.searchIllustrations({ q: "房子" });
    // Only items with an SVG origin_file survive the filter; the 3d item is dropped.
    assert.equal(res.hits.length, 0);
    assert.equal(svgFetches, 0);
    // total still reflects the raw API count, not the filtered hit count.
    assert.equal(res.total, 1);
  });

  it("a failing SVG fetch yields svg=null but the search still succeeds", async () => {
    const fakeFetch = async (url: string | URL | Request) => {
      const u = typeof url === "string" ? url : url.toString();
      if (u.includes("/api/illustration/search.json")) {
        return new Response(JSON.stringify(makeIllustrationResponse()), { status: 200 });
      }
      return new Response("forbidden", { status: 403, statusText: "Forbidden" });
    };
    const client = new IconfontClient(fakeFetch as typeof fetch);
    const res = await client.searchIllustrations({ q: "房子" });
    assert.equal(res.hits.length, 1);
    assert.equal(res.hits[0]!.svg, null);
  });

  it("non-2xx HTTP surfaces an error with status code", async () => {
    const fakeFetch = async () =>
      new Response("rate limited", { status: 500, statusText: "Server Error" });
    const client = new IconfontClient(fakeFetch as typeof fetch);
    await assert.rejects(() => client.searchIcons({ q: "x" }), /HTTP 500/);
  });

  it("business error code surfaces as IconfontError", async () => {
    const fakeFetch = async () =>
      new Response(JSON.stringify({ code: 500, message: "have_no_query" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    const client = new IconfontClient(fakeFetch as typeof fetch);
    await assert.rejects(
      () => client.searchIcons({ q: "" }),
      (err: unknown) => err instanceof IconfontError && /have_no_query/.test((err as Error).message),
    );
  });

  it("caches identical icon searches (fetch called once)", async () => {
    let calls = 0;
    const fakeFetch = async () => {
      calls++;
      return new Response(JSON.stringify(makeIconResponse()), { status: 200 });
    };
    const client = new IconfontClient(fakeFetch as typeof fetch);
    await client.searchIcons({ q: "房子" });
    await client.searchIcons({ q: "房子" });
    assert.equal(calls, 1);

    await client.searchIcons({ q: "别的" });
    assert.equal(calls, 2);
  });
});