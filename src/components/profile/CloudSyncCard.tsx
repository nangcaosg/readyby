import React from 'react';
import { Cloud, LogIn, LogOut, RefreshCw, UserRound } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { navigateTo } from '../../utils/router';

export const CloudSyncCard: React.FC = () => {
  const { cloudSync, locale } = useReadyBy();
  const isVi = locale === 'vi';

  const isSignedIn = Boolean(cloudSync.authUser);

  return (
    <section
      id="profile-cloud-sync-card"
      className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-2xs space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421] min-w-0">
          {isSignedIn ? (
            <Cloud className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          ) : (
            <UserRound className="h-4 w-4 shrink-0 text-[#3B9AE1]" />
          )}
          <span className="whitespace-nowrap">
            {isVi ? 'Sao lưu & Kết nối AI' : 'Cloud Sync & AI'}
          </span>
        </div>

        <span
          id="profile-account-status-badge"
          className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
            isSignedIn
              ? 'bg-[#EAF4F0] text-[#225E4A]'
              : 'bg-[#EBF5FD] text-[#1D6FA8]'
          }`}
        >
          {isSignedIn
            ? cloudSync.isSupabaseConfigured
              ? isVi
                ? 'Đã đồng bộ'
                : 'Cloud Synced'
              : isVi
                ? 'Đã đăng nhập'
                : 'Signed In'
            : isVi
              ? 'Chế độ Khách'
              : 'Guest Mode'}
        </span>
      </div>

      {isSignedIn && cloudSync.authUser ? (
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-[#E5ECE8] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
            <div className="text-[10px] font-semibold text-[#5F6B66]">
              {cloudSync.isSupabaseConfigured
                ? isVi
                  ? 'Tài khoản đang đồng bộ 7 bảng dữ liệu'
                  : 'Signed in & syncing across devices'
                : isVi
                  ? 'Đang đăng nhập (lưu cục bộ trên thiết bị)'
                  : 'Signed in (saved locally on device)'}
            </div>
            <div className="mt-0.5 font-bold text-[#1E2421] truncate">
              {cloudSync.authUser.email}
            </div>
          </div>

          <div className={`grid gap-2 ${cloudSync.isSupabaseConfigured ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {cloudSync.isSupabaseConfigured && (
              <button
                id="profile-sync-now-btn"
                type="button"
                onClick={() => void cloudSync.syncNow()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#2F7D63]/30 bg-[#EAF4F0]/60 py-2.5 text-xs font-semibold text-[#225E4A] hover:bg-[#EAF4F0] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {isVi ? 'Đồng bộ ngay' : 'Sync now'}
              </button>
            )}
            <button
              id="profile-sign-out-btn"
              type="button"
              onClick={() => void cloudSync.signOut()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFDCD2] bg-white py-2.5 text-xs font-semibold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isVi ? 'Đăng xuất' : 'Sign out'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#DCEBF7] bg-[#F4FAFE] px-3.5 py-2.5 text-xs leading-relaxed text-[#3F5D73]">
            {isVi
              ? 'Bạn đang dùng Chế độ Khách — mọi nhật ký được lưu an toàn ngay trên trình duyệt này. Đăng nhập bất cứ lúc nào để đồng bộ đám mây trên nhiều thiết bị.'
              : 'You are in Guest Mode — your logs are safely stored on this device. Sign in anytime to back up and sync across devices.'}
          </div>

          <button
            id="profile-sign-in-to-sync-btn"
            type="button"
            onClick={() => navigateTo('/login')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2F7D63] py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#225E4A] cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5" />
            {isVi ? 'Đăng nhập để đồng bộ' : 'Sign in to sync'}
          </button>
        </div>
      )}
    </section>
  );
};
