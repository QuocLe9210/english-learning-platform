import { db } from "@/configs/db";
import { EXAMS_TABLE, QUESTIONS_TABLE } from "@/configs/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

// 1. LẤY DỮ LIỆU ĐỂ LÀM BÀI
export async function GET(req, { params }) {
  try {
    const resolvedParams = await params;
    const examId = resolvedParams.id;

    const examInfo = await db
      .select()
      .from(EXAMS_TABLE)
      .where(eq(EXAMS_TABLE.id, parseInt(examId)));
    if (examInfo.length === 0)
      return NextResponse.json({ error: "Không tìm thấy" }, { status: 404 });

    const questions = await db
      .select()
      .from(QUESTIONS_TABLE)
      .where(eq(QUESTIONS_TABLE.examId, parseInt(examId)));

    return NextResponse.json(
      { success: true, data: { exam: examInfo[0], questions } },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}

// 2. XÓA ĐỀ THI
export async function DELETE(req, { params }) {
  try {
    const resolvedParams = await params;
    const examId = resolvedParams.id;

    // Xóa hết câu hỏi của đề này trước
    await db
      .delete(QUESTIONS_TABLE)
      .where(eq(QUESTIONS_TABLE.examId, parseInt(examId)));
    // Sau đó xóa tên Đề thi
    await db.delete(EXAMS_TABLE).where(eq(EXAMS_TABLE.id, parseInt(examId)));

    return NextResponse.json({ success: true, message: "Đã xóa đề thi!" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi khi xóa" }, { status: 500 });
  }
}

// 3. SỬA TÊN ĐỀ THI
export async function PUT(req, { params }) {
  try {
    const resolvedParams = await params;
    const examId = resolvedParams.id;
    const { title } = await req.json();

    await db
      .update(EXAMS_TABLE)
      .set({ title })
      .where(eq(EXAMS_TABLE.id, parseInt(examId)));

    return NextResponse.json({
      success: true,
      message: "Đã cập nhật tên đề thi!",
    });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật" }, { status: 500 });
  }
}
