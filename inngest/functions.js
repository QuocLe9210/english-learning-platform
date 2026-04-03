import {
  USER_TABLE,
  STUDY_ENGLISH_TABLE,
  CHAPTER_NOTES_TABLE,
} from "@/configs/schema";
import { inngest } from "./client";
import { db } from "@/configs/db";
import { eq } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "test/hello.world" },
  async ({ event, step }) => {
    await step.sleep("wait-a-moment", "1s");
    return { message: `Hello ${event.data.email}!` };
  }
);

export const CreateNewUser = inngest.createFunction(
  { id: "create-user" },
  { event: "user.create" },
  async ({ event, step }) => {
    console.log("🎯 Inngest function triggered");
    console.log("📦 Event data:", JSON.stringify(event.data, null, 2));

    const result = await step.run("create-new-user", async () => {
      try {
        const user = event.data.user;

        console.log("👤 Processing user:", user);
        console.log("📧 Email check:", user?.primaryEmailAddress?.emailAddress);

        // Kiểm tra chi tiết hơn
        if (!user) {
          console.error("❌ No user object");
          return { success: false, message: "No user object" };
        }

        if (!user.primaryEmailAddress) {
          console.error("❌ No primaryEmailAddress");
          return { success: false, message: "No primaryEmailAddress" };
        }

        const email = user.primaryEmailAddress.emailAddress;
        if (!email) {
          console.error("❌ No email found");
          return { success: false, message: "No email found" };
        }

        console.log("✅ Email found:", email);

        // Check existing user
        const existingUser = await db
          .select()
          .from(USER_TABLE)
          .where(eq(USER_TABLE.email, email));

        console.log("🔍 Existing user check:", existingUser);

        if (existingUser?.length === 0) {
          console.log("➕ Creating new user...");

          const userResp = await db
            .insert(USER_TABLE)
            .values({
              userName: user.fullName || "Unknown",
              email: email,
              isMember: false,
            })
            .returning({ id: USER_TABLE.id });

          console.log("✅ New user created:", userResp);

          return {
            success: true,
            message: "User đã được tạo",
            userId: userResp[0].id,
          };
        }

        console.log("ℹ️ User already exists");
        return {
          success: true,
          message: "User đã tồn tại",
          userId: existingUser[0].id,
        };
      } catch (error) {
        console.error("❌ Error in create-new-user:", error);
        throw error;
      }
    });

    console.log("🎁 Final result:", result);
    return result;
  }
);

