import { NextResponse } from "next/server";
import { translateToEnglish } from "@/lib/translate-to-english";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const originalText =
      typeof body?.text === "string" ? body.text.trim() : "";

    if (!originalText) {
      return NextResponse.json(
        { success: false, error: "Enter a project request to translate." },
        { status: 400 }
      );
    }

    if (originalText.length > 5000) {
      return NextResponse.json(
        { success: false, error: "Project request must be under 5000 characters." },
        { status: 413 }
      );
    }

    const englishText = await translateToEnglish(originalText);

    return NextResponse.json({
      success: true,
      originalText,
      englishText,
    });
  } catch (error) {
    console.error("[api/translate] Translation failed:", error);

    return NextResponse.json(
      { success: false, error: "Translation failed. Please try again." },
      { status: 500 }
    );
  }
}
