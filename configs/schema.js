import {
  pgTable,
  serial,
  varchar,
  text,
  json,
  integer,
} from "drizzle-orm/pg-core";

// 1. Bảng lưu User
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull().unique(),
  name: varchar("name").notNull(),
});

// 2. Bảng lưu Flashcards (Từ điển học từ vựng)
export const flashcards = pgTable("flashcards", {
  id: serial("id").primaryKey(),
  category: varchar("category").notNull(), // VD: "TOEIC", "B1"
  word: varchar("word").notNull(),
  pronunciation: varchar("pronunciation"),
  meaning: varchar("meaning").notNull(),
  example: text("example"),
});

// 3. Bảng Ngân hàng câu hỏi (Cho tính năng thi random)
export const questionBank = pgTable("question_bank", {
  id: serial("id").primaryKey(),
  category: varchar("category").notNull(), // VD: "TOEIC_Part5"
  questionText: text("question_text").notNull(),
  options: json("options").notNull(), // Lưu mảng: ["A...", "B...", "C...", "D..."]
  correctAnswer: varchar("correct_answer").notNull(),
  explanation: text("explanation"),
});
