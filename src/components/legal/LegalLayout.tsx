import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { goBackOrFallback, navigateTo, type AppRoute } from '../../utils/router';

interface LegalLayoutProps {
  currentRoute: '/privacy' | '/terms';
  title: string;
  subtitle: string;
  effectiveDate: string;
  children: React.ReactNode;
}

export const LegalLayout: React.FC<LegalLayoutProps> = ({
  currentRoute,
  title,
  subtitle,
  effectiveDate,
  children,
}) => {
  const { locale, setLocale, cloudSync } = useReadyBy();
  const isVi = locale === 'vi';

  const fallbackRoute: AppRoute =
    cloudSync.authMode === 'unauthenticated' ? '/login' : '/';

  const otherRoute: '/privacy' | '/terms' =
    currentRoute === '/privacy' ? '/terms' : '/privacy';

  return (
    <div className="min-h-dvh w-full flex justify-center sm:py-6 sm:px-4">
      <div className="relative flex min-h-dvh sm:min-h-[820px] w-full max-w-[680px] flex-col bg-[#FAF9F6] sm:rounded-[32px] sm:border sm:border-[#E7E4DC] sm:shadow-[0_24px_60px_-24px_rgba(30,36,33,0.14)] overflow-x-clip">
        {/* Sticky Public Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#ECEAE3]/90 bg-[#FAF9F6]/95 px-4 sm:px-6 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              id="legal-back-btn"
              type="button"
              onClick={() => goBackOrFallback(fallbackRoute)}
              aria-label={isVi ? 'Quay lại' : 'Go back'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5E2D9] bg-white text-[#1E2421] hover:bg-[#F3F1EA] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo(fallbackRoute)}
              className="flex items-center rounded-lg cursor-pointer"
              aria-label="ReadyBy"
            >
              <img
                src="/readyby-wordmark.png"
                alt="ReadyBy"
                className="h-7 w-auto max-w-[140px] object-contain"
              />
            </button>
          </div>

          {/* Instant VI / EN Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="flex shrink-0 items-center rounded-full border border-[#E5E2D9] bg-white p-0.5 shadow-2xs"
          >
            <button
              id="legal-lang-vi"
              type="button"
              onClick={() => setLocale('vi')}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                isVi ? 'bg-[#2F7D63] text-white shadow-xs' : 'text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              VI
            </button>
            <button
              id="legal-lang-en"
              type="button"
              onClick={() => setLocale('en')}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                !isVi ? 'bg-[#2F7D63] text-white shadow-xs' : 'text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* Readable Legal Content */}
        <main className="flex-1 px-4 sm:px-6 pt-5 pb-10 space-y-4 animate-fade-up">
          <div className="rounded-[24px] border border-[#2F7D63]/18 bg-gradient-to-br from-white via-white to-[#EFF7F3] p-5 shadow-2xs">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1E2421]">
              {title}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-[#5F6B66] leading-relaxed">
              {subtitle}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5ECE8] px-3 py-1 text-[11px] font-semibold text-[#225E4A]">
              <span>{effectiveDate}</span>
            </div>
          </div>

          <div className="space-y-3.5">{children}</div>

          {/* Footer Navigation */}
          <footer className="pt-4 border-t border-[#ECEAE3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5F6B66]">
            <a
              href={otherRoute}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(otherRoute);
              }}
              className="font-semibold text-[#2F7D63] hover:underline"
            >
              {otherRoute === '/terms'
                ? isVi
                  ? 'Xem Điều khoản sử dụng →'
                  : 'Read Terms of Use →'
                : isVi
                  ? 'Xem Chính sách bảo mật →'
                  : 'Read Privacy Policy →'}
            </a>
            <a
              href="mailto:nangcaosg@gmail.com"
              className="font-medium text-[#5F6B66] hover:text-[#2F7D63] underline underline-offset-2"
            >
              nangcaosg@gmail.com
            </a>
          </footer>
        </main>
      </div>
    </div>
  );
};
