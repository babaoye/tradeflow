import React, { useRef, useState, useEffect } from 'react';

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoFocus?: boolean;
}

export function OtpInput({
  length = 6,
  value,
  onChange,
  error,
  autoFocus = false,
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [focused, setFocused] = useState<number | null>(autoFocus ? 0 : null);

  const digits = value.split('').concat(Array(length).fill('')).slice(0, length);

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus]);

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const inputVal = e.target.value.replace(/\D/g, '');

    if (inputVal.length > 1) {
      // Handle paste
      const newDigits = [...digits];
      for (let i = 0; i < inputVal.length && index + i < length; i++) {
        newDigits[index + i] = inputVal[i];
      }
      onChange(newDigits.join(''));
      const nextIndex = Math.min(index + inputVal.length, length - 1);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    const newDigits = [...digits];
    newDigits[index] = inputVal;
    onChange(newDigits.join(''));

    if (inputVal && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        onChange(newDigits.join(''));
        inputRefs.current[index - 1]?.focus();
      } else {
        const newDigits = [...digits];
        newDigits[index] = '';
        onChange(newDigits.join(''));
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (pasted) {
      const newDigits = pasted.split('').concat(Array(length).fill('')).slice(0, length);
      onChange(newDigits.join(''));
      const lastFilledIndex = Math.min(pasted.length - 1, length - 1);
      inputRefs.current[lastFilledIndex]?.focus();
    }
  };

  return (
    <div>
      <div
        className="flex gap-3 justify-center"
        role="group"
        aria-label="One-time password input"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => { inputRefs.current[index] = el; }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={() => setFocused(index)}
            onBlur={() => setFocused(null)}
            aria-label={`Digit ${index + 1}`}
            className={[
              'w-12 h-14 text-center text-xl font-bold rounded-xl border-2 transition-all duration-200 outline-none',
              'bg-white text-slate-800',
              error
                ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                : focused === index
                ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-[0_0_0_4px_rgba(99,102,241,0.1)]'
                : digit
                ? 'border-indigo-300 bg-indigo-50'
                : 'border-slate-200 hover:border-slate-300',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-500 text-center animate-fade-in">
          {error}
        </p>
      )}
    </div>
  );
}
