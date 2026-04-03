import { db } from "@/configs/db";
import { FLASHCARD_SETS_TABLE } from "@/configs/schema";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Lấy toàn bộ danh sách các bộ Flashcard từ Database
    const sets = await db.select().from(FLASHCARD_SETS_TABLE);

    return NextResponse.json({ success: true, data: sets }, { status: 200 });
  } catch (error) {
    console.error("Lỗi khi fetch danh sách bộ Flashcard:", error);
    return NextResponse.json(
      { success: false, error: "Có lỗi xảy ra khi lấy dữ liệu" },
      { status: 500 },
    );
  }
}
