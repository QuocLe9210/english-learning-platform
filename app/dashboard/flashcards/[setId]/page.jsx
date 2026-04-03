"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, ChevronLeft, ChevronRight, RotateCw } from "lucide-react";

export default function FlashcardStudyPage({ params }) {
  const router = useRouter();
  const [setId, setSetId] = useState(null);
  const [flashcards, setFlashcards] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Trạng thái thẻ bài
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Unpack params trong Next.js 15
  useEffect(() => {
    async function unwrapParams() {
      const resolvedParams = await params;
      setSetId(resolvedParams.setId);
    }
    unwrapParams();
  }, [params]);

  useEffect(() => {
    if (!setId) return;

    const fetchCards = async () => {
      try {
        const response = await axios.get(`/api/flashcards/${setId}`);
        if (response.data.success) {
          setFlashcards(response.data.data);
        }
      } catch (error) {
        console.error("Lỗi khi tải Flashcards:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCards();
  }, [setId]);

  // Đổi thẻ bài tiếp theo
  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % flashcards.length);
    }, 150); // Đợi lật úp lại rồi mới đổi chữ
  };

  // Quay lại thẻ bài trước
  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    }, 150);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 animate-spin text-purple-600 mb-4" />
        <p className="text-gray-500">Đang tải bộ thẻ từ...</p>
      </div>
    );
  }

  if (flashcards.length === 0) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-center mt-20">
        <h2 className="text-2xl font-bold text-gray-700">Bộ từ vựng này trống!</h2>
        <button onClick={() => router.back()} className="mt-4 text-purple-600 hover:underline">
          Quay lại danh sách
        </button>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];

  return (
    <div className="p-6 max-w-4xl mx-auto min-h-screen">
      {/* Nút quay lại */}
      <button 
        onClick={() => router.back()}
        className="flex items-center text-gray-600 hover:text-purple-600 mb-8 transition-colors"
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Quay lại thư viện
      </button>

      {/* Tiến độ */}
      <div className="mb-6 flex justify-between items-center text-gray-500 font-medium">
        <span>Đang học: {currentIndex + 1} / {flashcards.length}</span>
        <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm">
          Độ khó: {currentCard.difficulty === "easy" ? "Dễ" : currentCard.difficulty === "hard" ? "Khó" : "Trung bình"}
        </span>
      </div>

      {/* Vùng lật thẻ bài */}
      <div 
        className="relative w-full h-96 cursor-pointer group"
        style={{ perspective: "1000px" }}
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div 
          className="absolute w-full h-full transition-all duration-500"
          style={{ 
            transformStyle: "preserve-3d",
            transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)"
          }}
        >
          {/* MẶT TRƯỚC (Tiếng Anh) */}
          <div 
            className="absolute w-full h-full bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-col items-center justify-center p-8"
            style={{ backfaceVisibility: "hidden" }}
          >
            <h2 className="text-5xl font-bold text-gray-800 text-center">{currentCard.front}</h2>
            <p className="text-gray-400 mt-8 flex items-center">
              <RotateCw className="w-4 h-4 mr-2" /> Chạm để xem nghĩa
            </p>
          </div>

          {/* MẶT SAU (Tiếng Việt) */}
          <div 
            className="absolute w-full h-full bg-gradient-to-br from-purple-600 to-indigo-600 text-white rounded-2xl shadow-lg flex flex-col items-center justify-center p-8"
            style={{ 
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)"
            }}
          >
            <h2 className="text-4xl font-semibold text-center leading-relaxed">{currentCard.back}</h2>
          </div>
        </div>
      </div>

      {/* Nút điều hướng */}
      <div className="flex justify-center items-center mt-10 space-x-8">
        <button 
          onClick={handlePrev}
          className="p-4 rounded-full bg-white shadow-md hover:bg-gray-50 border border-gray-200 transition-all text-gray-600 hover:text-purple-600"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <button 
          onClick={handleNext}
          className="p-4 rounded-full bg-purple-600 shadow-md hover:bg-purple-700 transition-all text-white"
        >
          <ChevronRight className="w-8 h-8" />
        </button>
      </div>
    </div>
  );
}