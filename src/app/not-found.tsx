import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-[100svh] items-center justify-center px-5">
      <div className="liquid-glass specular-rim w-full max-w-md rounded-[24px] p-8 text-center">
        <p className="font-mono text-xs tracking-[0.2em] text-skyaccent-soft">HTTP 404</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink-primary">
          Không tìm thấy trang
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Đường dẫn này không tồn tại hoặc đã được di chuyển trong hệ sinh thái.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-skyaccent px-5 text-sm font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft"
        >
          Quay về trang chủ
        </Link>
      </div>
    </main>
  );
}
