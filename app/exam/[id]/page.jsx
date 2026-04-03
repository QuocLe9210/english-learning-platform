"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, Clock, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

export default function TakeExamPage({ params }) {
  const router = useRouter();
  const [examId, setExamId] = useState(null);
  const [examData, setExamData] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  // State cho quá trình làm bài
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // Lưu đáp án người dùng chọn { id_câu_hỏi: "A" }
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    async function unwrapParams() {
      const resolvedParams = await params;
      setExamId(resolvedParams.id);
    }
    unwrapParams();
  }, [params]);

  useEffect(() => {
    if (!examId) return;
    const fetchExamData = async () => {
      try {
        const res = await axios.get(`/api/exams/${examId}`);
        if (res.data.success) {
          setExamData(res.data.data.exam);
          setQuestions(res.data.data.questions);
        }
      } catch (error) {
        toast.error("Không tải được đề thi");
      } finally {
        setLoading(false);
      }
    };
    fetchExamData();
  }, [examId]);

  // Xử lý khi người dùng chọn 1 đáp án
  const handleSelectOption = (questionId, optionKey) => {
    if (isSubmitted) return; // Nộp rồi thì không cho chọn lại
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  // Nộp bài
  const handleSubmit = () => {
    if (Object.keys(answers).length < questions.length) {
      if (!confirm("Bạn chưa làm hết các câu hỏi. Vẫn muốn nộp bài?")) return;
    }
    
    // Chấm điểm
    let currentScore = 0;
    questions.forEach((q) => {
      if (answers[q.id] === q.correctAnswer) {
        currentScore += 1;
      }
    });

    setScore(currentScore);
    setIsSubmitted(true);
    toast.success("Nộp bài thành công!");
    setCurrentQIndex(0); // Quay về câu 1 để xem lại từ đầu
  };

  if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="w-12 h-12 animate-spin text-blue-600" /></div>;
  if (!examData) return <div className="text-center mt-20">Không tìm thấy đề thi.</div>;

  const currentQuestion = questions[currentQIndex];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        
        {/* THANH ĐIỀU HƯỚNG & THÔNG TIN ĐỀ THI */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex justify-between items-center border border-gray-100">
          <button onClick={() => router.back()} className="flex items-center text-gray-600 hover:text-blue-600 font-medium transition-colors">
            <ArrowLeft className="w-5 h-5 mr-2" /> Thoát
          </button>
          <div className="text-center">
            <h1 className="text-xl font-bold text-gray-800">{examData.title}</h1>
            <p className="text-sm text-gray-500 flex items-center justify-center mt-1">
              <Clock className="w-4 h-4 mr-1" /> {examData.duration} phút
            </p>
          </div>
          <div className="w-24">
            {/* Cân bằng layout 2 bên */}
          </div>
        </div>

        {/* KẾT QUẢ (Chỉ hiện khi đã nộp bài) */}
        {isSubmitted && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6 text-center animate-in fade-in zoom-in duration-500">
            <h2 className="text-2xl font-bold text-blue-800">Kết quả bài làm</h2>
            <div className="text-5xl font-black text-blue-600 my-4">
              {score} / {questions.length}
            </div>
            <p className="text-blue-600 font-medium">Bạn có thể xem lại đáp án và giải thích ở bên dưới.</p>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-6">
          {/* VÙNG HIỂN THỊ CÂU HỎI */}
          <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 p-8">
            <div className="flex justify-between items-center mb-6">
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                Câu hỏi {currentQIndex + 1} / {questions.length}
              </span>
              <span className="text-gray-400 text-sm">Độ khó: {currentQuestion.difficulty}</span>
            </div>

            <h3 className="text-lg font-medium text-gray-800 mb-8 leading-relaxed">
              {currentQuestion.content}
            </h3>

            {/* Các tùy chọn đáp án */}
            <div className="space-y-3">
              {["A", "B", "C", "D"].map((key) => {
                const isSelected = answers[currentQuestion.id] === key;
                const isCorrect = currentQuestion.correctAnswer === key;
                
                // Logic đổi màu hiển thị sau khi nộp bài
                let optionStyle = "border-gray-200 hover:border-blue-500 hover:bg-blue-50 text-gray-700";
                
                if (isSelected && !isSubmitted) {
                  optionStyle = "border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-200";
                } else if (isSubmitted) {
                  if (isCorrect) {
                    optionStyle = "border-green-500 bg-green-50 text-green-800"; // Đáp án đúng tô xanh
                  } else if (isSelected && !isCorrect) {
                    optionStyle = "border-red-500 bg-red-50 text-red-800"; // Chọn sai tô đỏ
                  } else {
                    optionStyle = "border-gray-200 text-gray-400 opacity-50"; // Các đáp án khác mờ đi
                  }
                }

                return (
                  <button
                    key={key}
                    onClick={() => handleSelectOption(currentQuestion.id, key)}
                    disabled={isSubmitted}
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all flex items-center ${optionStyle}`}
                  >
                    <span className="font-bold w-8">{key}.</span> 
                    <span>{currentQuestion[`option${key}`]}</span>
                    
                    {/* Icon đúng sai sau khi nộp */}
                    {isSubmitted && isCorrect && <CheckCircle2 className="w-5 h-5 ml-auto text-green-600" />}
                    {isSubmitted && isSelected && !isCorrect && <XCircle className="w-5 h-5 ml-auto text-red-600" />}
                  </button>
                );
              })}
            </div>

            {/* Hiển thị Giải thích (Chỉ khi đã nộp bài) */}
            {isSubmitted && currentQuestion.explanation && (
              <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm font-bold text-yellow-800 mb-1">💡 Giải thích:</p>
                <p className="text-yellow-900 text-sm leading-relaxed">{currentQuestion.explanation}</p>
              </div>
            )}

            {/* Nút Điều hướng Pre/Next */}
            <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
              <button
                onClick={() => setCurrentQIndex(prev => Math.max(0, prev - 1))}
                disabled={currentQIndex === 0}
                className="px-6 py-2 rounded-lg font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
              >
                Câu trước
              </button>
              
              {currentQIndex < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentQIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  className="px-6 py-2 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700"
                >
                  Câu tiếp theo
                </button>
              ) : (
                !isSubmitted && (
                  <button
                    onClick={handleSubmit}
                    className="px-8 py-2 rounded-lg font-bold text-white bg-green-600 hover:bg-green-700 animate-pulse"
                  >
                    Nộp Bài
                  </button>
                )
              )}
            </div>
          </div>

          {/* VÙNG MAP CÂU HỎI (Sidebar Bảng câu hỏi) */}
          <div className="w-full md:w-64 bg-white rounded-xl shadow-sm border border-gray-100 p-4 h-fit">
            <h3 className="font-bold text-gray-700 mb-4 border-b pb-2">Danh sách câu hỏi</h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = !!answers[q.id];
                const isActive = idx === currentQIndex;
                
                let btnStyle = "bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200";
                
                if (isActive) {
                  btnStyle = "bg-blue-100 text-blue-800 border-2 border-blue-500 font-bold";
                } else if (isAnswered && !isSubmitted) {
                  btnStyle = "bg-blue-600 text-white border border-blue-700";
                } else if (isSubmitted) {
                  const isCorrect = answers[q.id] === q.correctAnswer;
                  btnStyle = isCorrect ? "bg-green-500 text-white" : "bg-red-500 text-white";
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentQIndex(idx)}
                    className={`h-10 w-10 rounded-lg text-sm transition-all ${btnStyle}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            
            {!isSubmitted && (
              <button 
                onClick={handleSubmit}
                className="w-full mt-6 bg-green-600 text-white py-2 rounded-lg font-bold hover:bg-green-700 transition"
              >
                Nộp Bài Ngay
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}