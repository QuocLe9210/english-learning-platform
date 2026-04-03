import { db } from "@/configs/db";
import { FLASHCARD_SETS_TABLE, FLASHCARDS_TABLE } from "@/configs/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

// 1. XÓA BỘ FLASHCARD
export async function DELETE(req, { params }) {
  try {
    const resolvedParams = await params;
    const setId = resolvedParams.id;

    await db
      .delete(FLASHCARDS_TABLE)
      .where(eq(FLASHCARDS_TABLE.setId, parseInt(setId)));
    await db
      .delete(FLASHCARD_SETS_TABLE)
      .where(eq(FLASHCARD_SETS_TABLE.id, parseInt(setId)));

    return NextResponse.json({ success: true, message: "Đã xóa thành công!" });
  } catch (error) {
    return NextResponse.json(
      { error: "Lỗi hệ thống khi xóa" },
      { status: 500 },
    );
  }
}

// 2. SỬA TÊN BỘ FLASHCARD
export async function PUT(req, { params }) {
  try {
    const resolvedParams = await params;
    const setId = resolvedParams.id;
    const { title } = await req.json();

    await db
      .update(FLASHCARD_SETS_TABLE)
      .set({ title })
      .where(eq(FLASHCARD_SETS_TABLE.id, parseInt(setId)));

    return NextResponse.json({
      success: true,
      message: "Đã cập nhật tên bộ từ vựng!",
    });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật" }, { status: 500 });
  }
}
