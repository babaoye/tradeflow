interface TradeCardProps {
  value: string;
  label: string;
  description: string;
  icon: string;
  selected: boolean;
  onSelect: (value: string) => void;
}

export function TradeCard({ value, label, description, icon, selected, onSelect }: TradeCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={[
        'relative flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all duration-200 text-center cursor-pointer',
        'hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
        selected
          ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-[0_8px_25px_rgba(99,102,241,0.4)]'
          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:shadow-indigo-100',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-pressed={selected}
      aria-label={`Select ${label} trade type`}
    >
      {selected && (
        <div className="absolute top-2 right-2">
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        </div>
      )}

      <span className="text-3xl" role="img" aria-hidden="true">
        {icon}
      </span>

      <div>
        <p className={`font-semibold text-sm ${selected ? 'text-white' : 'text-slate-800'}`}>
          {label}
        </p>
        <p className={`text-xs mt-0.5 leading-tight ${selected ? 'text-indigo-100' : 'text-slate-500'}`}>
          {description}
        </p>
      </div>
    </button>
  );
}
