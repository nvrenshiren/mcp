#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { IconfontClient, IconfontError } from "./iconfont.js";
import type { SearchInput } from "./types.js";

const pkg = JSON.parse(
  readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"),
) as { name: string; version: string };

function jsonResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return {
    content: [{ type: "text" as const, text: `Error: ${message}` }],
    isError: true,
  };
}

export function createServer(client: IconfontClient = new IconfontClient()): McpServer {
  const server = new McpServer({
    name: pkg.name,
    version: pkg.version,
  });

  server.registerTool(
    "search_icons",
    {
      title: "Search icons or illustrations on iconfont.cn",
      description:
        "Search the public iconfont.cn library by keyword. Supports both icons (single-color vector glyphs, used in UI) and illustrations (larger scenes / empty states). Chinese queries work best — iconfont tags are predominantly Chinese. Returns compact results: id, name, font_class (for icons), unicode (for icons), fills count, width/height, and either inline SVG (icons) or an svg_url to fetch via get_illustration_svg (illustrations). No login or API key required. The iconfont API occasionally returns 5xx — if that happens, retry after a few seconds.",
      inputSchema: {
        q: z.string().min(1).max(100).describe("Search keyword. Chinese recommended."),
        type: z.enum(["icon", "illustration"]).describe(
          "Result type: 'icon' for UI glyphs, 'illustration' for scene illustrations.",
        ),
        limit: z.number().int().min(1).max(60).optional().describe("Max items to return. 1-60, default 20."),
        sortType: z.enum(["updated_at", "popular"]).optional().describe("Default: updated_at."),
        fills: z.enum(["", "0", "1"]).optional().describe("Color filter: '' (all), '0' (line-style), '1' (filled)."),
        line: z.enum(["", "1"]).optional().describe("Style filter: '1' to require line style, '' for any."),
        fill: z.enum(["", "1"]).optional().describe("Style filter: '1' to require fill style, '' for any."),
        flat: z.enum(["", "1"]).optional().describe("Style filter: '1' to require flat style, '' for any."),
        hand: z.enum(["", "1"]).optional().describe("Style filter: '1' to require hand-drawn style, '' for any."),
        simple: z.enum(["", "1"]).optional().describe("Style filter: '1' to require simple style, '' for any."),
        complex: z.enum(["", "1"]).optional().describe("Style filter: '1' to require complex style, '' for any."),
      },
    },
    async (input) => {
      try {
        const { type, ...rest } = input;
        const params: SearchInput = {
          q: rest.q,
          limit: rest.limit,
          sortType: rest.sortType,
          fills: rest.fills ?? "",
          line: rest.line ?? "",
          fill: rest.fill ?? "",
          flat: rest.flat ?? "",
          hand: rest.hand ?? "",
          simple: rest.simple ?? "",
          complex: rest.complex ?? "",
        };
        if (type === "icon") {
          const res = await client.searchIcons(params);
          return jsonResult({ type: "icon", ...res });
        }
        const res = await client.searchIllustrations(params);
        return jsonResult({ type: "illustration", ...res });
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.registerTool(
    "get_illustration_svg",
    {
      title: "Fetch the SVG source for an illustration",
      description:
        "Download the raw SVG markup for an illustration by its iconfont URL (the svg_url field returned by search_icons). Illustrations carry their SVG only as a URL — this tool fetches it. Not needed for icons: search_icons already returns inline SVG for them.",
      inputSchema: {
        url: z.string().url().describe("The svg_url from a search_icons illustration result."),
      },
    },
    async ({ url }) => {
      try {
        const svg = await client.getIllustrationSvg(url);
        return { content: [{ type: "text" as const, text: svg }] };
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  return server;
}

async function main(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`${pkg.name} running on stdio`);
}

const isDirectRun = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
if (isDirectRun) {
  main().catch((err) => {
    console.error("Fatal:", err);
    process.exit(1);
  });
}