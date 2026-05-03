import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '../../store/authStore';
import { FloatingLabelInput } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { TradeCard } from '../../components/ui/TradeCard';
import { PasswordStrength } from '../../components/ui/PasswordStrength';

const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  businessName: z.string().min(1, 'Business name is required'),
  tradeType: z.enum(['plumber', 'electrician', 'hvac', 'cleaner', 'landscaper', 'handyman', 'custom'], {
    required_error: 'Please select your trade type',
  }),
  terms: z.boolean().refine((v) => v === true, 'You must accept the terms to continue'),
});

type RegisterFormData = z.infer<typeof registerSchema>;

const TRADE_OPTIONS = [
  { value: 'plumber', label: 'Plumber', icon: '🔧', description: 'Pipes, drains & water systems' },
  { value: 'electrician', label: 'Electrician', icon: '⚡', description: 'Wiring, panels & installations' },
  { value: 'hvac', label: 'HVAC', icon: '❄️', description: 'Heating, cooling & ventilation' },
  { value: 'cleaner', label: 'Cleaner', icon: '✨', description: 'Residential & commercial cleaning' },
  { value: 'landscaper', label: 'Landscaper', icon: '🌿', description: 'Gardens, lawns & outdoor spaces' },
  { value: 'handyman', label: 'Handyman', icon: '🔨', description: 'General repairs & maintenance' },
  { value: 'custom', label: 'Custom Trade', icon: '⚙️', description: 'Define your own trade type' },
] as const;

function Orb({ size, top, left, delay, opacity = 0.12 }: { size: number; top: string; left: string; delay: string; opacity?: number }) {
  return (
    <div
      className="absolute rounded-full pointer-events-none"
      style={{
        width: size,
        height: size,
        top,
        left,
        background: 'radial-gradient(circle, rgba(139,92,246,0.8) 0%, rgba(99,102,241,0.4) 50%, transparent 70%)',
        opacity,
        animation: `float ${6 + Math.random() * 4}s ease-in-out infinite`,
        animationDelay: delay,
        filter: 'blur(1px)',
      }}
    />
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerUser, isLoading, error, clearError } = useAuthStore();
  const [formError, setFormError] = useState<string | null>(null);
  const [passwordValue, setPasswordValue] = useState('');

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { tradeType: 'plumber' },
  });

  // Watch password for strength indicator
  const watchedPassword = watch('password', '');

  const onSubmit = async (data: RegisterFormData) => {
    setFormError(null);
    clearError();
    try {
      const { terms: _terms, ...registerData } = data;
      await registerUser(registerData);
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setFormError(msg);
    }
  };

  const displayError = formError ?? error;

  return (
    <div className="min-h-screen flex">
      {/* ── Left Branding Panel ── */}
      <div
        className="hidden lg:flex lg:w-[42%] xl:w-[38%] relative overflow-hidden flex-col items-center justify-center p-10"
        style={{ background: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)' }}
      >
        <Orb size={350} top="-5%" left="-15%" delay="0s" />
        <Orb size={250} top="55%" left="55%" delay="2s" />
        <Orb size={180} top="25%" left="65%" delay="4s" />
        <Orb size={120} top="75%" left="5%" delay="1s" />

        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />

        <div className="relative z-10 text-center max-w-sm animate-fade-in-left">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center animate-pulse-glow"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="text-3xl font-bold text-white tracking-tight">TradeFlow</span>
          </div>

          <h1 className="text-3xl xl:text-4xl font-bold text-white mb-4 leading-tight">
            Start your free
            <br />
            <span
              className="animate-gradient"
              style={{
                background: 'linear-gradient(135deg, #818cf8, #c4b5fd, #818cf8)',
                backgroundSize: '200% 200%',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              14-day trial
            </span>
          </h1>

          <p className="text-indigo-200 text-base leading-relaxed mb-8">
            Set up in minutes. No credit card required. Cancel anytime.
          </p>

          <div className="space-y-3 text-left">
            {[
              'Auto-configured for your trade',
              'Jobs, quotes & invoices included',
              'Mobile app for your team',
              'Real-time GPS tracking',
            ].map((feat) => (
              <div key={feat} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-indigo-100 text-sm">{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="flex-1 overflow-y-auto bg-slate-50">
        <div className="min-h-full flex items-start justify-center p-6 sm:p-10 py-10">
          <div
            className="w-full max-w-xl animate-fade-in"
            style={{ animationDelay: '0.1s', opacity: 0, animationFillMode: 'forwards' }}
          >
            {/* Mobile logo */}
            <div className="flex items-center gap-2 mb-8 lg:hidden">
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
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-800 mb-1">Create your account</h2>
                <p className="text-slate-500 text-sm">Set up your TradeFlow business in minutes</p>
              </div>

              {/* Error banner */}
              {displayError && (
                <div
                  className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 animate-shake"
                  role="alert"
                >
                  <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <p className="text-red-700 text-sm">{displayError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
                {/* ── Step 1: Personal Info ── */}
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <FloatingLabelInput
                      label="First name"
                      autoComplete="given-name"
                      error={errors.firstName?.message}
                      {...register('firstName')}
                    />
                    <FloatingLabelInput
                      label="Last name"
                      autoComplete="family-name"
                      error={errors.lastName?.message}
                      {...register('lastName')}
                    />
                  </div>
                </div>

                <FloatingLabelInput
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  error={errors.email?.message}
                  icon={
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                    </svg>
                  }
                  {...register('email')}
                />

                <div>
                  <FloatingLabelInput
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    showPasswordToggle
                    error={errors.password?.message}
                    icon={
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    }
                    {...register('password', {
                      onChange: (e) => setPasswordValue(e.target.value),
                    })}
                  />
                  <PasswordStrength password={watchedPassword || passwordValue} />
                </div>

                {/* ── Step 2: Trade Selection ── */}
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                    Your Trade
                  </h3>
                  <Controller
                    control={control}
                    name="tradeType"
                    render={({ field }) => (
                      <div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                          {TRADE_OPTIONS.map((trade) => (
                            <TradeCard
                              key={trade.value}
                              value={trade.value}
                              label={trade.label}
                              description={trade.description}
                              icon={trade.icon}
                              selected={field.value === trade.value}
                              onSelect={field.onChange}
                            />
                          ))}
                        </div>
                        {errors.tradeType && (
                          <p className="mt-2 text-sm text-red-500">{errors.tradeType.message}</p>
                        )}
                      </div>
                    )}
                  />
                </div>

                {/* ── Step 3: Business Info ── */}
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                    Business Details
                  </h3>
                  <FloatingLabelInput
                    label="Business name"
                    autoComplete="organization"
                    error={errors.businessName?.message}
                    icon={
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    }
                    {...register('businessName')}
                  />
                </div>

                {/* Terms */}
                <div>
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-500 focus:ring-indigo-500 cursor-pointer flex-shrink-0"
                      {...register('terms')}
                    />
                    <span className="text-sm text-slate-600 leading-relaxed">
                      I agree to the{' '}
                      <a href="#" className="text-indigo-600 hover:underline font-medium">
                        Terms of Service
                      </a>{' '}
                      and{' '}
                      <a href="#" className="text-indigo-600 hover:underline font-medium">
                        Privacy Policy
                      </a>
                    </span>
                  </label>
                  {errors.terms && (
                    <p className="mt-1.5 text-sm text-red-500">{errors.terms.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isSubmitting || isLoading}
                  className="w-full"
                >
                  Create account — it's free
                </Button>
              </form>

              <p className="text-center text-sm text-slate-500 mt-6">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
