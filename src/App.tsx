import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { LoginScreen } from './components/auth/LoginScreen';
import { SmartCameraModal } from './components/camera/SmartCameraModal';
import { DrinkPickerModal } from './components/dashboard/DrinkPickerModal';
import { HomeDashboard } from './components/dashboard/HomeDashboard';
import { InsightsScreen } from './components/insights/InsightsScreen';
import { AppShell } from './components/layout/AppShell';
import { Toast } from './components/layout/Toast';
import { PrivacyPolicyPage } from './components/legal/PrivacyPolicyPage';
import { TermsOfUsePage } from './components/legal/TermsOfUsePage';
import { HandCalibrationStep } from './components/onboarding/HandCalibrationStep';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { ProfileScreen } from './components/profile/ProfileScreen';
import { ReadyByProvider, useReadyBy } from './context/ReadyByContext';
import { useAppRoute } from './utils/router';

const ReadyByAppContent: React.FC = () => {
  const { route } = useAppRoute();
  const {
    cloudSync,
    showOnboarding,
    activeTab,
    hydrationSheetOpen,
    hydrationSheetTab,
    closeHydrationSheet,
    recalibrateModalOpen,
    setRecalibrateModalOpen,
    profile,
    locale,
    t,
    saveHandCalibration,
    showToast,
  } = useReadyBy();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [route, activeTab, showOnboarding]);

  // Public standalone legal pages — always accessible WITHOUT logging in
  if (route === '/privacy') {
    return (
      <>
        <PrivacyPolicyPage />
        <Toast />
      </>
    );
  }

  if (route === '/terms') {
    return (
      <>
        <TermsOfUsePage />
        <Toast />
      </>
    );
  }

  // Dedicated /login route OR Auth Gate for unauthenticated first-time visits
  if (route === '/login' || cloudSync.authMode === 'unauthenticated') {
    return (
      <>
        <LoginScreen />
        <Toast />
      </>
    );
  }

  if (showOnboarding) {
    return (
      <>
        <OnboardingFlow />
        <Toast />
      </>
    );
  }

  return (
    <>
      <AppShell>
        {activeTab === 'home' && <HomeDashboard />}
        {activeTab === 'insights' && <InsightsScreen />}
        {activeTab === 'profile' && <ProfileScreen />}
      </AppShell>

      <SmartCameraModal />

      <DrinkPickerModal
        open={hydrationSheetOpen}
        initialTab={hydrationSheetTab}
        onClose={closeHydrationSheet}
      />

      {/* Standalone Hand Recalibration Modal launched from Profile or Smart Camera */}
      {recalibrateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.profile.handCardTitle}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E2421]/45 backdrop-blur-xs sm:p-4"
        >
          <div className="animate-fade-up max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#FAF9F6] p-5 pb-7 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1E2421]">
                {t.profile.handCardTitle}
              </h2>
              <button
                type="button"
                onClick={() => setRecalibrateModalOpen(false)}
                aria-label={t.common.close}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5F6B66] border border-[#ECEAE3] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <HandCalibrationStep
              locale={locale}
              t={t}
              initialRef={profile.calibrated_via ?? 'VND_10000'}
              initialWidthMm={profile.fist_width_mm}
              initialLengthMm={profile.fist_length_mm}
              standaloneMode
              onCalibrated={(res) => {
                saveHandCalibration(res);
                setRecalibrateModalOpen(false);
                showToast(t.onboarding.calibratedSuccess);
              }}
            />
          </div>
        </div>
      )}

      <Toast />
    </>
  );
};

export function App() {
  return (
    <ReadyByProvider>
      <ReadyByAppContent />
    </ReadyByProvider>
  );
}

export default App;
