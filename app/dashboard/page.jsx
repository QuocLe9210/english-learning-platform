"use client";

import { useEffect, useState, Suspense, useContext } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { FileText, Clock, HelpCircle, Loader2, BookOpen, PlayCircle, Layers, Trash2, Edit } from "lucide-react";
import { CourseCountContext } from "../_context/CourseCountContext";
import axios from "axios";
import { toast } from "sonner";

function DashboardContent() {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  // PHÂN QUYỀN ADMIN
  const ADMIN_EMAIL = "leanhquoc9210@gmail.com"; 
  const isAdmin = user?.primaryEmailAddress?.emailAddress === ADMIN_EMAIL;

  const [exams, setExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [flashcardSets, setFlashcardSets] = useState([]);
  const [loadingFlashcards, setLoadingFlashcards] = useState(true);
  const { setTotalCourses } = useContext(CourseCountContext);

  useEffect(() => {
    if (isLoaded && user) {
      fetchExams();
      fetchFlashcardSets();
    }
  }, [isLoaded, user]);

  const fetchExams = async () => {
    try {
      const response = await fetch("/api/exams");
      const data = await response.json();
      if (data.success) setExams(data.data || []);
    } catch (err) { console.error(err); } 
    finally { setLoadingExams(false); }
  };

  const fetchFlashcardSets = async () => {
    try {
      const response = await axios.get("/api/flashcard-sets");
      if (response.data.success) {
        setFlashcardSets(response.data.data || []);
        setTotalCourses((response.data.data || []).length); 
      }
    } catch (error) { console.error(error); } 
    finally { setLoadingFlashcards(false); }
  };

  // --- CRUD CHO ĐỀ THI ---
  const handleDeleteExam = async (e, examId, title) => {
    e.stopPropagation();
    if (confirm(`Xóa đề thi "${title}"?`)) {
      toast.loading("Đang xóa...");
      try {
        const res = await axios.delete(`/api/exams/${examId}`);
        toast.dismiss();
        if (res.data.success) { toast.success("Đã xóa đề thi!"); fetchExams(); }
      } catch (err) { toast.dismiss(); toast.error("Lỗi xóa đề thi."); }
    }
  };

  const handleEditExam = async (e, examId, oldTitle) => {
    e.stopPropagation();
    const newTitle = prompt("Nhập tên mới cho Đề thi:", oldTitle);
    if (newTitle && newTitle !== oldTitle) {
      toast.loading("Đang cập nhật...");
      try {
        const res = await axios.put(`/api/exams/${examId}`, { title: newTitle });
        toast.dismiss();
        if (res.data.success) { toast.success("Cập nhật thành công!"); fetchExams(); }
      } catch (err) { toast.dismiss(); toast.error("Lỗi cập nhật."); }
    }
  };

  // --- CRUD CHO FLASHCARD SETS ---
  const handleDeleteFlashcardSet = async (e, setId, title) => {
    e.stopPropagation();
    if (confirm(`Xóa bộ "${title}"?`)) {
      toast.loading("Đang xóa...");
      try {
        const res = await axios.delete(`/api/flashcard-sets/${setId}`);
        toast.dismiss();
        if (res.data.success) { toast.success("Xóa thành công!"); fetchFlashcardSets(); }
      } catch (err) { toast.dismiss(); toast.error("Lỗi khi xóa."); }
    }
  };

  const handleEditFlashcardSet = async (e, setId, oldTitle) => {
    e.stopPropagation();
    const newTitle = prompt("Nhập tên mới cho Bộ từ vựng:", oldTitle);
    if (newTitle && newTitle !== oldTitle) {
      toast.loading("Đang cập nhật...");
      try {
        const res = await axios.put(`/api/flashcard-sets/${setId}`, { title: newTitle });
        toast.dismiss();
        if (res.data.success) { toast.success("Cập nhật thành công!"); fetchFlashcardSets(); }
      } catch (err) { toast.dismiss(); toast.error("Lỗi cập nhật."); }
    }
  };

  if (!isLoaded || (loadingExams && loadingFlashcards)) return <div className="flex justify-center min-h-[400px] items-center"><Loader2 className="w-12 h-12 animate-spin text-purple-600" /></div>;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-12">
      {/* ================= NGÂN HÀNG ĐỀ THI ================= */}
      <section>
        <div className="flex justify-between items-end mb-6">
          <div><h2 className="text-2xl font-bold text-gray-800 mb-2">Ngân hàng đề thi</h2></div>
          {isAdmin && <button onClick={() => router.push("/dashboard/manage-exams")} className="bg-gray-100 text-gray-700 hover:bg-gray-200 px-4 py-2 rounded-lg text-sm font-medium transition">+ Quản lý đề thi</button>}
        </div>
        {exams.length === 0 ? (
          <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <h3 className="text-lg font-medium text-gray-600">Chưa có đề thi nào</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.map((exam) => (
              <ExamCard 
                key={exam.id} exam={exam} 
                onClick={() => router.push(`/exam/${exam.id}`)}
                isAdmin={isAdmin}
                onEdit={(e) => handleEditExam(e, exam.id, exam.title)}
                onDelete={(e) => handleDeleteExam(e, exam.id, exam.title)}
              />
            ))}
          </div>
        )}
      </section>

      {/* ================= THƯ VIỆN FLASHCARDS ================= */}
      <section>
        <div className="flex justify-between items-end mb-6">
          <div><h2 className="text-2xl font-bold text-gray-800 mb-2">Thư viện Flashcards</h2></div>
          {isAdmin && <button onClick={() => router.push("/dashboard/manage-exams")} className="bg-purple-100 text-purple-700 hover:bg-purple-200 px-4 py-2 rounded-lg text-sm font-medium transition">+ Import Flashcards</button>}
        </div>
        {flashcardSets.length === 0 ? (
          <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <h3 className="text-lg font-medium text-gray-600">Thư viện trống</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {flashcardSets.map((set) => (
              <div key={set.id} className="relative bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden group cursor-pointer" onClick={() => router.push(`/dashboard/flashcards/${set.id}`)}>
                
                {/* NÚT SỬA VÀ XÓA BỘ FLASHCARD (CHỈ ADMIN) */}
                {isAdmin && (
                  <div className="absolute top-3 right-3 z-20 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200">
                    <button onClick={(e) => handleEditFlashcardSet(e, set.id, set.title)} className="p-2 bg-white/20 hover:bg-blue-500 rounded-full text-white backdrop-blur-sm" title="Sửa tên">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={(e) => handleDeleteFlashcardSet(e, set.id, set.title)} className="p-2 bg-white/20 hover:bg-red-500 rounded-full text-white backdrop-blur-sm" title="Xóa bộ">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="h-32 bg-gradient-to-r from-purple-500 to-indigo-600 p-6 flex items-end relative overflow-hidden">
                  <BookOpen className="w-24 h-24 text-white opacity-20 absolute -right-4 -bottom-4 transform group-hover:scale-110 transition-transform" />
                  <h3 className="text-xl font-bold text-white relative z-10 line-clamp-2">{set.title}</h3>
                </div>
                <div className="p-5">
                  <p className="text-gray-600 text-sm line-clamp-2 min-h-[40px] mb-4">{set.description || "Bộ từ vựng tiếng Anh giúp bạn cải thiện trí nhớ."}</p>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                    <span className="text-sm font-medium text-purple-600 bg-purple-50 px-3 py-1 rounded-full">Flashcards</span>
                    <div className="flex gap-3 items-center">
                      {isAdmin && <button onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/manage-exams/flashcard-detail/${set.id}`); }} className="text-xs font-medium text-gray-400 hover:text-purple-600 transition">Sửa từ chi tiết</button>}
                      <button className="flex items-center text-sm font-medium text-gray-700 hover:text-purple-600 transition-colors">Học ngay <PlayCircle className="w-4 h-4 ml-1" /></button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// COMPONENT THẺ ĐỀ THI
function ExamCard({ exam, onClick, isAdmin, onEdit, onDelete }) {
  return (
    <div onClick={onClick} className="relative bg-white rounded-xl shadow-md hover:shadow-2xl transition-all duration-300 cursor-pointer border border-gray-100 overflow-hidden group">
      
      {/* NÚT SỬA VÀ XÓA ĐỀ THI (CHỈ ADMIN) */}
      {isAdmin && (
        <div className="absolute top-3 right-3 z-20 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200">
          <button onClick={onEdit} className="p-2 bg-white/20 hover:bg-blue-500 rounded-full text-white backdrop-blur-sm" title="Sửa tên đề">
            <Edit className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="p-2 bg-white/20 hover:bg-red-500 rounded-full text-white backdrop-blur-sm" title="Xóa đề">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-600 p-6 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')]"></div>
        </div>
        <div className="relative z-10">
          <h3 className="text-xl font-bold mb-3 line-clamp-2 pr-16 group-hover:scale-105 transition-transform">{exam.title}</h3>
          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium border bg-green-100 text-green-800 border-green-200">✓ Có sẵn</span>
        </div>
      </div>
      <div className="p-6">
        <p className="text-gray-600 text-sm mb-4 line-clamp-2 min-h-[40px]">{exam.description || "Chưa có mô tả cho đề thi này."}</p>
        <div className="space-y-3">
          <div className="flex items-center text-sm text-gray-600"><Clock className="w-4 h-4 mr-2 flex-shrink-0 text-blue-600" /><span>Thời gian: {exam.duration} phút</span></div>
          <div className="flex items-center text-sm text-gray-600"><HelpCircle className="w-4 h-4 mr-2 flex-shrink-0 text-blue-600" /><span>Tổng số: {exam.totalQuestions} câu hỏi</span></div>
        </div>
      </div>
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
        <span className="text-xs text-gray-500">Thi thử</span>
        <button className="text-blue-600 hover:text-blue-700 text-sm font-medium transition">Làm bài ngay →</button>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="w-12 h-12 animate-spin text-purple-600" /></div>}>
      <DashboardContent />
    </Suspense>
  );
}