"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Layers, Loader2, PlayCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

export default function FlashcardsListPage() {
  const router = useRouter();
  const [flashcardSets, setFlashcardSets] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSets = async () => {
    try {
      const response = await axios.get("/api/flashcard-sets");
      if (response.data.success) {
        setFlashcardSets(response.data.data);
      }
    } catch (error) {
      console.error("Lỗi khi tải dữ liệu:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSets();
  }, []);

  // Hàm xử lý Xóa
  const handleDelete = async (e, setId, setTitle) => {
    e.stopPropagation(); // Ngăn không cho click này kích hoạt hành động "Học ngay" của thẻ
    
    if (confirm(`Bạn có chắc chắn muốn xóa bộ "${setTitle}" và toàn bộ từ vựng bên trong không?`)) {
      toast.loading("Đang xóa...");
      try {
        const response = await axios.delete(`/api/flashcard-sets/${setId}`);
        if (response.data.success) {
          toast.dismiss();
          toast.success("Xóa thành công!");
          // Load lại danh sách sau khi xóa
          fetchSets();
        }
      } catch (error) {
        toast.dismiss();
        toast.error("Có lỗi xảy ra khi xóa.");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-12 h-12 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Thư viện Flashcards</h1>
        <p className="text-gray-600">Chọn một bộ từ vựng bên dưới để bắt đầu luyện trí nhớ của bạn!</p>
      </div>

      {flashcardSets.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
          <Layers className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-600">Thư viện trống</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {flashcardSets.map((set) => (
            <div
              key={set.id}
              className="relative bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden group cursor-pointer"
              onClick={() => router.push(`/dashboard/flashcards/${set.id}`)}
            >
              {/* Nút Xóa (CRUD) */}
              <button
                onClick={(e) => handleDelete(e, set.id, set.title)}
                className="absolute top-3 right-3 z-20 p-2 bg-white/20 hover:bg-red-500 rounded-full text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-200"
                title="Xóa bộ này"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="h-32 bg-gradient-to-r from-purple-500 to-indigo-600 p-6 flex items-end relative overflow-hidden">
                <BookOpen className="w-24 h-24 text-white opacity-20 absolute -right-4 -bottom-4 transform group-hover:scale-110 transition-transform" />
                <h3 className="text-xl font-bold text-white relative z-10 line-clamp-2">{set.title}</h3>
              </div>
              
              <div className="p-5">
                <p className="text-gray-600 text-sm line-clamp-2 min-h-[40px] mb-4">
                  {set.description || "Bộ từ vựng tiếng Anh giúp bạn cải thiện trí nhớ."}
                </p>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                  <span className="text-sm font-medium text-purple-600 bg-purple-50 px-3 py-1 rounded-full">Flashcards</span>
                  <button className="flex items-center text-sm font-medium text-gray-700 hover:text-purple-600 transition-colors">
                    Học ngay <PlayCircle className="w-4 h-4 ml-1" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}