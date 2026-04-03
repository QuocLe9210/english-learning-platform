import { db } from "@/configs/db"; // Kiểm tra lại đường dẫn này xem đã đúng với file db.js của bạn chưa
import { FLASHCARD_SETS_TABLE, FLASHCARDS_TABLE } from "@/configs/schema";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    // 1. Nhận tên bộ từ vựng và mảng dữ liệu (100 từ) từ Frontend gửi lên
    const { setTitle, description, flashcardsData } = await req.json();

    if (!setTitle || !flashcardsData || flashcardsData.length === 0) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ hoặc file trống" },
        { status: 400 },
      );
    }

    // 2. Tạo "Bộ từ vựng" trước để lấy ID
    const newSet = await db
      .insert(FLASHCARD_SETS_TABLE)
      .values({
        title: setTitle,
        description: description || "",
        createdAt: new Date(),
      })
      .returning();

    const setId = newSet[0].id;

    // 3. Gắn ID của bộ từ vựng vào từng thẻ Flashcard (Để biết từ này thuộc bộ nào)
    const dataToInsert = flashcardsData.map((item) => ({
      setId: setId, // Nối khóa ngoại
      front: item.front,
      back: item.back,
      difficulty: item.difficulty || "medium",
    }));

    // 4. Bắn hàng loạt 100 từ vào Database (Bulk Insert)
    await db.insert(FLASHCARDS_TABLE).values(dataToInsert);

    return NextResponse.json(
      {
        success: true,
        message: `Quá đỉnh! Đã import thành công bộ "${setTitle}" với ${dataToInsert.length} từ vựng!`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Lỗi Import:", error);
    return NextResponse.json(
      { error: "Lỗi hệ thống khi lưu vào Database" },
      { status: 500 },
    );
  }
}