export const GenerateNotes = inngest.createFunction(
  { id: "generate-course-notes" },
  { event: "notes.generate" },
  async ({ event, step }) => {
    console.log("📚 GenerateNotes function triggered");
    console.log("📦 Event data:", JSON.stringify(event.data, null, 2));

    const { course } = event.data;

    // Validate input
    if (!course) {
      console.error("❌ No course data provided");
      return { success: false, message: "No course data provided" };
    }

    if (!course.courseID) {
      console.error("❌ No courseID provided");
      return { success: false, message: "No courseID provided" };
    }

    // Step 1: Fetch course details from database
    const courseDetails = await step.run("fetch-course-details", async () => {
      try {
        console.log("🔍 Fetching course:", course.courseID);

        const courseData = await db
          .select()
          .from(STUDY_ENGLISH_TABLE)
          .where(eq(STUDY_ENGLISH_TABLE.courseID, course.courseID));

        if (!courseData || courseData.length === 0) {
          throw new Error("Course not found");
        }

        console.log("✅ Course found:", courseData[0].topic);
        return courseData[0];
      } catch (error) {
        console.error("❌ Error fetching course:", error);
        throw error;
      }
    });

    // Step 2: Update course status to "Generating"
    await step.run("update-status-generating", async () => {
      try {
        await db
          .update(STUDY_ENGLISH_TABLE)
          .set({ status: "Generating" })
          .where(eq(STUDY_ENGLISH_TABLE.courseID, course.courseID));

        console.log("✅ Status updated to Generating");
      } catch (error) {
        console.error("⚠️ Error updating status:", error);
      }
    });

    // Step 3: Generate notes for each chapter
    const courseLayout = courseDetails.courseLayout;
    const chapters = courseLayout?.chapters || [];

    console.log(`📖 Generating notes for ${chapters.length} chapters`);

    const notesResults = [];

    for (let i = 0; i < chapters.length; i++) {
      const chapter = chapters[i];
      const chapterId = `chapter_${chapter.chapterNumber}`;

      // Generate notes with AI for each chapter
      const chapterNotes = await step.run(
        `generate-chapter-${chapter.chapterNumber}-notes`,
        async () => {
          try {
            console.log(`🤖 Generating notes for: ${chapter.chapterName}`);

            // Initialize Gemini AI
            if (!process.env.GEMINI_API_KEY) {
              throw new Error("GEMINI_API_KEY not configured");
            }

            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

            // ✅ FIXED: Optimized config for Gemini 2.5
            const model = genAI.getGenerativeModel({
              model: "gemini-2.5-flash-lite",
              generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 8192,
              },
              systemInstruction:
                "You are an expert English teacher creating detailed, structured lesson content. Always use clear markdown formatting.",
            });

            // Create prompt for chapter notes
            const prompt = `Create detailed study notes for this chapter:

**Chapter Name:** ${chapter.chapterName}
**Objective:** ${chapter.objective}
**Difficulty:** ${courseDetails.difficultyLevel}
**Topic:** ${courseDetails.topic}

**Lessons in this chapter:**
${chapter.lessons
  .map((lesson, idx) => `${idx + 1}. ${lesson.lessonName}`)
  .join("\n")}

REQUIREMENTS:
1. Write detailed content for EACH lesson (500-800 words per lesson)
2. Include for EACH lesson:
   - Clear theory explanation in Vietnamese
   - Real examples with English sentences and Vietnamese translations
   - Important notes and tips
   - Study advice
3. Use proper Markdown format with headers (##, ###)
4. Write explanations in Vietnamese, but keep examples in English with translations

Structure your response exactly like this:

# ${chapter.chapterName}

## Bài ${chapter.lessons[0]?.lessonNumber || 1}: ${
              chapter.lessons[0]?.lessonName || "Introduction"
            }

### 📖 Lý Thuyết
[Write detailed explanation in Vietnamese - at least 3-4 paragraphs]

### ✍️ Ví Dụ Thực Tế

1. **English:** "Example sentence here"
   **Vietnamese:** "Bản dịch tiếng Việt"
   **Giải thích:** Brief explanation in Vietnamese

2. **English:** "Another example"
   **Vietnamese:** "Bản dịch"
   **Giải thích:** Brief explanation

3. **English:** "One more example"
   **Vietnamese:** "Bản dịch"
   **Giải thích:** Brief explanation

### 💡 Lưu Ý Quan Trọng
- Key point 1 about this lesson
- Key point 2 about this lesson
- Key point 3 about this lesson

### 🎯 Mẹo Học Tập
- Study tip 1 specific to this lesson
- Study tip 2 specific to this lesson
- Study tip 3 specific to this lesson

---

${
  chapter.lessons.length > 1
    ? `## Bài ${chapter.lessons[1]?.lessonNumber || 2}: ${
        chapter.lessons[1]?.lessonName || "Practice"
      }

### 📖 Lý Thuyết
[Write detailed explanation...]

### ✍️ Ví Dụ Thực Tế
[3-5 examples with translations...]

### 💡 Lưu Ý Quan Trọng
[Important notes...]

### 🎯 Mẹo Học Tập
[Study tips...]

---`
    : ""
}

Continue this format for all ${chapter.lessons.length} lessons in this chapter.

IMPORTANT: 
- Write in Vietnamese for explanations
- Use English for example sentences with Vietnamese translations
- Make content detailed and educational (at least 500 words per lesson)
- Use proper markdown formatting
- Be specific and practical`;

            // Generate content with retry logic
            let result;
            let attempts = 0;
            const maxAttempts = 3;

            while (attempts < maxAttempts) {
              try {
                result = await model.generateContent(prompt);
                break;
              } catch (error) {
                attempts++;
                console.error(
                  `❌ Attempt ${attempts}/${maxAttempts} failed:`,
                  error.message
                );

                if (attempts < maxAttempts) {
                  const waitTime = Math.pow(2, attempts) * 1000;
                  console.log(`⏳ Waiting ${waitTime}ms before retry...`);
                  await new Promise((resolve) => setTimeout(resolve, waitTime));
                } else {
                  throw error;
                }
              }
            }

            const response = result.response;
            let notesText = response.text();

            // Clean up any potential markdown wrappers
            notesText = notesText.trim();
            if (notesText.startsWith("```markdown")) {
              notesText = notesText
                .replace(/^```markdown\s*\n?/i, "")
                .replace(/\n?```\s*$/i, "");
            } else if (notesText.startsWith("```")) {
              notesText = notesText
                .replace(/^```\s*\n?/i, "")
                .replace(/\n?```\s*$/i, "");
            }

            console.log(
              `✅ Generated ${notesText.length} characters for chapter ${chapter.chapterNumber}`
            );

            return {
              chapterId,
              chapterNumber: chapter.chapterNumber,
              chapterName: chapter.chapterName,
              notes: notesText,
              generatedAt: new Date().toISOString(),
              tokens: response.usageMetadata?.totalTokenCount || 0,
            };
          } catch (error) {
            console.error(
              `❌ Error generating notes for chapter ${chapter.chapterNumber}:`,
              error
            );

            // Return fallback content
            return {
              chapterId,
              chapterNumber: chapter.chapterNumber,
              chapterName: chapter.chapterName,
              notes: `# ${chapter.chapterName}

## Thông Báo

Xin lỗi, không thể tạo nội dung chi tiết cho chương này do lỗi kỹ thuật.

### Thông tin chương:
- **Chương:** ${chapter.chapterNumber}
- **Tên:** ${chapter.chapterName}
- **Mục tiêu:** ${chapter.objective}

### Bài học trong chương:
${chapter.lessons.map((l, idx) => `${idx + 1}. ${l.lessonName}`).join("\n")}

Vui lòng thử tạo lại hoặc liên hệ hỗ trợ.`,
              error: error.message,
              generatedAt: new Date().toISOString(),
              tokens: 0,
            };
          }
        }
      );

      // Step 4: Save chapter notes to database
      await step.run(
        `save-chapter-${chapter.chapterNumber}-notes`,
        async () => {
          try {
            await db.insert(CHAPTER_NOTES_TABLE).values({
              courseId: course.courseID,
              chapterId: chapterNotes.chapterId,
              chapterName: chapterNotes.chapterName,
              notes: chapterNotes.notes,
            });

            console.log(`💾 Saved notes for chapter ${chapter.chapterNumber}`);
          } catch (error) {
            console.error(
              `❌ Error saving notes for chapter ${chapter.chapterNumber}:`,
              error
            );
            // Don't throw - continue with other chapters
          }
        }
      );

      notesResults.push(chapterNotes);

      // Add delay between API calls to avoid rate limiting
      if (i < chapters.length - 1) {
        console.log(`⏳ Waiting 3s before next chapter...`);
        await step.sleep(`wait-before-chapter-${i + 2}`, "3s");
      }
    }

    // Step 5: Update course status to "Ready"
    await step.run("update-status-ready", async () => {
      try {
        await db
          .update(STUDY_ENGLISH_TABLE)
          .set({ status: "Ready" })
          .where(eq(STUDY_ENGLISH_TABLE.courseID, course.courseID));

        console.log("✅ Course status updated to Ready");
      } catch (error) {
        console.error("❌ Error updating final status:", error);
      }
    });

    // Final result
    const finalResult = {
      success: true,
      message: "Notes generated successfully",
      courseID: course.courseID,
      chaptersProcessed: chapters.length,
      totalTokens: notesResults.reduce((sum, r) => sum + (r.tokens || 0), 0),
      results: notesResults.map((r) => ({
        chapterNumber: r.chapterNumber,
        chapterName: r.chapterName,
        success: !r.error,
        notesLength: r.notes?.length || 0,
        hasError: !!r.error,
      })),
    };

    console.log("🎉 GenerateNotes completed:", finalResult);
    return finalResult;
  }
);
