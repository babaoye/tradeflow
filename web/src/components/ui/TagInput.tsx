import React, { useState, KeyboardEvent, ChangeEvent } from 'react';

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  maxTags?: number;
  maxTagLength?: number;
}

export function TagInput({
  value,
  onChange,
  placeholder = 'Add tag and press Enter',
  label,
  error,
  maxTags = 10,
  maxTagLength = 30,
}: TagInputProps) {
  const [inputValue, setInputValue] = useState('');

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (!trimmed || value.includes(trimmed) || value.length >= maxTags || trimmed.length > maxTagLength) {
      return;
    }
    onChange([...value, trimmed]);
    setInputValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  const removeTag = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      {label && <label className="block text-sm font-medium text-slate-700">{label}</label>}
      <div className="relative">
        <div
          className={`flex flex-wrap items-center gap-2 rounded-xl border bg-white px-4 py-3 transition-all duration-200
            ${error
              ? 'border-red-300 ring-2 ring-red-100 focus-within:border-red-500 focus-within:ring-red-200'
              : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-indigo-200'
            }
            ${value.length > 0 ? 'shadow-sm' : ''}
          `}
        >
          {value.map((tag, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-sm font-medium text-indigo-700"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(index)}
                className="rounded-full p-0.5 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={value.length === 0 ? placeholder : ''}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
            disabled={value.length >= maxTags}
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <p className="text-xs text-slate-500">
          {value.length} of {maxTags} tags • Max {maxTagLength} chars
        </p>
      </div>
    </div>
  );
}