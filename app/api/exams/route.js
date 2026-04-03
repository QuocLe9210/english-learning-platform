import { db } from "@/configs/db"; // Chỉnh lại đường dẫn nếu file db.js của bạn ở chỗ khác
import { EXAMS_TABLE } from "@/configs/schema";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Truy vấn lấy toàn bộ danh sách đề thi từ database
    const exams = await db.select().from(EXAMS_TABLE);

    return NextResponse.json({ success: true, data: exams }, { status: 200 });
  } catch (error) {
    console.error("Lỗi khi fetch exams:", error);
    return NextResponse.json(
      { success: false, error: "Có lỗi xảy ra khi lấy danh sách đề thi" },
      { status: 500 },
    );
  }
}
