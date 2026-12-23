import React from 'react';
import { BarChart3, Camera, Droplets, Home, User } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    activeTab,
    setActiveTab,
    setCameraOpen,
    hydrationSheetOpen,
    openHydrationSheet,
    locale,
    setLocale,
    t,
  } = useReadyBy();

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

        {/* Scrollable Screen Content with generous bottom safe padding for centered Camera FAB */}
        <main className="flex-1 px-4 pt-4 pb-32">{children}</main>

        {/* Symmetric 5-Column Bottom Navigation with Exact 50% Centered Camera FAB */}
        <nav
          aria-label="Main navigation"
          className="fixed sm:sticky bottom-0 inset-x-0 z-30 mx-auto w-full max-w-[440px] border-t border-[#ECEAE3] bg-white/95 px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md"
        >
          <div className="grid grid-cols-5 items-end">
            {/* Slot 1: Home */}
            <button
              id="nav-tab-home"
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex flex-col items-center justify-end gap-1 py-1 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'home' && !hydrationSheetOpen
                  ? 'text-[#2F7D63]'
                  : 'text-[#7C8782] hover:text-[#1E2421]'
              }`}
            >
              <Home className="h-5 w-5" />
              <span className="text-[10.5px] font-semibold leading-none whitespace-nowrap">
                {t.nav.home}
              </span>
            </button>

            {/* Slot 2: Insights */}
            <button
              id="nav-tab-insights"
              type="button"
              onClick={() => setActiveTab('insights')}
              className={`flex flex-col items-center justify-end gap-1 py-1 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'insights' && !hydrationSheetOpen
                  ? 'text-[#2F7D63]'
                  : 'text-[#7C8782] hover:text-[#1E2421]'
              }`}
            >
              <BarChart3 className="h-5 w-5" />
              <span className="text-[10.5px] font-semibold leading-none whitespace-nowrap">
                {t.nav.insights}
              </span>
            </button>

            {/* Slot 3 (Exact 50% Center): Elevated Smart Camera FAB */}
            <div className="flex flex-col items-center justify-end pb-1">
              <button
                id="open-smart-camera-btn"
                type="button"
                onClick={() => setCameraOpen(true)}
                aria-label={t.camera.title}
                className="-mt-7 mb-1 flex h-14 w-14 items-center justify-center rounded-full bg-[#2F7D63] text-white shadow-[0_10px_24px_-6px_rgba(47,125,99,0.55)] ring-4 ring-[#FAF9F6] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Camera className="h-6 w-6" />
              </button>
              <span className="text-[10.5px] font-semibold leading-none text-[#2F7D63] whitespace-nowrap">
                {t.nav.camera}
              </span>
            </div>

            {/* Slot 4: Quick Hydration Sheet */}
            <button
              id="nav-tab-hydration"
              type="button"
              onClick={() => openHydrationSheet('drink')}
              className={`flex flex-col items-center justify-end gap-1 py-1 rounded-xl transition-colors cursor-pointer ${
                hydrationSheetOpen
                  ? 'text-[#3B9AE1]'
                  : 'text-[#7C8782] hover:text-[#1E2421]'
              }`}
            >
              <Droplets className="h-5 w-5" />
              <span className="text-[10.5px] font-semibold leading-none whitespace-nowrap">
                {t.nav.hydration}
              </span>
            </button>

            {/* Slot 5: Profile */}
            <button
              id="nav-tab-profile"
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`flex flex-col items-center justify-end gap-1 py-1 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'profile' && !hydrationSheetOpen
                  ? 'text-[#2F7D63]'
                  : 'text-[#7C8782] hover:text-[#1E2421]'
              }`}
            >
              <User className="h-5 w-5" />
              <span className="text-[10.5px] font-semibold leading-none whitespace-nowrap">
                {t.nav.profile}
              </span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
