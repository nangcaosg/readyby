import React, { useState } from 'react';
import { Cloud, CloudOff, KeyRound, LogOut, RefreshCw, Sparkles } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';

export const CloudSyncCard: React.FC = () => {
  const { cloudSync, profile, locale } = useReadyBy();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) return;
    setSubmitting(true);
    setErrorMsg(null);
    const err =
      authMode === 'signin'
        ? await cloudSync.signInWithPassword(email.trim(), password)
        : await cloudSync.signUpWithPassword(
            email.trim(),
            password,
            profile.display_name || 'ReadyBy User'
          );
    setSubmitting(false);
    if (err) {
      setErrorMsg(err);
    } else {
      setPassword('');
    }
  };

  return (
    <section
      id="profile-cloud-sync-card"
      className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-2xs space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421] min-w-0">
          {cloudSync.authUser ? (
            <Cloud className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          ) : (
            <CloudOff className="h-4 w-4 shrink-0 text-[#7C8782]" />
          )}
          <span className="truncate">
            {locale === 'vi' ? 'Đồng bộ Supabase & Gemini Vision' : 'Supabase Cloud & Gemini Vision'}
          </span>
        </div>

        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
            cloudSync.authUser
              ? 'bg-[#EAF4F0] text-[#225E4A]'
              : cloudSync.isSupabaseConfigured
                ? 'bg-[#EBF5FD] text-[#1D6FA8]'
                : 'bg-[#FDF5E6] text-[#9A6518]'
          }`}
        >
          {cloudSync.authUser
            ? locale === 'vi'
              ? 'Đã đồng bộ'
              : 'Cloud Synced'
            : cloudSync.isSupabaseConfigured
              ? locale === 'vi'
                ? 'Sẵn sàng đăng nhập'
                : 'Ready to Sign In'
              : locale === 'vi'
                ? 'Chế độ Demo'
                : 'Local Demo'}
        </span>
      </div>

      {!cloudSync.isSupabaseConfigured ? (
        <div className="rounded-2xl border border-[#E5A13B]/30 bg-[#FDF5E6]/70 p-3.5 space-y-2 text-xs text-[#6E4E1E]">
          <div className="flex items-center gap-1.5 font-bold text-[#8A5A12]">
            <Sparkles className="h-3.5 w-3.5 text-[#E5A13B]" />
            <span>
              {locale === 'vi'
                ? 'Sẵn sàng nối Supabase + Gemini Vision'
                : 'Plug-and-play Supabase + Gemini Vision ready'}
            </span>
          </div>
          <p className="leading-relaxed">
            {locale === 'vi'
              ? 'Chạy file SQL 7 bảng (có RLS), deploy Edge Function analyze-meal với GEMINI_API_KEY, rồi thêm VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY vào .env.local để kích hoạt đồng bộ thật.'
              : 'Apply the 7-table RLS SQL migration, deploy the analyze-meal Edge Function with GEMINI_API_KEY, and set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env.local to go live.'}
          </p>
        </div>
      ) : cloudSync.authUser ? (
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-[#E5ECE8] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
            <div className="text-[10px] font-semibold text-[#5F6B66]">
              {locale === 'vi' ? 'Tài khoản đang đồng bộ 7 bảng' : 'Signed in & syncing 7 tables'}
            </div>
            <div className="mt-0.5 font-bold text-[#1E2421] truncate">
              {cloudSync.authUser.email}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void cloudSync.syncNow()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#2F7D63]/30 bg-[#EAF4F0]/60 py-2 text-xs font-semibold text-[#225E4A] hover:bg-[#EAF4F0] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Đồng bộ ngay' : 'Sync now'}
            </button>
            <button
              type="button"
              onClick={() => void cloudSync.signOut()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFDCD2] bg-white py-2 text-xs font-semibold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Đăng xuất' : 'Sign out'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-0.5">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                authMode === 'signin' ? 'bg-[#2F7D63] text-white' : 'text-[#5F6B66]'
              }`}
            >
              {locale === 'vi' ? 'Đăng nhập' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                authMode === 'signup' ? 'bg-[#2F7D63] text-white' : 'text-[#5F6B66]'
              }`}
            >
              {locale === 'vi' ? 'Tạo tài khoản' : 'Create account'}
            </button>
          </div>

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            className="w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={locale === 'vi' ? 'Mật khẩu (tối thiểu 6 ký tự)' : 'Password (min 6 chars)'}
            className="w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
          />

          {errorMsg && (
            <p className="rounded-xl bg-[#FDF5E6] px-3 py-2 text-[11px] font-medium text-[#8A5A12]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2F7D63] py-2.5 text-xs font-bold text-white hover:bg-[#225E4A] disabled:opacity-50 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {submitting
              ? locale === 'vi'
                ? 'Đang kết nối...'
                : 'Connecting...'
              : authMode === 'signin'
                ? locale === 'vi'
                  ? 'Đăng nhập & Đồng bộ'
                  : 'Sign in & Sync'
                : locale === 'vi'
                  ? 'Đăng ký tài khoản'
                  : 'Create account'}
          </button>
        </form>
      )}
    </section>
  );
};
