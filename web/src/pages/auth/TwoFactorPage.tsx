import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { verify2fa } from '../../api/auth';
import { OtpInput } from '../../components/ui/OtpInput';
import { Button } from '../../components/ui/Button';

export default function TwoFactorPage() {
  const navigate = useNavigate();
  const { tempToken, _setAuth } = useAuthStore();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const handleVerify = async () => {
    if (otp.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    if (!tempToken) {
      navigate('/login');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const result = await verify2fa(tempToken, otp);

      if (result.user && result.tokens) {
        _setAuth(result.user as any, result.business as any, result.tokens.accessToken);
        if (result.tokens.refreshToken) {
          localStorage.setItem('refreshToken', result.tokens.refreshToken);
        }
        navigate('/dashboard');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid code. Please try again.';
      setError(msg);
      setOtp('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = () => {
    // In a real app, this would trigger a new TOTP code via SMS/email
    // For TOTP apps, the code refreshes automatically every 30 seconds
    setResendCooldown(30);
    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Auto-submit when all 6 digits are entered
  const handleOtpChange = (value: string) => {
    setOtp(value);
    setError(null);
    if (value.length === 6) {
      // Small delay for UX — let user see the filled state
      setTimeout(() => {
        handleVerify();
      }, 300);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)' }}
    >
      <div
        className="w-full max-w-md animate-fade-in"
        style={{ opacity: 0, animationFillMode: 'forwards' }}
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-slate-800">TradeFlow</span>
        </div>

        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 p-8 sm:p-10">
          {/* Icon */}
          <div className="text-center mb-8">
            <div
              className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-5 animate-pulse-glow"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>

            <h2 className="text-2xl font-bold text-slate-800 mb-2">Two-factor authentication</h2>
            <p className="text-slate-500 text-sm leading-relaxed">
              Enter the 6-digit code from your authenticator app to continue.
            </p>
          </div>

          {/* OTP Input */}
          <div className="mb-6">
            <OtpInput
              value={otp}
              onChange={handleOtpChange}
              error={error ?? undefined}
              autoFocus
            />
          </div>

          {/* Verify button */}
          <Button
            type="button"
            variant="primary"
            size="lg"
            loading={isLoading}
            disabled={otp.length !== 6}
            onClick={handleVerify}
            className="w-full mb-4"
          >
            Verify code
          </Button>

          {/* Resend */}
          <div className="text-center">
            <p className="text-sm text-slate-500 mb-2">
              Code refreshes every 30 seconds in your authenticator app.
            </p>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              {resendCooldown > 0
                ? `Resend available in ${resendCooldown}s`
                : 'Having trouble? Resend code'}
            </button>
          </div>

          {/* Back to login */}
          <div className="text-center mt-6 pt-6 border-t border-slate-100">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
