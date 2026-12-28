import { useEffect, useState } from 'react';

export function AuditLoader() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setActiveStep(1), 90);
    const t2 = window.setTimeout(() => setActiveStep(2), 180);
    const t3 = window.setTimeout(() => setActiveStep(3), 270);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  const steps = [
    '1. Parsing JSON & dates',
    '2. Normalizing INR units',
    '3. Detecting anomalies',
    '4. Composing narrative',
  ];

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Analyzing company filings"
      className="bg-white border border-[#DFDDD4] rounded-xl p-6 sm:p-8 shadow-xs animate-view-enter"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E5E3DC]">
        <div>
          <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded bg-[#EBF3FB] text-[#1D5B9B] border border-[#BFD6EE]">
            MakeSure Audit Engine
          </span>
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#0F233C] mt-2">
            Parsing filings &amp; auditing data consistency…
          </h1>
        </div>
        <span className="font-mono text-xs text-[#475569]">Running deterministic checks</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 my-5">
        {steps.map((step, i) => {
          const isDone = i < activeStep;
          const isCurrent = i === activeStep;
          return (
            <div
              key={step}
              className={`px-3 py-2.5 rounded-md border text-xs font-semibold transition-colors ${
                isDone
                  ? 'bg-[#EEF2F7] border-[#C5D1E0] text-[#0F233C]'
                  : isCurrent
                  ? 'bg-[#EBF3FB] border-[#1D5B9B] text-[#1D5B9B]'
                  : 'bg-[#F4F3EE] border-[#E5E3DC] text-[#64748B]'
              }`}
            >
              {isDone ? `✓ ${step}` : step}
            </div>
          );
        })}
      </div>

      <div className="h-36 rounded-lg skeleton-shimmer mb-4" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="h-24 rounded-lg skeleton-shimmer" />
        ))}
      </div>
      <div className="h-56 rounded-lg skeleton-shimmer" />
    </section>
  );
}
