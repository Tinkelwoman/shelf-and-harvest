import { NextResponse } from "next/server";
import {
  extractBookFromPhotos,
  isGeminiConfigured,
  lookupIsbnMetadata,
} from "@/lib/gemini";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const isbn = String(formData.get("isbn") || "").trim();
    const manualTitle = String(formData.get("title") || "").trim();
    const manualAuthor = String(formData.get("author") || "").trim();
    const files = formData.getAll("photos").filter((f): f is File => f instanceof File);

    // Always try free Open Library lookup if ISBN was provided
    const isbnMeta = isbn ? await lookupIsbnMetadata(isbn) : null;

    if (files.length === 0) {
      if (isbnMeta) {
        return NextResponse.json({
          isbnOnly: true,
          book: {
            isbn13: isbnMeta.isbn13,
            title: isbnMeta.title || manualTitle || "Untitled Cookbook",
            short_title: (isbnMeta.title || manualTitle || "Untitled").split(":")[0].trim(),
            author: isbnMeta.author || manualAuthor || "",
            publisher: isbnMeta.publisher,
            year: isbnMeta.year,
          },
          recipes: [],
          warnings: ["Upload Table of Contents and/or Index photos to extract recipes automatically."],
        });
      }
      return NextResponse.json(
        { error: "Please attach at least one Table of Contents or Index photo (or enter an ISBN)." },
        { status: 400 }
      );
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not set on this server yet. Add your free Google AI Studio key in Vercel -> Environment Variables to enable photo scanning.",
          needsGeminiKey: true,
          isbnMeta,
        },
        { status: 503 }
      );
    }

    // Cap to 14 photos per batch to stay comfortably within Vercel payload & Gemini limits
    const selectedFiles = files.slice(0, 14);
    const images = await Promise.all(
      selectedFiles.map(async (file) => {
        const buf = Buffer.from(await file.arrayBuffer());
        return {
          mimeType: file.type || "image/jpeg",
          base64Data: buf.toString("base64"),
        };
      })
    );

    const draft = await extractBookFromPhotos(images, {
      isbn13: isbnMeta?.isbn13 || isbn || undefined,
      title: manualTitle || isbnMeta?.title,
      author: manualAuthor || isbnMeta?.author,
      publisher: isbnMeta?.publisher,
      year: isbnMeta?.year,
    });

    return NextResponse.json(draft);
  } catch (err) {
    console.error("POST /api/scan-book error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Book extraction failed" },
      { status: 500 }
    );
  }
}
