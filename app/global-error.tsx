"use client";

import "./globals.css";

/**
 * Global error boundary (root layout crash). Renders its own <html>/<body> — Next replaces the
 * root layout here — so it uses the token utilities directly and the Thai `sys.error.*` copy
 * (DESIGN §Error boundary, NFR-8). Layout is still imported so tokens + Tailwind reach this page.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="th" dir="ltr">
      <body className="bg-bg font-ui text-body text-text">
        <main className="mx-auto flex min-h-dvh max-w-prose flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <h1 className="text-h2 text-text">มีปัญหาเล็กน้อย — ข้อมูลของคุณยังอยู่</h1>
          <p className="text-body text-text-muted">ลองโหลดหน้านี้ใหม่ ถ้ายังไม่หาย ให้กลับหน้าหลัก</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-touch items-center rounded-md bg-primary px-4 text-label text-primary-foreground"
            >
              ลองอีกครั้ง
            </button>
            <a href="/" className="inline-flex min-h-touch items-center rounded-md border border-border px-4 text-label text-primary">
              กลับหน้าหลัก
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
