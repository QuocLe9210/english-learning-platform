import { db } from "@/configs/db";
import { QUESTIONS_TABLE } from "@/configs/schema";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { topicId, questionsData } = await req.json();

    if (!topicId || !questionsData || questionsData.length === 0) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ" },
        { status: 400 },
      );
    }

    // Map dữ liệu: Câu hỏi nằm trong "Ngân hàng" sẽ có examId = null
    const dataToInsert = questionsData.map((q) => ({
      topicId: parseInt(topicId),
      content: q.content,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || "",
      difficulty: q.difficulty || "medium",
    }));

    await db.insert(QUESTIONS_TABLE).values(dataToInsert);

    return NextResponse.json(
      {
        success: true,
        message: `Đã import ${dataToInsert.length} câu hỏi vào Ngân hàng!`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Lỗi Import Questions:", error);
    return NextResponse.json(
      { error: "Lỗi hệ thống khi import" },
      { status: 500 },
    );
  }
}
