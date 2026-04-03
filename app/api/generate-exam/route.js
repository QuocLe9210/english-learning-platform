import { db } from "@/configs/db";
import { EXAMS_TABLE, QUESTIONS_TABLE } from "@/configs/schema";
import { isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { title, duration, numQuestions } = await req.json();

    // 1. Lấy Random N câu hỏi từ Ngân hàng (Nơi examId bị Null)
    const randomQuestions = await db
      .select()
      .from(QUESTIONS_TABLE)
      .where(isNull(QUESTIONS_TABLE.examId))
      .orderBy(sql`RANDOM()`)
      .limit(parseInt(numQuestions));

    if (randomQuestions.length === 0) {
      return NextResponse.json(
        { error: "Ngân hàng câu hỏi đang trống, vui lòng import thêm!" },
        { status: 400 },
      );
    }

    // 2. Tạo Đề thi mới trong bảng EXAMS_TABLE
    const newExam = await db
      .insert(EXAMS_TABLE)
      .values({
        title,
        description: `Đề thi ngẫu nhiên gồm ${randomQuestions.length} câu`,
        duration: parseInt(duration),
        totalQuestions: randomQuestions.length,
      })
      .returning();

    const examId = newExam[0].id;

    // 3. Nhân bản các câu hỏi vừa bốc được và gắn ID Đề thi vào
    const examQuestionsToInsert = randomQuestions.map((q) => ({
      examId: examId,
      topicId: q.topicId,
      content: q.content,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      difficulty: q.difficulty,
    }));

    await db.insert(QUESTIONS_TABLE).values(examQuestionsToInsert);

    return NextResponse.json(
      { success: true, message: "Tạo Đề thi Random thành công!" },
      { status: 201 },
    );
  } catch (error) {
    console.error("Lỗi Generate Exam:", error);
    return NextResponse.json(
      { error: "Lỗi hệ thống khi tạo đề thi" },
      { status: 500 },
    );
  }
}
