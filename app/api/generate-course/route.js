import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { db } from "@/configs/db";
import { STUDY_ENGLISH_TABLE } from "@/configs/schema";
import { v4 as uuidv4 } from "uuid";
import { inngest } from "@/inngest/client";

// ============================================
// RATE LIMITING
// ============================================
const requestLog = new Map();
const RATE_LIMIT = {
  maxRequests: 10,
  windowMs: 60000,
};

// ============================================
// CACHE
// ============================================
const resultCache = new Map();
const CACHE_TTL = 3600000;

// ============================================
// POST - Generate Course và Save vào Database
// ============================================
export async function POST(req) {
  const startTime = Date.now();

  try {
    // 1. Validate API key
    if (!process.env.GEMINI_API_KEY) {
      console.error("❌ GEMINI_API_KEY not found");
      return NextResponse.json(
        {
          error: "API key chưa được cấu hình",
          errorType: "config",
        },
        { status: 500 }
      );
    }

    // 2. Parse request body
    const body = await req.json();
    const { studyType, topic, difficultyLevel, userId = "anonymous" } = body;

    console.log("📝 Request:", { studyType, topic, difficultyLevel, userId });

    // 3. Validate required fields
    if (!studyType || !topic || !difficultyLevel) {
      return NextResponse.json(
        {
          error: "Thiếu thông tin bắt buộc",
          missing: {
            studyType: !studyType,
            topic: !topic,
            difficultyLevel: !difficultyLevel,
          },
        },
        { status: 400 }
      );
    }

    // ============================================
    // 4. RATE LIMITING CHECK
    // ============================================
    const now = Date.now();
    const userRequests = requestLog.get(userId) || [];

    const recentRequests = userRequests.filter(
      (time) => now - time < RATE_LIMIT.windowMs
    );

    if (recentRequests.length >= RATE_LIMIT.maxRequests) {
      const waitTime = Math.ceil(
        (RATE_LIMIT.windowMs - (now - recentRequests[0])) / 1000
      );
      return NextResponse.json(
        {
          success: false,
          error: `Quá nhiều yêu cầu. Vui lòng đợi ${waitTime}s`,
          errorType: "rate_limit_client",
          waitTime,
        },
        { status: 429 }
      );
    }

    recentRequests.push(now);
    requestLog.set(userId, recentRequests);

    // ============================================
    // 5. CHECK CACHE
    // ============================================
    const cacheKey = `${studyType}-${topic}-${difficultyLevel}`;
    if (resultCache.has(cacheKey)) {
      const cached = resultCache.get(cacheKey);
      console.log("📦 Using cached result");

      return NextResponse.json({
        ...cached,
        fromCache: true,
        cacheAge: Date.now() - cached.timestamp,
      });
    }

    // ============================================
    // 6. Initialize Gemini AI - FIXED FOR 2.5
    // ============================================
    console.log("🤖 Initializing Gemini AI...");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite",
      generationConfig: {
        temperature: 0.8,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
        responseMimeType: "application/json", // ✅ BẮT BUỘC JSON
      },
      systemInstruction:
        "You are a JSON API. Always return valid JSON only, no markdown formatting, no code blocks, no additional text. Start directly with { and end with }.",
    });

    // 7. Create prompt
    const prompt = createPrompt(studyType, topic, difficultyLevel);

    // ============================================
    // 8. Generate content with RETRY
    // ============================================
    console.log("🤖 Calling Gemini API...");
    const result = await generateWithRetry(model, prompt, 3);
    const response = result.response;
    const text = response.text();
    const duration = Date.now() - startTime;

    console.log(`✅ Generated in ${duration}ms`);
    console.log("📄 Response preview:", text.substring(0, 200));

    // ============================================
    // 9. Parse JSON response - FIXED FOR 2.5
    // ============================================
    let courseData;
    try {
      let cleanText = text.trim();

      // Loại bỏ markdown code block nếu có
      if (cleanText.startsWith("```json")) {
        cleanText = cleanText
          .replace(/^```json\s*\n?/i, "")
          .replace(/\n?```\s*$/i, "");
        console.log("⚠️ Removed ```json wrapper");
      } else if (cleanText.startsWith("```")) {
        cleanText = cleanText
          .replace(/^```\s*\n?/i, "")
          .replace(/\n?```\s*$/i, "");
        console.log("⚠️ Removed ``` wrapper");
      }

      // Parse JSON
      courseData = JSON.parse(cleanText);
      console.log("✅ JSON parsed successfully");
    } catch (parseError) {
      console.error("⚠️ JSON parse error:", parseError.message);
      console.log("Raw response (first 500 chars):", text.substring(0, 500));

      // Fallback: Thử extract JSON từ text
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          courseData = JSON.parse(jsonMatch[0]);
          console.log("✅ JSON extracted and parsed from text");
        } else {
          throw new Error("No JSON object found in response");
        }
      } catch (fallbackError) {
        console.error("❌ Fallback parse also failed:", fallbackError.message);

        // Tạo course data mặc định
        courseData = {
          courseName: `Khóa học ${studyType}: ${topic}`,
          description: "Khóa học được tạo bởi AI",
          difficulty: difficultyLevel,
          duration: "4 weeks",
          chapters: [
            {
              chapterNumber: 1,
              chapterName: "Introduction",
              objective: "Giới thiệu chủ đề cơ bản",
              lessons: [
                {
                  lessonNumber: 1,
                  lessonName: "Getting Started",
                  content: "Nội dung cơ bản về " + topic,
                  examples: [],
                  quiz: [],
                },
              ],
            },
          ],
          tips: ["Học đều đặn mỗi ngày", "Thực hành nhiều"],
          error: "AI response không parse được, đã tạo course mặc định",
          rawResponse: text.substring(0, 500),
        };
      }
    }

    // 10. Add metadata
    courseData.metadata = {
      generatedAt: new Date().toISOString(),
      duration,
      studyType,
      topic,
      difficultyLevel,
      model: "gemini-2.5-flash-lite",
    };

    // 11. Save to Database (if userId provided)
    let savedCourse = null;
    if (userId && userId !== "guest" && userId !== "anonymous") {
      try {
        console.log("💾 Saving to database...");

        const courseID = `course_${Date.now()}_${uuidv4().slice(0, 8)}`;

        const courseRecord = {
          courseID: courseID,
          courseType: studyType,
          topic: topic,
          difficultyLevel: difficultyLevel,
          courseLayout: courseData,
          createdBy: userId,
          status: "Generating",
        };

        const dbResult = await db
          .insert(STUDY_ENGLISH_TABLE)
          .values(courseRecord)
          .returning();

        savedCourse = {
          id: dbResult[0].id,
          courseID: courseID,
        };

        console.log("✅ Saved to database:", savedCourse);

        // 12. Trigger Inngest function
        try {
          console.log("📢 Triggering GenerateNotes function...");
          await inngest.send({
            name: "notes.generate",
            data: {
              course: {
                courseID: courseID,
              },
            },
          });
          console.log("✅ GenerateNotes triggered successfully");
        } catch (inngestError) {
          console.error("⚠️ Inngest trigger failed:", inngestError.message);
        }
      } catch (dbError) {
        console.error("⚠️ Database save failed:", dbError.message);
        savedCourse = {
          error: "Database save failed",
          message: dbError.message,
        };
      }
    } else {
      console.log("ℹ️ No valid userId, skipping database save");
    }

    // ============================================
    // 13. SAVE TO CACHE
    // ============================================
    const responseData = {
      success: true,
      data: courseData,
      saved: savedCourse,
      stats: {
        duration,
        tokens: response.usageMetadata?.totalTokenCount || 0,
        model: "gemini-2.5-flash-lite",
      },
      timestamp: Date.now(),
    };

    resultCache.set(cacheKey, responseData);
    setTimeout(() => resultCache.delete(cacheKey), CACHE_TTL);

    return NextResponse.json(responseData);
  } catch (error) {
    const duration = Date.now() - startTime;

    console.error("❌ API Error:", error);
    console.error("Error stack:", error.stack);

    let errorMessage = error.message;
    let errorType = "unknown";

    if (
      error.message.includes("API key") ||
      error.message.includes("API_KEY")
    ) {
      errorType = "auth";
      errorMessage = "API key không hợp lệ hoặc chưa được cấu hình";
    } else if (
      error.message.includes("quota") ||
      error.message.includes("RESOURCE_EXHAUSTED")
    ) {
      errorType = "quota";
      errorMessage =
        "Đã vượt quá giới hạn API quota. Vui lòng thử lại sau 1 phút hoặc tạo API key mới";
    } else if (
      error.message.includes("rate limit") ||
      error.message.includes("RATE_LIMIT")
    ) {
      errorType = "rate_limit";
      errorMessage = "Quá nhiều yêu cầu, vui lòng thử lại sau";
    } else if (
      error.message.includes("timeout") ||
      error.message.includes("DEADLINE_EXCEEDED")
    ) {
      errorType = "timeout";
      errorMessage = "Yêu cầu mất quá nhiều thời gian";
    } else if (error.message.includes("fetch")) {
      errorType = "network";
      errorMessage = "Lỗi kết nối mạng. Vui lòng kiểm tra internet";
    } else if (error.message.includes("models/gemini")) {
      errorType = "model_error";
      errorMessage = "Model gemini-2.5-flash-lite gặp lỗi. Vui lòng thử lại";
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        errorType,
        duration,
        timestamp: new Date().toISOString(),
        debug:
          process.env.NODE_ENV === "development"
            ? {
                originalError: error.message,
                stack: error.stack,
              }
            : undefined,
      },
      { status: 500 }
    );
  }
}

