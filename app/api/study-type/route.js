import { NextResponse } from "next/server";
import { db } from "@/configs/db";
import {
  CHAPTER_NOTES_TABLE,
  FLASHCARDS_TABLE,
  STUDY_ENGLISH_TABLE,
} from "@/configs/schema";
import { eq } from "drizzle-orm";

export async function POST(req) {
  try {
    const { courseId, studyType } = await req.json();

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    if (!studyType) {
      return NextResponse.json(
        { error: "studyType is required" },
        { status: 400 }
      );
    }

    console.log(
      `🔍 [API] Request - courseId: ${courseId}, studyType: ${studyType}`
    );

    // Lấy course từ database
    let courseRecord;

    if (!isNaN(courseId)) {
      courseRecord = await db
        .select()
        .from(STUDY_ENGLISH_TABLE)
        .where(eq(STUDY_ENGLISH_TABLE.id, parseInt(courseId)))
        .limit(1);
    }

    if (!courseRecord || courseRecord.length === 0) {
      courseRecord = await db
        .select()
        .from(STUDY_ENGLISH_TABLE)
        .where(eq(STUDY_ENGLISH_TABLE.courseID, courseId))
        .limit(1);
    }

    if (!courseRecord || courseRecord.length === 0) {
      console.error(`❌ [API] Course not found with id: ${courseId}`);
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const actualCourseId = courseRecord[0].courseID;
    const courseLayout =
      courseRecord[0].courseLayout || courseRecord[0].course_layout;

    console.log(`✅ [API] Found courseID: ${actualCourseId}`);
    console.log(`📦 [API] courseLayout type:`, typeof courseLayout);

    // Parse courseLayout safely
    let parsedLayout = null;
    try {
      if (typeof courseLayout === "string") {
        parsedLayout = JSON.parse(courseLayout);
      } else if (typeof courseLayout === "object" && courseLayout !== null) {
        parsedLayout = courseLayout;
      }
    } catch (e) {
      console.error(`❌ [API] Error parsing courseLayout:`, e);
      parsedLayout = null;
    }

    // ==========================================
    // Handle "ALL" - Return everything
    // ==========================================
    if (studyType === "ALL") {
      try {
        const notesResult = await db
          .select()
          .from(CHAPTER_NOTES_TABLE)
          .where(eq(CHAPTER_NOTES_TABLE.courseId, actualCourseId))
          .catch(() => []);

        const flashcardsResult = await db
          .select()
          .from(FLASHCARDS_TABLE)
          .where(eq(FLASHCARDS_TABLE.courseId, actualCourseId))
          .catch(() => []);

        const quizQuestions = extractQuizFromCourseLayout(parsedLayout);
        const qaItems = extractQAFromCourseLayout(parsedLayout);

        const response = {
          course: courseRecord[0],
          notes: notesResult.map((item) => ({
            id: item.id,
            chapterId: item.chapterId || "Untitled Chapter",
            chapterName: item.chapterName || "",
            note: item.notes || item.note || "",
            createdAt: item.createdAt,
          })),
          flashcards: flashcardsResult.map((item) => ({
            id: item.id,
            front: item.front || "",
            back: item.back || "",
            difficulty: item.difficulty,
            createdAt: item.createdAt,
          })),
          quiz: quizQuestions,
          qa: qaItems,
        };

        console.log("📊 [API] Response ready:", {
          notesCount: response.notes.length,
          flashcardsCount: response.flashcards.length,
          quizCount: response.quiz.length,
          qaCount: response.qa.length,
        });

        return NextResponse.json(response);
      } catch (error) {
        console.error("❌ [API] Error in ALL handler:", error);
        return NextResponse.json({
          course: courseRecord[0],
          notes: [],
          flashcards: [],
          quiz: [],
          qa: [],
          error: error.message,
        });
      }
    }

    // ==========================================
    // Handle NOTES
    // ==========================================
    if (studyType === "notes") {
      try {
        const notesResult = await db
          .select()
          .from(CHAPTER_NOTES_TABLE)
          .where(eq(CHAPTER_NOTES_TABLE.courseId, actualCourseId))
          .catch(() => []);

        console.log(`📚 [API] Found ${notesResult.length} notes in database`);

        return NextResponse.json({
          notes: notesResult.map((item) => ({
            id: item.id,
            chapterId: item.chapterId || "Untitled Chapter",
            chapterName: item.chapterName || "",
            note: item.notes || item.note || "",
            createdAt: item.createdAt,
          })),
        });
      } catch (error) {
        console.error("❌ [API] Error fetching notes:", error);
        return NextResponse.json({ notes: [] });
      }
    }

    // ==========================================
    // Handle FLASHCARDS
    // ==========================================
    if (studyType === "flashcard") {
      try {
        const existingFlashcards = await db
          .select()
          .from(FLASHCARDS_TABLE)
          .where(eq(FLASHCARDS_TABLE.courseId, actualCourseId))
          .catch(() => []);

        if (existingFlashcards && existingFlashcards.length > 0) {
          console.log(
            `🎴 [API] Found ${existingFlashcards.length} existing flashcards`
          );
          return NextResponse.json({
            flashcards: existingFlashcards.map((item) => ({
              id: item.id,
              front: item.front || "",
              back: item.back || "",
              difficulty: item.difficulty,
              createdAt: item.createdAt,
            })),
          });
        }

        // Generate from course layout if no flashcards exist
        const flashcards = generateFlashcardsFromLayout(parsedLayout);
        return NextResponse.json({ flashcards });
      } catch (error) {
        console.error("❌ [API] Error with flashcards:", error);
        return NextResponse.json({ flashcards: [] });
      }
    }

    // ==========================================
    // Handle QUIZ
    // ==========================================
    if (studyType === "quiz") {
      const quizQuestions = extractQuizFromCourseLayout(parsedLayout);
      console.log(`❓ [API] Found ${quizQuestions.length} quiz questions`);

      return NextResponse.json({ questions: quizQuestions });
    }

    // ==========================================
    // Handle Q&A
    // ==========================================
    if (studyType === "qa" || studyType === "Q&A") {
      const qaItems = extractQAFromCourseLayout(parsedLayout);
      console.log(`💬 [API] Found ${qaItems.length} Q&A items`);

      return NextResponse.json({ questions: qaItems });
    }

    return NextResponse.json(
      { error: `Invalid studyType: ${studyType}` },
      { status: 400 }
    );
  } catch (error) {
    console.error("❌ [API] Fatal error:", error);
    console.error("Stack:", error.stack);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function extractQuizFromCourseLayout(courseLayout) {
  const allQuestions = [];

  if (!courseLayout) return allQuestions;

  try {
    let chapters = [];

    if (Array.isArray(courseLayout)) {
      chapters = courseLayout;
    } else if (courseLayout.chapters && Array.isArray(courseLayout.chapters)) {
      chapters = courseLayout.chapters;
    }

    chapters.forEach((chapter, chapterIndex) => {
      const chapterName = chapter.chapterName || `Chapter ${chapterIndex + 1}`;

      if (chapter.lessons && Array.isArray(chapter.lessons)) {
        chapter.lessons.forEach((lesson, lessonIndex) => {
          const lessonName = lesson.lessonName || `Lesson ${lessonIndex + 1}`;

          if (lesson.quiz && Array.isArray(lesson.quiz)) {
            lesson.quiz.forEach((quizItem) => {
              allQuestions.push({
                chapterId: `${chapterName} - ${lessonName}`,
                question: quizItem.question || "",
                options: quizItem.options || [],
                correctAnswer: quizItem.correctAnswer || "",
                explanation: quizItem.explanation || "",
              });
            });
          }
        });
      }
    });

    console.log(`✅ [API] Extracted ${allQuestions.length} quiz questions`);
  } catch (error) {
    console.error("❌ [API] Error extracting quiz:", error);
  }

  return allQuestions;
}

function extractQAFromCourseLayout(courseLayout) {
  const allQA = [];

  if (!courseLayout) return allQA;

  try {
    let chapters = [];

    if (Array.isArray(courseLayout)) {
      chapters = courseLayout;
    } else if (courseLayout.chapters && Array.isArray(courseLayout.chapters)) {
      chapters = courseLayout.chapters;
    }

    chapters.forEach((chapter, chapterIndex) => {
      const chapterName = chapter.chapterName || `Chapter ${chapterIndex + 1}`;

      if (chapter.lessons && Array.isArray(chapter.lessons)) {
        chapter.lessons.forEach((lesson, lessonIndex) => {
          const lessonName = lesson.lessonName || `Lesson ${lessonIndex + 1}`;

          if (lesson.examples && Array.isArray(lesson.examples)) {
            lesson.examples.forEach((example) => {
              if (example.english || example.vietnamese) {
                allQA.push({
                  chapterId: `${chapterName} - ${lessonName}`,
                  question: example.english || "",
                  answer: example.vietnamese || "",
                  explanation: example.explanation || "",
                });
              }
            });
          }
        });
      }
    });

    console.log(`✅ [API] Extracted ${allQA.length} Q&A items`);
  } catch (error) {
    console.error("❌ [API] Error extracting Q&A:", error);
  }

  return allQA;
}

function generateFlashcardsFromLayout(courseLayout) {
  const flashcards = [];

  if (!courseLayout) return flashcards;

  try {
    let chapters = [];

    if (Array.isArray(courseLayout)) {
      chapters = courseLayout;
    } else if (courseLayout.chapters && Array.isArray(courseLayout.chapters)) {
      chapters = courseLayout.chapters;
    }

    chapters.forEach((chapter) => {
      if (chapter.lessons && Array.isArray(chapter.lessons)) {
        chapter.lessons.forEach((lesson) => {
          if (lesson.examples && Array.isArray(lesson.examples)) {
            lesson.examples.forEach((example) => {
              if (example.english && example.vietnamese) {
                flashcards.push({
                  front: example.english,
                  back: example.vietnamese,
                  difficulty: "medium",
                });
              }
            });
          }
        });
      }
    });

    console.log(
      `✨ [API] Generated ${flashcards.length} flashcards from layout`
    );
  } catch (error) {
    console.error("❌ [API] Error generating flashcards:", error);
  }

  return flashcards.slice(0, 100);
}

export async function GET(req) {
  return NextResponse.json({
    message: "Study Type API - Fixed Version",
    version: "3.0",
    supportedTypes: ["notes", "flashcard", "quiz", "qa", "ALL"],
    usage: "POST /api/study-type with body: { courseId, studyType }",
  });
}
