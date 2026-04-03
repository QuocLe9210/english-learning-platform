"use client";

import React, { useState, useEffect } from "react";
import {
  Layers,
  Database,
  BookOpen,
  Edit,
  Trash2,
  Loader2,
  Github,
  Search,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

export default function ManageDataPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  // BẢO MẬT: CHỈ ADMIN MỚI VÀO ĐƯỢC
  const ADMIN_EMAIL = "leanhquoc9210@gmail.com";

  const [activeTab, setActiveTab] = useState("topics");
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState([]);

  useEffect(() => {
    if (isLoaded && user) {
      if (user.primaryEmailAddress?.emailAddress !== ADMIN_EMAIL) {
        toast.error("Bạn không có quyền truy cập trang này!");
        router.push("/dashboard");
      } else {
        fetchTopics();
      }
    }
  }, [isLoaded, user, router]);

  const fetchTopics = async () => {
    try {
      const res = await axios.get("/api/topics");
      if (res.data.success) setTopics(res.data.data);
    } catch (error) {
      console.error("Lỗi fetch topics");
    }
  };

  // ================= 1. DICTIONARY API (TRA TỪ TỰ ĐỘNG) =================
  const [lookupWord, setLookupWord] = useState("");
  const handleDictionaryLookup = async (e) => {
    e.preventDefault();
    if (!lookupWord) return toast.error("Vui lòng nhập từ tiếng Anh cần tra!");

    toast.loading("Đang gọi API Từ điển Quốc tế...");
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${lookupWord}`,
      );
      const data = await res.json();

      if (data && data.length > 0) {
        toast.dismiss();
        const definition = data[0].meanings[0].definitions[0].definition;
        toast.success(`Tìm thấy! Nghĩa là: ${definition.substring(0, 50)}...`);
        alert(
          `🎯 Từ vựng: ${lookupWord}\n📚 Nghĩa (Tiếng Anh): ${definition}\n\n(Bạn có thể copy đoạn này để nhập vào Database)`,
        );
        setLookupWord("");
      } else {
        toast.dismiss();
        toast.error("Không tìm thấy từ này trong từ điển!");
      }
    } catch (err) {
      toast.dismiss();
      toast.error("Lỗi kết nối từ điển API!");
    }
  };

  // ================= 2. QUẢN LÝ CÂU HỎI TOEIC THẬT =================
  const handleToeicFileUpload = async () => {
    const topicId = document.getElementById("toeicTopicSelect").value;
    const fileInput = document.getElementById("toeicFile");
    if (!topicId || !fileInput.files[0])
      return toast.error("Vui lòng chọn Chủ đề và File JSON đề thi!");

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const jsonData = JSON.parse(e.target.result);
        toast.loading("Đang đưa đề TOEIC thật vào DB...");
        const res = await axios.post("/api/import-questions", {
          topicId,
          questionsData: jsonData,
        });
        toast.dismiss();
        if (res.data.success) {
          toast.success(res.data.message);
          fileInput.value = "";
        }
      } catch (err) {
        toast.dismiss();
        toast.error("File JSON lỗi định dạng!");
      }
    };
    reader.readAsText(fileInput.files[0]);
  };

  const [toeicGithubUrl, setToeicGithubUrl] = useState("");
  const handleToeicGithubPull = async () => {
    const topicId = document.getElementById("toeicTopicSelect").value;
    if (!topicId || !toeicGithubUrl)
      return toast.error("Vui lòng chọn Chủ đề và dán link Github!");

    toast.loading("Đang cào dữ liệu từ máy chủ Github...");
    try {
      const res = await fetch(toeicGithubUrl);
      const jsonData = await res.json();
      const response = await axios.post("/api/import-questions", {
        topicId,
        questionsData: jsonData,
      });
      toast.dismiss();
      if (response.data.success) {
        toast.success(
          `Đã kéo thành công ${jsonData.length} câu hỏi TOEIC thật!`,
        );
        setToeicGithubUrl("");
      }
    } catch (err) {
      toast.dismiss();
      toast.error("Lỗi kéo dữ liệu! Đảm bảo link là RAW JSON hợp lệ.");
    }
  };

  // ================= 3. IMPORT FLASHCARDS TỪ FILE JSON CỤC BỘ =================
  const [flashcardSetTitle, setFlashcardSetTitle] = useState("");

  const handleFlashcardFileUpload = async () => {
    const fileInput = document.getElementById("flashcardFile");
    if (!flashcardSetTitle || !fileInput.files[0]) {
      return toast.error("Vui lòng nhập Tên bộ từ vựng và chọn File JSON!");
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const jsonData = JSON.parse(e.target.result);
        toast.loading("Đang Import Flashcards vào cơ sở dữ liệu...");
        const res = await axios.post("/api/import-flashcards", {
          setTitle: flashcardSetTitle,
          flashcardsData: jsonData,
        });
        toast.dismiss();
        if (res.data.success) {
          toast.success(`Đã thêm thành công ${jsonData.length} từ vựng!`);
          setFlashcardSetTitle("");
          fileInput.value = "";
        }
      } catch (err) {
        toast.dismiss();
        toast.error("File JSON bị lỗi định dạng!");
      }
    };
    reader.readAsText(fileInput.files[0]);
  };

  // ================= CÁC HÀM TẠO CHỦ ĐỀ & RANDOM ĐỀ THI =================
  const [topicName, setTopicName] = useState("");
  const handleCreateTopic = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/topics", { name: topicName });
      if (res.data.success) {
        toast.success("Tạo Chủ đề thành công!");
        setTopicName("");
        fetchTopics();
      }
    } catch (error) {
      toast.error("Lỗi tạo chủ đề");
    }
  };

  const [examTitle, setExamTitle] = useState("");
  const [examDuration, setExamDuration] = useState("60");
  const [examNumQs, setExamNumQs] = useState("20");

  const handleGenerateExam = async (e) => {
    e.preventDefault();
    setLoading(true);
    toast.loading("Đang bốc câu hỏi TOEIC...");
    try {
      const res = await axios.post("/api/generate-exam", {
        title: examTitle,
        duration: examDuration,
        numQuestions: examNumQs,
      });
      toast.dismiss();
      if (res.data.success) {
        toast.success(res.data.message);
        setExamTitle("");
      }
    } catch (error) {
      toast.dismiss();
      toast.error("Lỗi tạo đề");
    } finally {
      setLoading(false);
    }
  };

  if (
    !isLoaded ||
    !user ||
    user.primaryEmailAddress?.emailAddress !== ADMIN_EMAIL
  )
    return (
      <div className="min-h-screen flex items-center justify-center">
        Đang kiểm tra quyền...
      </div>
    );

  return (
    <div className="p-6 max-w-7xl mx-auto min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          Quản trị Hệ thống TOEIC
        </h1>
        <p className="text-gray-600">
          Trang quản trị cho phép Import đề TOEIC thật từ file JSON hoặc cào
          trực tiếp từ Github.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* SIDEBAR */}
        <div className="w-full md:w-64 bg-white rounded-xl shadow-sm border border-gray-100 p-4 h-fit">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab("topics")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === "topics" ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              <Layers className="w-5 h-5" /> 1. Quản lý Chủ đề
            </button>
            <button
              onClick={() => setActiveTab("questions")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === "questions" ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              <Database className="w-5 h-5" /> 2. Ngân hàng Đề Thi
            </button>
            <button
              onClick={() => setActiveTab("flashcards")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === "flashcards" ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              <BookOpen className="w-5 h-5" /> 3. Quản lý Flashcards
            </button>
          </nav>
        </div>

        {/* NỘI DUNG TABS */}
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          {/* TAB 1 */}
          {activeTab === "topics" && (
            <div>
              <h2 className="text-xl font-bold mb-4">
                Tạo Chủ đề (VD: ETS 2022, ETS 2023)
              </h2>
              <form
                onSubmit={handleCreateTopic}
                className="max-w-md flex gap-2"
              >
                <input
                  type="text"
                  required
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                  placeholder="Nhập tên chủ đề..."
                  className="flex-1 border rounded-md px-4 py-2"
                />
                <button
                  type="submit"
                  className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
                >
                  Thêm
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: CÂU HỎI TOEIC THẬT */}
          {activeTab === "questions" && (
            <div className="flex flex-col gap-8">
              <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                <div className="flex items-center gap-3 mb-4">
                  <Database className="w-6 h-6 text-blue-600" />
                  <h2 className="text-lg font-bold text-blue-800">
                    1. Nhập Đề TOEIC Thật (Từ File JSON)
                  </h2>
                </div>
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-blue-800">
                      Chọn Chủ đề lưu trữ:
                    </label>
                    <select
                      id="toeicTopicSelect"
                      className="w-full border rounded-md px-4 py-2 bg-white"
                    >
                      <option value="">-- Chọn Chủ đề --</option>
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-4">
                    <input
                      type="file"
                      id="toeicFile"
                      accept=".json"
                      className="flex-1 border rounded-md px-4 py-2 bg-white"
                    />
                    <button
                      onClick={handleToeicFileUpload}
                      className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 font-medium"
                    >
                      Đẩy vào DB cục bộ
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                <div className="flex items-center gap-3 mb-4">
                  <Github className="w-6 h-6 text-gray-800" />
                  <h2 className="text-lg font-bold text-gray-800">
                    2. Cào Đề TOEIC từ GitHub (Auto-Seed)
                  </h2>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Nếu bạn lưu đề trên Github, dán link RAW vào đây để máy chủ tự
                  động móc về.
                </p>
                <div className="flex gap-4">
                  <input
                    type="text"
                    value={toeicGithubUrl}
                    onChange={(e) => setToeicGithubUrl(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/.../toeic.json"
                    className="flex-1 border rounded-md px-4 py-2 bg-white"
                  />
                  <button
                    onClick={handleToeicGithubPull}
                    className="bg-gray-800 text-white px-6 py-2 rounded-md hover:bg-gray-900 font-medium"
                  >
                    Đồng bộ tự động
                  </button>
                </div>
              </div>

              <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
                <h2 className="text-lg font-bold mb-4 text-purple-700">
                  3. Tạo Đề Thi (Từ Kho Câu hỏi)
                </h2>
                <form
                  onSubmit={handleGenerateExam}
                  className="flex flex-col gap-4"
                >
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Tên Đề Thi Mới
                    </label>
                    <input
                      type="text"
                      required
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      placeholder="VD: Đề Thi Thử ETS 2022"
                      className="w-full border rounded-md px-4 py-2"
                    />
                  </div>
                  <div className="flex gap-4 items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">
                        Thời gian (phút)
                      </label>
                      <input
                        type="number"
                        required
                        value={examDuration}
                        onChange={(e) => setExamDuration(e.target.value)}
                        className="w-full border rounded-md px-4 py-2"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">
                        Số lượng câu
                      </label>
                      <input
                        type="number"
                        required
                        value={examNumQs}
                        onChange={(e) => setExamNumQs(e.target.value)}
                        className="w-full border rounded-md px-4 py-2"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-purple-600 text-white px-6 py-2 rounded-md hover:bg-purple-700"
                    >
                      Tạo Đề Thi Trắc Nghiệm
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: FLASHCARDS */}
          {activeTab === "flashcards" && (
            <div className="flex flex-col gap-8">
              <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                <div className="flex items-center gap-3 mb-4">
                  <Search className="w-6 h-6 text-green-600" />
                  <h2 className="text-lg font-bold text-green-800">
                    Tra từ điển tự động (Dictionary API)
                  </h2>
                </div>
                <form onSubmit={handleDictionaryLookup} className="flex gap-4">
                  <input
                    type="text"
                    value={lookupWord}
                    onChange={(e) => setLookupWord(e.target.value)}
                    placeholder="Nhập từ tiếng Anh (VD: accommodate)..."
                    className="flex-1 border rounded-md px-4 py-2"
                  />
                  <button
                    type="submit"
                    className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700"
                  >
                    Tra & Lấy Nghĩa
                  </button>
                </form>
              </div>

              {/* KHỐI TẢI FILE FLASHCARD TỪ MÁY TÍNH */}
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                <div className="flex items-center gap-3 mb-4">
                  <Upload className="w-6 h-6 text-gray-800" />
                  <h2 className="text-lg font-bold text-gray-800">
                    Import Flashcards từ File JSON
                  </h2>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Tải lên file JSON chứa danh sách từ vựng TOEIC / IELTS của
                  bạn. (Định dạng {`[{"front": "...", "back": "..."}]`})
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Tên Bộ Từ Vựng mới
                    </label>
                    <input
                      type="text"
                      value={flashcardSetTitle}
                      onChange={(e) => setFlashcardSetTitle(e.target.value)}
                      placeholder="VD: 100 Từ vựng TOEIC Phần 1"
                      className="w-full border rounded-md px-4 py-2 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Chọn File Dữ liệu (.json)
                    </label>
                    <input
                      type="file"
                      id="flashcardFile"
                      accept=".json"
                      className="w-full border rounded-md px-4 py-2 bg-white"
                    />
                  </div>
                  <button
                    onClick={handleFlashcardFileUpload}
                    className="w-full bg-purple-600 text-white py-2 rounded-md hover:bg-purple-700 font-medium transition"
                  >
                    Tiến hành Import Hàng loạt
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
