import { NextResponse } from "next/server";
import { extractCsaFromPhoto, isGeminiConfigured } from "@/lib/gemini";
import { parseCsaText } from "@/lib/produce";

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const { text } = (await request.json()) as { text?: string };
      const items = parseCsaText(text || "");
      return NextResponse.json({ items, source: "text" });
    }

    const formData = await request.formData();
    const photo = formData.get("photo");
    if (!(photo instanceof File)) {
      return NextResponse.json({ error: "No CSA photo uploaded" }, { status: 400 });
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured yet. You can paste your CSA list as text right now, or add your Gemini API key in Vercel for one-tap photo scanning.",
          needsGeminiKey: true,
        },
        { status: 503 }
      );
    }

    const buf = Buffer.from(await photo.arrayBuffer());
    const extracted = await extractCsaFromPhoto({
      mimeType: photo.type || "image/jpeg",
      base64Data: buf.toString("base64"),
    });

    const normalized = Array.from(
      new Set(extracted.items.flatMap((item) => {
        const parsed = parseCsaText(item);
        return parsed.length > 0 ? parsed : [item.toLowerCase().trim()];
      }))
    );

    return NextResponse.json({
      items: normalized,
      rawSummary: extracted.rawSummary,
      source: "photo",
    });
  } catch (err) {
    console.error("POST /api/scan-csa error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "CSA scan failed" },
      { status: 500 }
    );
  }
}
