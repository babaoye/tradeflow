import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: React.ReactNode;
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-sm rounded-lg',
  md: 'px-6 py-3 text-base rounded-xl',
  lg: 'px-8 py-4 text-lg rounded-xl',
};

const Spinner = () => (
  <svg
    className="animate-spin h-4 w-4"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
);

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const baseClasses =
    'relative inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';

  const variantClasses: Record<ButtonVariant, string> = {
    primary: [
      'text-white',
      'bg-gradient-to-r from-indigo-500 to-violet-500',
      'shadow-[0_4px_15px_rgba(99,102,241,0.4)]',
      !isDisabled && 'hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(99,102,241,0.5)]',
      !isDisabled && 'active:translate-y-0',
      isDisabled && 'opacity-60 cursor-not-allowed',
    ]
      .filter(Boolean)
      .join(' '),

    secondary: [
      'border-2 border-indigo-500 text-indigo-600 bg-transparent',
      !isDisabled && 'hover:bg-indigo-50 hover:-translate-y-0.5',
      isDisabled && 'opacity-60 cursor-not-allowed',
    ]
      .filter(Boolean)
      .join(' '),

    ghost: [
      'text-slate-600 bg-transparent',
      !isDisabled && 'hover:bg-slate-100 hover:text-slate-800',
      isDisabled && 'opacity-60 cursor-not-allowed',
    ]
      .filter(Boolean)
      .join(' '),
  };

  return (
    <button
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      disabled={isDisabled}
      aria-busy={loading}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
