import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Mail, Sparkles, UserRound } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { navigateTo } from '../../utils/router';

type FormMode = 'signin' | 'signup' | 'forgot';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GoogleGIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1c.95-2.85 3.6-4.96 6.73-4.96Z"
    />
  </svg>
);

export const LoginScreen: React.FC = () => {
  const { cloudSync, locale, setLocale } = useReadyBy();
  const [mode, setMode] = useState<FormMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isVi = locale === 'vi';

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    const err = await cloudSync.signInWithGoogle();
    setGoogleLoading(false);
    if (err) setErrorMsg(err);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setErrorMsg(
        isVi
          ? 'Vui lòng nhập địa chỉ email hợp lệ.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      const err = await cloudSync.resetPassword(trimmedEmail);
      setSubmitting(false);
      if (err) {
        setErrorMsg(err);
      } else {
        setInfoMsg(
          isVi
            ? 'Đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư của bạn.'
            : 'Reset instructions sent. Please check your inbox.'
        );
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg(
        isVi
          ? 'Mật khẩu cần tối thiểu 6 ký tự.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    setSubmitting(true);
    const err =
      mode === 'signin'
        ? await cloudSync.signInWithPassword(trimmedEmail, password)
        : await cloudSync.signUpWithPassword(
            trimmedEmail,
            password,
            displayName.trim() || trimmedEmail.split('@')[0]
          );
    setSubmitting(false);

    if (err) {
      setErrorMsg(err);
    } else if (mode === 'signup' && cloudSync.isSupabaseConfigured) {
      setInfoMsg(
        isVi
          ? 'Đã tạo tài khoản! Nếu bật xác thực email, vui lòng kiểm tra hộp thư để xác nhận.'
          : 'Account created! If email confirmation is enabled, check your inbox.'
      );
      setPassword('');
    }
  };

  const handleLegalLink = (e: React.MouseEvent, path: '/privacy' | '/terms') => {
    e.preventDefault();
    navigateTo(path);
  };

  return (
    <div className="min-h-dvh w-full flex justify-center sm:py-5 sm:px-4">
      <div className="relative flex min-h-dvh sm:min-h-[820px] w-full max-w-[440px] flex-col bg-[#FAF9F6] sm:rounded-[32px] sm:border sm:border-[#E7E4DC] sm:shadow-[0_24px_60px_-24px_rgba(30,36,33,0.16)] overflow-x-clip">
        {/* Top Header: Wordmark + VI/EN Switcher */}
        <header className="flex items-center justify-between px-5 pt-4 pb-3">
          <img
            src="/readyby-wordmark.png"
            alt="ReadyBy"
            className="h-8 w-auto max-w-[165px] object-contain"
          />

          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-full border border-[#E5E2D9] bg-white p-0.5 shadow-2xs"
          >
            <button
              id="login-lang-vi"
              type="button"
              onClick={() => setLocale('vi')}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                isVi ? 'bg-[#2F7D63] text-white shadow-xs' : 'text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              VI
            </button>
            <button
              id="login-lang-en"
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

        {/* Main Content */}
        <main className="flex-1 flex flex-col justify-between px-5 pt-2 pb-6 space-y-5">
          <div className="space-y-5 animate-fade-up">
            {/* Calm Welcome Hero */}
            <div className="rounded-[26px] border border-[#2F7D63]/16 bg-gradient-to-br from-white via-white to-[#EFF7F3] p-5 shadow-[0_8px_24px_-14px_rgba(47,125,99,0.22)]">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4F0] px-3 py-1 text-[11px] font-semibold text-[#225E4A]">
                <Sparkles className="h-3.5 w-3.5 text-[#2F7D63]" />
                <span>{isVi ? 'Nhẹ nhàng · Không phán xét' : 'Calm · Zero Guilt'}</span>
              </div>
              <h1 className="mt-3 text-[22px] font-bold tracking-tight leading-snug text-[#1E2421]">
                {isVi ? 'Chào mừng đến với ReadyBy' : 'Welcome to ReadyBy'}
              </h1>
              <p className="mt-1.5 text-sm font-medium text-[#2F7D63]">
                {isVi
                  ? 'Ăn thông minh · Uống đủ nước · Chạm đúng mốc'
                  : 'Eat smart · Hydrate well · Hit your date'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5F6B66]">
                {isVi
                  ? 'Đăng nhập để đồng bộ nhật ký dinh dưỡng & nước uống trên mọi thiết bị, hoặc trải nghiệm ngay với Chế độ Khách.'
                  : 'Sign in to sync your meals, water, and countdown progress across devices, or explore immediately in Guest Mode.'}
              </p>
            </div>

            {/* Option 1: Continue with Google */}
            <button
              id="login-google-btn"
              type="button"
              disabled={googleLoading || submitting}
              onClick={() => void handleGoogleSignIn()}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#DFDCD2] bg-white px-4 py-3.5 text-sm font-semibold text-[#1E2421] shadow-2xs transition-all hover:border-[#2F7D63]/40 hover:bg-[#FCFBF8] active:scale-[0.99] disabled:opacity-55 cursor-pointer"
            >
              <GoogleGIcon />
              <span>
                {googleLoading
                  ? isVi
                    ? 'Đang kết nối Google...'
                    : 'Connecting Google...'
                  : isVi
                    ? 'Tiếp tục với Google'
                    : 'Continue with Google'}
              </span>
            </button>

            {/* Soft Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E7E4DC]" />
              <span className="text-[11px] font-semibold text-[#7C8782]">
                {isVi ? 'hoặc dùng email' : 'or with email'}
              </span>
              <div className="h-px flex-1 bg-[#E7E4DC]" />
            </div>

            {/* Option 2: Email & Password Card */}
            <div className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-2xs space-y-3.5">
              {mode === 'forgot' ? (
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F7D63] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {isVi ? 'Quay lại đăng nhập' : 'Back to sign in'}
                  </button>
                  <span className="text-xs font-bold text-[#1E2421]">
                    {isVi ? 'Đặt lại mật khẩu' : 'Reset Password'}
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-1">
                  <button
                    id="login-tab-signin"
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                      mode === 'signin'
                        ? 'bg-[#2F7D63] text-white shadow-2xs'
                        : 'text-[#5F6B66] hover:text-[#1E2421]'
                    }`}
                  >
                    {isVi ? 'Đăng nhập' : 'Sign In'}
                  </button>
                  <button
                    id="login-tab-signup"
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[#2F7D63] text-white shadow-2xs'
                        : 'text-[#5F6B66] hover:text-[#1E2421]'
                    }`}
                  >
                    {isVi ? 'Đăng ký' : 'Sign Up'}
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="login-name-input"
                      className="block text-[11px] font-semibold text-[#5F6B66]"
                    >
                      {isVi ? 'Tên hiển thị' : 'Display name'}
                    </label>
                    <input
                      id="login-name-input"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={isVi ? 'vd: Minh Anh' : 'e.g. Minh Anh'}
                      className="mt-1 h-[42px] w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-3 text-sm font-medium text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email-input"
                    className="block text-[11px] font-semibold text-[#5F6B66]"
                  >
                    Email
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9893]" />
                    <input
                      id="login-email-input"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ban@example.com"
                      className="h-[42px] w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] pl-9 pr-3 text-sm font-medium text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="login-password-input"
                        className="text-[11px] font-semibold text-[#5F6B66]"
                      >
                        {isVi ? 'Mật khẩu' : 'Password'}
                      </label>
                      {mode === 'signin' && (
                        <button
                          id="login-forgot-btn"
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setErrorMsg(null);
                            setInfoMsg(null);
                          }}
                          className="text-[11px] font-semibold text-[#2F7D63] hover:underline cursor-pointer"
                        >
                          {isVi ? 'Quên mật khẩu?' : 'Forgot password?'}
                        </button>
                      )}
                    </div>
                    <div className="relative mt-1">
                      <input
                        id="login-password-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          isVi ? 'Tối thiểu 6 ký tự' : 'At least 6 characters'
                        }
                        className="h-[42px] w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] pl-3 pr-10 text-sm font-medium text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                      />
                      <button
                        id="login-toggle-password-btn"
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                          showPassword
                            ? isVi
                              ? 'Ẩn mật khẩu'
                              : 'Hide password'
                            : isVi
                              ? 'Hiện mật khẩu'
                              : 'Show password'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-[#7C8782] hover:bg-[#EFECE4] hover:text-[#1E2421] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <p
                    id="login-error-msg"
                    role="alert"
                    className="rounded-xl border border-[#E5A13B]/40 bg-[#FDF5E6] px-3 py-2 text-xs font-medium text-[#8A5A12]"
                  >
                    {errorMsg}
                  </p>
                )}

                {infoMsg && (
                  <p
                    id="login-info-msg"
                    className="rounded-xl border border-[#2F7D63]/25 bg-[#EAF4F0] px-3 py-2 text-xs font-medium text-[#225E4A]"
                  >
                    {infoMsg}
                  </p>
                )}

                <button
                  id="login-submit-btn"
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2F7D63] text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#225E4A] disabled:opacity-55 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>
                    {submitting
                      ? isVi
                        ? 'Đang xử lý...'
                        : 'Please wait...'
                      : mode === 'forgot'
                        ? isVi
                          ? 'Gửi liên kết đặt lại'
                          : 'Send Reset Link'
                        : mode === 'signin'
                          ? isVi
                            ? 'Đăng nhập'
                            : 'Sign In'
                          : isVi
                            ? 'Tạo tài khoản'
                            : 'Create Account'}
                  </span>
                </button>
              </form>
            </div>

            {/* Option 3: Try Without an Account (Guest Mode) */}
            <button
              id="login-guest-mode-btn"
              type="button"
              onClick={cloudSync.continueAsGuest}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#2F7D63]/30 bg-[#EAF4F0]/65 px-4 py-3 text-xs font-bold text-[#225E4A] transition-colors hover:bg-[#EAF4F0] cursor-pointer"
            >
              <UserRound className="h-4 w-4 text-[#2F7D63]" />
              <span>
                {isVi
                  ? 'Thử không cần tài khoản (Chế độ Khách)'
                  : 'Try without an account (Guest Mode)'}
              </span>
            </button>
          </div>

          {/* Legal Footer Links */}
          <footer className="pt-2 text-center text-[11px] leading-relaxed text-[#7C8782]">
            <p>
              {isVi
                ? 'Khi tiếp tục, bạn đồng ý với '
                : 'By continuing, you agree to our '}
              <a
                id="login-terms-link"
                href="/terms"
                onClick={(e) => handleLegalLink(e, '/terms')}
                className="font-semibold text-[#2F7D63] underline underline-offset-2 hover:text-[#225E4A]"
              >
                {isVi ? 'Điều khoản sử dụng' : 'Terms of Use'}
              </a>
              {isVi ? ' và ' : ' and '}
              <a
                id="login-privacy-link"
                href="/privacy"
                onClick={(e) => handleLegalLink(e, '/privacy')}
                className="font-semibold text-[#2F7D63] underline underline-offset-2 hover:text-[#225E4A]"
              >
                {isVi ? 'Chính sách bảo mật' : 'Privacy Policy'}
              </a>
              .
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
};
