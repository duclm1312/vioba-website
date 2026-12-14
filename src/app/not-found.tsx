import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-vioba-coral">404</p>
      <h1 className="mt-2 text-3xl font-bold text-vioba-purple">
        Không tìm thấy trang / Page not found
      </h1>
      <p className="mt-3 text-base text-vioba-muted">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được chuyển sang địa chỉ mới.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-lg bg-vioba-coral px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
      >
        Về trang chủ / Back to Home
      </Link>
    </main>
  );
}
