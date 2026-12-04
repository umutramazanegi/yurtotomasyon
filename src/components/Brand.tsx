import React from 'react';

export function Brand({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 shadow-lg shadow-navy-900/20 ring-1 ring-white/10">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <rect x="4" y="12" width="24" height="14" rx="3" stroke="#FFA14A" strokeWidth="2" />
          <path d="M4 17h24" stroke="#FFA14A" strokeWidth="2" strokeLinecap="round" />
          <path d="M9 12V8a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <circle cx="22.5" cy="9.5" r="2.5" fill="#F2802D" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={`font-display text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
            Polimersoft
          </span>
          <span className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${dark ? 'text-brand-400' : 'text-brand-600'}`}>
            Apart &amp; Yurt
          </span>
        </span>
      )}
    </div>
  );
}
