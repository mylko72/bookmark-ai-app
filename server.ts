import dotenv from "dotenv";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local", quiet: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const rawModel = process.env.GEMINI_MODEL;
const MODEL_NAME = !rawModel || rawModel.includes("2.5") || rawModel.includes("1.5") || rawModel.includes("1.0") ? DEFAULT_MODEL : rawModel;

interface PageMetadata {
  title?: string;
  description?: string;
  ogImage?: string;
  siteName?: string;
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} 타임아웃 (${ms}ms)`)),
      ms,
    );
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function isPrivateOrBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .trim();
}

function extractMetaTag(html: string, key: string): string | undefined {
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`,
      "i",
    ),
  ];
  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      return decodeHtmlEntities(match[1]);
    }
  }
  return undefined;
}

async function fetchPageMetadata(targetUrl: URL): Promise<PageMetadata> {
  if (isPrivateOrBlockedHost(targetUrl.hostname)) {
    return {};
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);

  try {
    const res = await fetch(targetUrl.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; BookmarkAI/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      return {};
    }
    const contentType = res.headers.get("content-type") || "";
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml")
    ) {
      return {};
    }

    const raw = await res.text();
    const head = raw.slice(0, 60000);
    const titleMatch = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const ogTitle = extractMetaTag(head, "og:title");
    const ogDesc = extractMetaTag(head, "og:description");
    const metaDesc = extractMetaTag(head, "description");
    const ogImageRaw =
      extractMetaTag(head, "og:image") || extractMetaTag(head, "twitter:image");
    const siteName = extractMetaTag(head, "og:site_name");

    let ogImage: string | undefined;
    if (ogImageRaw) {
      try {
        const resolved = new URL(ogImageRaw, targetUrl.origin);
        if (resolved.protocol === "http:" || resolved.protocol === "https:") {
          ogImage = resolved.toString();
        }
      } catch {
        ogImage = undefined;
      }
    }

    return {
      title:
        ogTitle ||
        (titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : undefined),
      description: ogDesc || metaDesc,
      ogImage,
      siteName,
    };
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
  }
}

const DEFAULT_CATEGORY_NAMES = [
  "개발",
  "디자인",
  "AI·생산성",
  "비즈니스·마케팅",
  "기획·PM",
  "학습·어학",
  "커리어·자기계발",
  "재테크·경제",
  "라이프·쇼핑",
  "엔터테인먼트",
];

interface CategoryInput {
  name: string;
  subCategories?: string[];
}

