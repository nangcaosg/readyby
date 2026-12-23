import React from 'react';
import { BarChart3, Camera, Home, User } from 'lucide-react';
import { useReadyBy, type ActiveTab } from '../../context/ReadyByContext';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { activeTab, setActiveTab, setCameraOpen, locale, setLocale, t } = useReadyBy();

  const navItems: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.nav.home, icon: <Home className="h-5 w-5" /> },
    { id: 'insights', label: t.nav.insights, icon: <BarChart3 className="h-5 w-5" /> },
    { id: 'profile', label: t.nav.profile, icon: <User className="h-5 w-5" /> },
  ];

  return (
    <div className="min-h-dvh w-full flex justify-center sm:py-5 sm:px-4">
      <div className="relative flex min-h-dvh sm:min-h-[820px] w-full max-w-[440px] flex-col bg-[#FAF9F6] sm:rounded-[32px] sm:border sm:border-[#E7E4DC] sm:shadow-[0_24px_60px_-24px_rgba(30,36,33,0.16)] overflow-x-clip">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#ECEAE3]/90 bg-[#FAF9F6]/90 px-5 py-3 backdrop-blur-md">
          <button
            id="header-brand-home-btn"
            type="button"
            onClick={() => setActiveTab('home')}
            aria-label={t.appName}
            className="flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F7D63]/40 transition-opacity hover:opacity-90 active:opacity-75 cursor-pointer"
          >
            <img
              src="/readyby-wordmark.png"
              alt="ReadyBy"
              className="h-8 w-auto max-w-[165px] object-contain"
            />
          </button>

          {/* Instant Bilingual Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-full border border-[#E5E2D9] bg-white p-0.5 shadow-2xs"
          >
            <button
              id="lang-switch-vi"
              type="button"
              onClick={() => setLocale('vi')}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                locale === 'vi'
                  ? 'bg-[#2F7D63] text-white shadow-xs'
                  : 'text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              VI
            </button>
            <button
              id="lang-switch-en"
              type="button"
              onClick={() => setLocale('en')}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                locale === 'en'
                  ? 'bg-[#2F7D63] text-white shadow-xs'
                  : 'text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* Scrollable Screen Content */}
        <main className="flex-1 px-4 pt-4 pb-28">{children}</main>

        {/* Clean Bottom Navigation with Centered Elevated Camera FAB */}
        <nav
          aria-label="Main navigation"
          className="fixed sm:sticky bottom-0 inset-x-0 z-30 mx-auto w-full max-w-[440px] border-t border-[#ECEAE3] bg-white/95 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md"
        >
          <div className="grid grid-cols-4 items-end gap-1">
            {/* Home */}
            <button
              id="nav-tab-home"
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex flex-col items-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'home'
                  ? 'text-[#2F7D63]'
                  : 'text-[#7C8782] hover:text-[#1E2421]'
              }`}
            >
              {navItems[0].icon}
              <span className="text-[11px] font-semibold">{navItems[0].label}</span>
            </button>

            {/* Centered Prominent Smart Camera Trigger (Spans middle-left & middle-right visually balanced) */}
            <div className="col-span-1 flex flex-col items-center">
              <button
                id="open-smart-camera-btn"
                type="button"
                onClick={() => setCameraOpen(true)}
                aria-label={t.nav.camera}
                className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-[#2F7D63] text-white shadow-[0_10px_24px_-6px_rgba(47,125,99,0.55)] ring-4 ring-[#FAF9F6] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Camera className="h-6 w-6" />
              </button>
              <span className="mt-1 text-[11px] font-semibold text-[#2F7D63]">
                {t.nav.camera}
              </span>
            </div>

            {/* Insights */}
            <button
              id="nav-tab-insights"
              type="button"
              onClick={() => setActiveTab('insights')}
              className={`flex flex-col items-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'insights'
                  ? 'text-[#2F7D63]'
                  : 'text-[#7C8782] hover:text-[#1E2421]'
              }`}
            >
              {navItems[1].icon}
              <span className="text-[11px] font-semibold">{navItems[1].label}</span>
            </button>

            {/* Profile */}
            <button
              id="nav-tab-profile"
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`flex flex-col items-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'text-[#2F7D63]'
                  : 'text-[#7C8782] hover:text-[#1E2421]'
              }`}
            >
              {navItems[2].icon}
              <span className="text-[11px] font-semibold">{navItems[2].label}</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
