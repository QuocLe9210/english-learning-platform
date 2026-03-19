import { SignInButton, UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server"; // Import hàm auth để check trên server
import Link from "next/link";

export default async function Home() {
  // Lấy userId từ Clerk để xem user đã đăng nhập chưa
  const { userId } = await auth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6">
      <div className="text-center max-w-2xl">
        <h1 className="text-4xl md:text-5xl font-extrabold text-blue-600 mb-6">
          Hệ Thống Luyện Thi & Flashcards
        </h1>
        <p className="text-lg text-slate-600 mb-8">
          Học từ vựng thông minh, luyện bộ đề thực tế và nâng cao điểm số của
          bạn mỗi ngày. Đăng nhập để lưu tiến độ học tập!
        </p>

        {/* CÂU LỆNH IF-ELSE: Nếu chưa có userId thì hiện nút Đăng nhập */}
        {!userId ? (
          <SignInButton mode="modal">
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-bold text-lg shadow-lg transition-all hover:scale-105">
              Đăng nhập bằng Google
            </button>
          </SignInButton>
        ) : (
          /* Nếu đã có userId thì hiện thông tin tài khoản */
          <div className="flex flex-col items-center gap-6">
            <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-full shadow-sm border">
              <span className="font-medium text-slate-700">
                Tài khoản của bạn:
              </span>
              <UserButton afterSignOutUrl="/" />
            </div>

            <Link
              href="/dashboard"
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-xl font-bold text-lg shadow-lg transition-all hover:scale-105"
            >
              Vào Không Gian Học Tập 🚀
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