async function analyzeBookmarkWithGemini(
  urlStr: string,
  domain: string,
  meta: PageMetadata,
  categoryInputs: CategoryInput[],
) {
  const allowedCategories =
    categoryInputs.length > 0
      ? categoryInputs.map((c) => c.name)
      : DEFAULT_CATEGORY_NAMES;

  const categoryGuide =
    categoryInputs.length > 0
      ? categoryInputs
          .map((c) =>
            c.subCategories && c.subCategories.length > 0
              ? `- ${c.name}: [${c.subCategories.join(", ")}]`
              : `- ${c.name}`,
          )
          .join("\n")
      : allowedCategories.map((c) => `- ${c}`).join("\n");

  const prompt = [
    `다음 웹사이트 URL을 분석해서 한국어 스마트 북마크 정보를 JSON으로 생성해주세요.`,
    `URL: ${urlStr}`,
    `도메인: ${domain}`,
    meta.siteName ? `사이트명(메타): ${meta.siteName}` : "",
    meta.title ? `페이지 제목(메타): ${meta.title}` : "",
    meta.description ? `페이지 설명(메타): ${meta.description}` : "",
    `선택 가능한 대분류 및 소분류 카테고리 목록:\n${categoryGuide}`,
    `요구사항:`,
    `1. title: 서비스/사이트명과 핵심 정체성을 담은 간결한 한국어 제목 (예: "Linear — 이슈 트래킹 및 프로덕트 기획", "GitHub — AI 코드 호스팅"). 최대 34자 이내.`,
    `2. description: 이 페이지/서비스가 무엇을 제공하는지 한눈에 파악되는 자연스러운 한국어 설명 (1~2문장, 45~95자).`,
    `3. categoryName: 위 목록의 대분류 이름 중 가장 알맞은 이름 정확히 1개.`,
    `4. subCategoryName: 선택한 대분류 아래의 소분류 중 가장 알맞은 1개 (없으면 주제에 맞는 짧은 한국어 소분류명 2~6자).`,
    `5. rating: 실무 활용도·유용성 기준 추천 중요도 점수 (1~5 사이 정수, 보통 4 또는 5).`,
    `6. thumbnailCaption: 썸네일 카드 상단에 표시할 짧은 키워드 2~3단어 (예: "Developer Platform", "UI Design System").`,
    `7. accentHex: 브랜드 또는 주제에 어울리는 세련된 HEX 색상 코드 (예: "#4F46E5", "#0EA5E9", "#10B981").`,
  ]
    .filter(Boolean)
    .join("\n");

  const schema = {
    type: "object",
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      categoryName: { type: "string" },
      subCategoryName: { type: "string" },
      rating: { type: "integer" },
      thumbnailCaption: { type: "string" },
      accentHex: { type: "string" },
    },
    required: [
      "title",
      "description",
      "categoryName",
      "subCategoryName",
      "rating",
      "thumbnailCaption",
      "accentHex",
    ],
  };

  let interaction;
  try {
    interaction = await withTimeout(
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        tools: [{ type: "url_context" }],
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema,
        },
        store: false,
      }),
      12000,
      "Gemini 분석(url_context)",
    );
  } catch (firstErr) {
    console.warn("[gemini retry without url_context]", firstErr);
    interaction = await withTimeout(
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema,
        },
        store: false,
      }),
      12000,
      "Gemini 분석",
    );
  }

  const response = await withTimeout(
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            description: { type: "STRING" },
            categoryName: { type: "STRING" },
            subCategoryName: { type: "STRING" },
            rating: { type: "INTEGER" },
            thumbnailCaption: { type: "STRING" },
            accentHex: { type: "STRING" },
          },
          required: [
            "title",
            "description",
            "categoryName",
            "subCategoryName",
            "rating",
            "thumbnailCaption",
            "accentHex",
          ],
        },
      },
    }),
    12000,
    "Gemini 분석",
  );

  const rawText = response.text?.trim();

  // const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("AI 응답을 받지 못했습니다.");
  }

  const parsed = JSON.parse(rawText) as {
    title: string;
    description: string;
    categoryName: string;
    subCategoryName: string;
    rating: number;
    thumbnailCaption: string;
    accentHex: string;
  };

  const matchedCategory = allowedCategories.includes(parsed.categoryName)
    ? parsed.categoryName
    : allowedCategories[0];

  const clampedRating =
    typeof parsed.rating === "number" &&
    parsed.rating >= 1 &&
    parsed.rating <= 5
      ? Math.round(parsed.rating)
      : 4;

  return {
    title: parsed.title?.trim() || meta.title || domain,
    description:
      parsed.description?.trim() ||
      meta.description ||
      `${domain} 웹사이트 북마크`,
    categoryName: matchedCategory,
    subCategoryName: parsed.subCategoryName?.trim() || "일반",
    rating: clampedRating,
    thumbnailCaption: parsed.thumbnailCaption?.trim() || domain,
    accentHex: /^#[0-9A-Fa-f]{6}$/.test(parsed.accentHex)
      ? parsed.accentHex
      : "#4F46E5",
    ogImage: meta.ogImage,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/bookmarks/analyze", async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    const rawCategories = Array.isArray(req.body?.categories)
      ? req.body.categories
      : [];
    const categories: CategoryInput[] =
      rawCategories.length > 0
        ? rawCategories
            .map((item: unknown): CategoryInput | null => {
              if (typeof item === "string" && item.trim()) {
                return { name: item.trim() };
              }
              if (
                item &&
                typeof item === "object" &&
                typeof (item as CategoryInput).name === "string"
              ) {
                const c = item as CategoryInput;
                return {
                  name: c.name.trim(),
                  subCategories: Array.isArray(c.subCategories)
                    ? c.subCategories.filter(
                        (s): s is string =>
                          typeof s === "string" && s.trim().length > 0,
                      )
                    : [],
                };
              }
              return null;
            })
            .filter(
              (x: CategoryInput | null): x is CategoryInput =>
                x !== null && x.name.length > 0,
            )
        : DEFAULT_CATEGORY_NAMES.map((name) => ({ name }));

    if (!rawUrl) {
      res.status(400).json({ error: "분석할 URL을 입력해주세요." });
      return;
    }

    let parsedUrl: URL;
    try {
      const normalized = /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : `https://${rawUrl}`;
      parsedUrl = new URL(normalized);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        res.status(400).json({
          error: "http 또는 https로 시작하는 올바른 웹 주소만 지원합니다.",
        });
        return;
      }
      if (!parsedUrl.hostname.includes(".")) {
        res.status(400).json({
          error: "유효한 도메인 주소를 입력해주세요 (예: https://github.com).",
        });
        return;
      }
    } catch (error) {
      res
        .status(400)
        .json({ error: "올바른 URL 형식이 아닙니다. 다시 확인해주세요." });

      console.error("[POST /api/bookmarks/analyze]", error);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          "Gemini API 키가 설정되지 않았습니다. Settings > Secrets 패널에서 GEMINI_API_KEY를 확인해주세요.",
      });
      return;
    }

    try {
      const domain = parsedUrl.hostname.replace(/^www\./, "");
      const meta = await fetchPageMetadata(parsedUrl);
      const analyzed = await analyzeBookmarkWithGemini(
        parsedUrl.toString(),
        domain,
        meta,
        categories,
      );

      res.json({
        url: parsedUrl.toString(),
        domain,
        ...analyzed,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "URL 분석 중 오류가 발생했습니다.";
      res.status(502).json({
        error: `AI 분석 요청 처리에 실패했습니다: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BookmarkAI server listening on http://localhost:${PORT}`);
  });
}

startServer();
