import { GoogleGenAI } from "@google/genai";

interface PageMetadata {
  title?: string;
  description?: string;
  ogImage?: string;
  siteName?: string;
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
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`, "i"),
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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch(targetUrl.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; BookmarkAI/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return {};
    const raw = await res.text();
    const head = raw.slice(0, 40000);
    const titleMatch = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const ogTitle = extractMetaTag(head, "og:title");
    const ogDesc = extractMetaTag(head, "og:description");
    const metaDesc = extractMetaTag(head, "description");
    const ogImageRaw = extractMetaTag(head, "og:image") || extractMetaTag(head, "twitter:image");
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
      title: ogTitle || (titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : undefined),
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

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }

    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
    const rawCategories = Array.isArray(body?.categories) ? body.categories : [];
    const categories = rawCategories.length > 0
      ? rawCategories.map((item: any) => (typeof item === 'string' ? { name: item } : item)).filter((x: any) => x && x.name)
      : DEFAULT_CATEGORY_NAMES.map((name) => ({ name }));

    if (!rawUrl) {
      return res.status(400).json({ error: "분석할 URL을 입력해주세요." });
    }

    let parsedUrl: URL;
    try {
      const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      parsedUrl = new URL(normalized);
    } catch {
      return res.status(400).json({ error: "올바른 URL 형식이 아닙니다." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY 환경 변수가 설정되지 않았습니다." });
    }

    const domain = parsedUrl.hostname.replace(/^www\./, "");
    const meta = await fetchPageMetadata(parsedUrl);
    const ai = new GoogleGenAI({ apiKey });
    const DEFAULT_MODEL = "gemini-3.5-flash-lite";
    const rawModel = process.env.GEMINI_MODEL;
    const modelName = !rawModel || rawModel.includes("2.5") || rawModel.includes("1.5") || rawModel.includes("1.0") ? DEFAULT_MODEL : rawModel;

    const categoryGuide = categories.map((c: any) => c.subCategories?.length ? `- ${c.name}: [${c.subCategories.join(', ')}]` : `- ${c.name}`).join('\n');
    const allowedCategories = categories.map((c: any) => c.name);

    const prompt = [
      `다음 웹사이트 URL을 분석해서 한국어 스마트 북마크 정보를 JSON으로 생성해주세요.`,
      `URL: ${parsedUrl.toString()}`,
      `도메인: ${domain}`,
      meta.siteName ? `사이트명: ${meta.siteName}` : "",
      meta.title ? `페이지 제목: ${meta.title}` : "",
      meta.description ? `페이지 설명: ${meta.description}` : "",
      `카테고리 목록:\n${categoryGuide}`,
      `규격 JSON 필드: title (최대 34자), description (1~2문장), categoryName (목록 중 1개), subCategoryName (소분류명 또는 짧은 키워드), rating (1~5 정수), thumbnailCaption (키워드 2~3단어), accentHex (HEX 색상코드).`,
    ].filter(Boolean).join("\n");

    const response = await ai.models.generateContent({
      model: modelName,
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
          required: ["title", "description", "categoryName", "subCategoryName", "rating", "thumbnailCaption", "accentHex"],
        },
      },
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text);
    const matchedCategory = allowedCategories.includes(parsed.categoryName) ? parsed.categoryName : allowedCategories[0];

    return res.status(200).json({
      url: parsedUrl.toString(),
      domain,
      title: parsed.title?.trim() || meta.title || domain,
      description: parsed.description?.trim() || meta.description || `${domain} 웹사이트 북마크`,
      categoryName: matchedCategory,
      subCategoryName: parsed.subCategoryName?.trim() || "일반",
      rating: Number(parsed.rating) || 4,
      thumbnailCaption: parsed.thumbnailCaption?.trim() || domain,
      accentHex: parsed.accentHex || "#4F46E5",
      ogImage: meta.ogImage,
    });
  } catch (err: any) {
    console.error("[api/bookmarks/analyze error]", err);
    return res.status(502).json({ error: `AI 분석 실패: ${err?.message || '알 수 없는 서버 오류'}` });
  }
}
