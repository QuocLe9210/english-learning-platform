import { db } from "@/configs/db";
import { FLASHCARDS_TABLE } from "@/configs/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET(req, { params }) {
  try {
    // Đợi params resolve (Bắt buộc trong Next.js 15+)
    const resolvedParams = await params;
    const setId = resolvedParams.setId;

    // Tìm tất cả các từ vựng thuộc về bộ (setId) này
    const flashcards = await db
      .select()
      .from(FLASHCARDS_TABLE)
      .where(eq(FLASHCARDS_TABLE.setId, parseInt(setId)));

    return NextResponse.json(
      { success: true, data: flashcards },
      { status: 200 },
    );
  } catch (error) {
    console.error("Lỗi lấy danh sách thẻ từ:", error);
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}
