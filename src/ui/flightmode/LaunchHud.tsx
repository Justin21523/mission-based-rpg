// Shown during phase==='launch' (the sprint) — a short readable launch prompt so the abrupt sprint is legible.
export const LaunchHud = () => (
  <div className="pointer-events-none fixed inset-x-0 top-10 z-[70] flex justify-center">
    <div className="rounded-full bg-black/70 px-5 py-2 text-center text-sm font-bold text-sky-200 ring-1 ring-sky-400/30">
      🚀 Launching… <span className="text-slate-300">hold W to cruise</span>
    </div>
  </div>
);
