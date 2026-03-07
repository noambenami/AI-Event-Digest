import { createTool } from "@mastra/core/tools";
import { z } from "zod";

export const webSearchTool = createTool({
  id: "web-search",
  description:
    "Searches the web for information using multiple sources. Use this to find upcoming AI events, meetups, and conferences in San Francisco.",

  inputSchema: z.object({
    query: z.string().describe("The search query to look up"),
  }),

  outputSchema: z.object({
    results: z.array(
      z.object({
        title: z.string(),
        url: z.string(),
        snippet: z.string(),
      })
    ),
    query: z.string(),
  }),

  execute: async ({ query }, context) => {
    const logger = context?.mastra?.getLogger();
    logger?.info("🔎 [webSearchTool] Searching web for:", { query });

    try {
      const results = await searchWithDDG(query, logger);

      logger?.info("✅ [webSearchTool] Search complete", {
        query,
        resultsFound: results.length,
      });

      return { results, query };
    } catch (err) {
      logger?.error("❌ [webSearchTool] Search failed", {
        query,
        error: err instanceof Error ? err.message : String(err),
      });
      throw err;
    }
  },
});

async function searchWithDDG(
  query: string,
  logger?: any
): Promise<{ title: string; url: string; snippet: string }[]> {
  const encodedQuery = encodeURIComponent(query);
  const url = `https://html.duckduckgo.com/html/?q=${encodedQuery}`;

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "text/html",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });

  if (!response.ok) {
    throw new Error(`Search failed with HTTP ${response.status}`);
  }

  const html = await response.text();
  logger?.info("📦 [webSearchTool] HTML received, length:", {
    length: html.length,
  });

  const results: { title: string; url: string; snippet: string }[] = [];

  const resultPattern =
    /<a[^>]*class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
  const snippetPattern =
    /<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;

  const titleMatches = [...html.matchAll(resultPattern)];
  const snippetMatches = [...html.matchAll(snippetPattern)];

  for (let i = 0; i < Math.min(titleMatches.length, 10); i++) {
    const rawUrl = titleMatches[i][1];
    const rawTitle = titleMatches[i][2];
    const rawSnippet = snippetMatches[i]?.[1] ?? "";

    const decodedUrl = decodeURIComponent(
      rawUrl.replace(/\/\/duckduckgo\.com\/l\/\?uddg=/, "")
    );
    const cleanTitle = rawTitle
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .trim();
    const cleanSnippet = rawSnippet
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .trim();

    if (cleanTitle && decodedUrl && decodedUrl.startsWith("http")) {
      results.push({
        title: cleanTitle,
        url: decodedUrl,
        snippet: cleanSnippet,
      });
    }
  }

  if (results.length === 0) {
    const altResultPattern =
      /<h2[^>]*class="result__title"[^>]*>[\s\S]*?<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
    const altMatches = [...html.matchAll(altResultPattern)];
    for (const match of altMatches.slice(0, 10)) {
      const rawUrl = match[1];
      const rawTitle = match[2];
      const cleanTitle = rawTitle.replace(/<[^>]+>/g, "").trim();
      const cleanUrl = rawUrl.startsWith("//duckduckgo")
        ? decodeURIComponent(rawUrl.split("uddg=")[1] ?? rawUrl)
        : rawUrl;
      if (cleanTitle && cleanUrl) {
        results.push({ title: cleanTitle, url: cleanUrl, snippet: "" });
      }
    }
  }

  return results;
}
