import type { ReactNode } from 'react';

// Onboarding "hi-tech console" chrome (ported from the aero spine; self-contained — no extra deps). All English.
export const panel = 'rounded-2xl border border-sky-800/50 bg-slate-950/80 backdrop-blur shadow-2xl';

export const ScreenFrame = ({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) => (
  <div className="pointer-events-auto fixed inset-0 z-[80] flex flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
    <div className="flex items-baseline gap-3 border-b border-sky-900/50 px-6 py-3">
      <h1 className="text-xl font-black tracking-wide text-sky-200">{title}</h1>
      {subtitle && <span className="font-mono text-[11px] uppercase tracking-widest text-slate-500">{subtitle}</span>}
    </div>
    <div className="min-h-0 flex-1 overflow-auto p-6">{children}</div>
  </div>
);

type Tone = 'primary' | 'ghost';
const toneCls: Record<Tone, string> = {
  primary: 'bg-sky-600 hover:bg-sky-500 text-white border-sky-400/40',
  ghost: 'bg-slate-800/70 hover:bg-slate-700 text-slate-200 border-slate-600/50',
};

export const Btn = ({ children, onClick, tone = 'ghost', disabled }: { children: ReactNode; onClick: () => void; tone?: Tone; disabled?: boolean }) => (
  <button
    disabled={disabled}
    onClick={onClick}
    className={`rounded-lg border px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${toneCls[tone]}`}
  >
    {children}
  </button>
);