// ============================================
// HELPER: RETRY LOGIC
// ============================================
async function generateWithRetry(model, prompt, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await model.generateContent(prompt);
      return result;
    } catch (error) {
      console.error(`❌ Attempt ${i + 1}/${maxRetries} failed:`, error.message);

      if (i < maxRetries - 1) {
        const waitTime = Math.pow(2, i) * 1000;
        console.log(`⏳ Waiting ${waitTime}ms before retry...`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        continue;
      }
      throw error;
    }
  }
}

// ============================================
// GET - Test API Status
// ============================================
export async function GET() {
  return NextResponse.json({
    status: "ok",
    message: "Generate Course API is running",
    endpoint: "/api/generate-course",
    method: "POST",
    model: "gemini-2.5-flash-lite",
    apiKeyConfigured: !!process.env.GEMINI_API_KEY,
    databaseConfigured: !!process.env.NEXT_PUBLIC_DATABASE_CONNECTION,
    features: [
      "✅ Rate limiting (10 requests/minute)",
      "✅ Response caching (1 hour)",
      "✅ Auto-retry (3 attempts)",
      "✅ Database save support",
      "✅ Inngest integration",
      "✅ Fixed JSON parsing for Gemini 2.5",
    ],
    rateLimit: {
      maxRequests: RATE_LIMIT.maxRequests,
      windowMs: RATE_LIMIT.windowMs,
    },
    cache: {
      ttl: CACHE_TTL,
      currentSize: resultCache.size,
    },
    requiredFields: ["studyType", "topic", "difficultyLevel"],
    optionalFields: ["userId"],
  });
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function createPrompt(studyType, topic, difficultyLevel) {
  const promptTemplates = {
    Exam: `Tạo một bộ đề thi Tiếng Anh về "${topic}" với độ khó ${difficultyLevel}.`,
    "Study Material": `Tạo tài liệu học tập Tiếng Anh về "${topic}" với độ khó ${difficultyLevel}.`,
    Flashcard: `Tạo bộ flashcard Tiếng Anh về "${topic}" với độ khó ${difficultyLevel}.`,
  };

  const basePrompt =
    promptTemplates[studyType] ||
    `Tạo khóa học Tiếng Anh ${studyType} về "${topic}" với độ khó ${difficultyLevel}.`;

  return `${basePrompt}

YÊU CẦU CHI TIẾT:

1. **Cấu trúc khóa học hoàn chỉnh** với:
   - Tên khóa học hấp dẫn (tiếng Anh)
   - Mô tả ngắn gọn (2-3 câu, tiếng Anh)
   - Ít nhất 2-3 chương học

2. **Mỗi chương** phải có:
   - Tên chương rõ ràng
   - 2-4 bài học cụ thể
   - Mục tiêu học tập

3. **Mỗi bài học** bao gồm:
   - Tên bài học
   - Nội dung chi tiết (ngữ pháp/từ vựng/kỹ năng)
   - 3-5 ví dụ thực tế có dịch nghĩa
   - 3-5 câu hỏi trắc nghiệm để kiểm tra

4. **Câu hỏi trắc nghiệm** format:
   - Câu hỏi rõ ràng
   - 4 đáp án (A, B, C, D)
   - Đáp án đúng
   - Giải thích ngắn gọn

5. **Độ khó ${difficultyLevel}**:
${getDifficultyGuide(difficultyLevel)}

CRITICAL: Return ONLY valid JSON. No markdown code blocks, no backticks, no additional text.
Start your response directly with { and end with }

JSON Structure:
{
  "courseName": "Course name in English",
  "description": "Course description in English",
  "difficulty": "${difficultyLevel}",
  "duration": "Duration (e.g., 4 weeks, 6 weeks)",
  "chapters": [
    {
      "chapterNumber": 1,
      "chapterName": "Chapter name",
      "objective": "Chapter objective",
      "lessons": [
        {
          "lessonNumber": 1,
          "lessonName": "Lesson name",
          "content": "Detailed lesson content",
          "examples": [
            {
              "english": "English sentence",
              "vietnamese": "Vietnamese translation",
              "explanation": "Brief explanation"
            }
          ],
          "quiz": [
            {
              "question": "Question text",
              "options": ["A. Option A", "B. Option B", "C. Option C", "D. Option D"],
              "correctAnswer": "A",
              "explanation": "Explanation of correct answer"
            }
          ]
        }
      ]
    }
  ],
  "tips": ["Study tip 1", "Study tip 2", "Study tip 3"]
}`;
}

function getDifficultyGuide(level) {
  const guides = {
    Beginner: `
   - Sử dụng từ vựng cơ bản, phổ biến
   - Ngữ pháp đơn giản (hiện tại đơn, quá khứ đơn)
   - Câu ngắn, dễ hiểu
   - Giải thích chi tiết mọi khái niệm`,

    Intermediate: `
   - Từ vựng đa dạng hơn, bao gồm idioms
   - Ngữ pháp phức tạp (các thì hoàn thành, câu điều kiện)
   - Câu dài hơn, có mệnh đề phụ
   - Ít giải thích chi tiết hơn, tập trung vào thực hành`,

    Advanced: `
   - Từ vựng nâng cao, học thuật
   - Ngữ pháp phức tạp (đảo ngữ, rút gọn)
   - Câu phức tạp, nhiều mệnh đề
   - Yêu cầu tư duy phản biện cao`,

    Easy: `
   - Sử dụng từ vựng cơ bản, phổ biến
   - Ngữ pháp đơn giản (hiện tại đơn, quá khứ đơn)
   - Câu ngắn, dễ hiểu
   - Giải thích chi tiết mọi khái niệm`,

    Medium: `
   - Từ vựng đa dạng hơn, bao gồm idioms
   - Ngữ pháp phức tạp (các thì hoàn thành, câu điều kiện)
   - Câu dài hơn, có mệnh đề phụ
   - Ít giải thích chi tiết hơn, tập trung vào thực hành`,

    Hard: `
   - Từ vựng nâng cao, học thuật
   - Ngữ pháp phức tạp (đảo ngữ, rút gọn)
   - Câu phức tạp, nhiều mệnh đề
   - Yêu cầu tư duy phản biện cao`,
  };

  return guides[level] || guides.Intermediate;
}
