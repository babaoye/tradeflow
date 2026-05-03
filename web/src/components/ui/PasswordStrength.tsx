interface PasswordStrengthProps {
  password: string;
}

interface StrengthLevel {
  label: string;
  color: string;
  segments: number;
}

function getStrength(password: string): StrengthLevel {
  if (!password) {
    return { label: '', color: 'bg-slate-200', segments: 0 };
  }

  let score = 0;

  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { label: 'Weak', color: 'bg-red-500', segments: 1 };
  if (score === 2) return { label: 'Fair', color: 'bg-orange-400', segments: 2 };
  if (score === 3) return { label: 'Good', color: 'bg-yellow-400', segments: 3 };
  return { label: 'Strong', color: 'bg-emerald-500', segments: 4 };
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const strength = getStrength(password);

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5" aria-label={`Password strength: ${strength.label}`}>
      <div className="flex gap-1.5" role="progressbar" aria-valuenow={strength.segments} aria-valuemin={0} aria-valuemax={4}>
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              segment <= strength.segments ? strength.color : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      {strength.label && (
        <p
          className={`text-xs font-medium transition-colors duration-300 ${
            strength.segments === 1
              ? 'text-red-500'
              : strength.segments === 2
              ? 'text-orange-400'
              : strength.segments === 3
              ? 'text-yellow-500'
              : 'text-emerald-500'
          }`}
        >
          {strength.label} password
        </p>
      )}
    </div>
  );
}
