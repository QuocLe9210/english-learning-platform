import {
  pgTable,
  serial,
  varchar,
  boolean,
  text,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";

// ==========================================
// 1. CÁC BẢNG HỆ THỐNG & USER
// ==========================================
export const USER_TABLE = pgTable("users", {
  id: serial().primaryKey(),
  userName: varchar().notNull(),
  email: varchar().notNull(),
  isMember: boolean().default(false),
  customerId: varchar(),
});

export const PAYMENT_RECORDS_TABLE = pgTable("paymentRecords", {
  id: serial().primaryKey(),
  customerId: varchar().notNull(),
  sessionId: varchar().notNull(),
});

export const USER_PROGRESS_TABLE = pgTable("user_progress", {
  id: serial().primaryKey(),
  userId: varchar().notNull(),
  courseId: varchar().notNull(),
  studyType: varchar().notNull(),
  itemId: varchar(),
  status: varchar().default("in-progress"),
  lastStudiedAt: timestamp("lastStudiedAt").defaultNow(),
  createdAt: timestamp("createdAt").defaultNow(),
});

// ==========================================
// 2. TÍNH NĂNG: NGÂN HÀNG CÂU HỎI & ĐỀ THI
// ==========================================

// Khai báo TOPICS_TABLE TRƯỚC vì QUESTIONS_TABLE references nó
export const TOPICS_TABLE = pgTable("topics", {
  id: serial().primaryKey(),
  name: varchar().notNull(),
  description: text(),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const EXAMS_TABLE = pgTable("exams", {
  id: serial().primaryKey(),
  title: varchar().notNull(),
  description: text(),
  duration: integer().default(120),
  totalQuestions: integer().default(200),
  createdAt: timestamp("createdAt").defaultNow(),
});

// QUESTIONS_TABLE chỉ khai báo MỘT LẦN, gộp cả examId lẫn topicId
export const QUESTIONS_TABLE = pgTable("questions", {
  id: serial().primaryKey(),
  examId: integer("exam_id").references(() => EXAMS_TABLE.id), // nullable — câu hỏi random không cần gắn đề
  topicId: integer("topic_id").references(() => TOPICS_TABLE.id), // nullable — câu hỏi trong đề có thể không có topic
  content: text().notNull(),
  optionA: text().notNull(),
  optionB: text().notNull(),
  optionC: text().notNull(),
  optionD: text().notNull(),
  correctAnswer: varchar({ length: 1 }).notNull(),
  explanation: text(),
  difficulty: varchar().default("medium"),
  createdAt: timestamp("createdAt").defaultNow(),
});

// ==========================================
// 3. TÍNH NĂNG: TỪ ĐIỂN FLASHCARD
// ==========================================
export const FLASHCARD_SETS_TABLE = pgTable("flashcard_sets", {
  id: serial().primaryKey(),
  title: varchar().notNull(),
  description: text(),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const FLASHCARDS_TABLE = pgTable("flashcards", {
  id: serial().primaryKey(),
  setId: integer("set_id")
    .references(() => FLASHCARD_SETS_TABLE.id)
    .notNull(),
  front: text().notNull(),
  back: text().notNull(),
  difficulty: varchar().default("medium"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
