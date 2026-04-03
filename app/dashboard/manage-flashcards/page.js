"use client";
import React, { useState } from "react";
import axios from "axios";
import { toast } from "sonner"; // Thư viện thông báo bạn đã cài trong package.json

export default function ManageFlashcards() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Gọi API vừa tạo ở Bước 1
      const response = await axios.post("/api/flashcard-sets", {
        title: title,
        description: description,
      });

      if (response.data.success) {
        toast.success("Tạo bộ từ vựng thành công!");
        setTitle(""); // Reset form
        setDescription("");
      }
    } catch (error) {
      toast.error("Có lỗi xảy ra, vui lòng thử lại.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-10">
      <h2 className="text-2xl font-bold mb-6">Quản lý Bộ Flashcards</h2>

      {/* Form tạo Bộ Flashcard */}
      <div className="bg-white p-6 rounded-lg shadow-sm border max-w-xl">
        <h3 className="text-lg font-semibold mb-4">Tạo bộ từ vựng mới</h3>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Tên bộ từ vựng (*)
            </label>
            <input
              type="text"
              required
              placeholder="VD: 600 từ vựng TOEIC..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border rounded-md p-2 outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Mô tả (Không bắt buộc)
            </label>
            <textarea
              placeholder="Mô tả ngắn gọn về bộ từ vựng này..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border rounded-md p-2 outline-none focus:ring-2 focus:ring-primary"
              rows={3}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-purple-600 text-white font-medium py-2 px-4 rounded-md hover:bg-purple-700 disabled:opacity-50 transition-all"
          >
            {loading ? "Đang lưu..." : "Tạo mới"}
          </button>
        </form>
      </div>
    </div>
  );
}
