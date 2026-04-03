import { db } from "@/configs/db";
import { TOPICS_TABLE } from "@/configs/schema";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const topics = await db.select().from(TOPICS_TABLE);
    return NextResponse.json({ success: true, data: topics });
  } catch (error) {
    return NextResponse.json(
      { error: "Lỗi lấy danh sách chủ đề" },
      { status: 500 },
    );
  }
}

export async function POST(req) {
  try {
    const { name, description } = await req.json();
    const newTopic = await db
      .insert(TOPICS_TABLE)
      .values({ name, description })
      .returning();
    return NextResponse.json({ success: true, data: newTopic[0] });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo chủ đề" }, { status: 500 });
  }
}
