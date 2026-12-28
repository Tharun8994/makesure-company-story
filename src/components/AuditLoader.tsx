import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface AuditLoaderProps {
  companyName?: string;
  recordCount?: number;
}

export function AuditLoader({ companyName, recordCount }: AuditLoaderProps) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setActiveStep(1), 260);
    const t2 = window.setTimeout(() => setActiveStep(2), 560);
    const t3 = window.setTimeout(() => setActiveStep(3), 860);
    const t4 = window.setTimeout(() => setActiveStep(4), 1120);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, []);

  const steps = [
    '1. Parsing JSON & dates',
    '2. Normalizing INR units',
    '3. Auditing anomalies',
    '4. Composing your story',
  ];

  const progressPct = Math.min(100, Math.max(18, activeStep * 25));

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Putting your data into the story"
      className="bg-white border border-[#BFDBFE] rounded-2xl p-6 sm:p-8 shadow-[0_12px_32px_-12px_rgba(29,78,216,0.16)] animate-view-enter"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0284C7]" />
            <span>MakeSure Story Engine</span>
          </span>
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-3">
            Putting your data into the story — this may take a moment, please wait…
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {companyName && recordCount
              ? `Reading ${recordCount.toLocaleString('en-IN')} filing record(s) for ${companyName} and auditing dates, units, and timelines.`
              : 'Parsing your filing payload, standardizing units, and checking for hidden inconsistencies.'}
          </p>
        </div>

        <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#1D4ED8] tnum">
          {progressPct}%
        </span>
      </div>

      {/* Smooth Progress Bar */}
      <div className="mt-4 h-2 w-full rounded-full bg-[#EFF6FF] overflow-hidden border border-[#DBEAFE]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] via-[#0284C7] to-[#D97706] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 my-5">
        {steps.map((step, i) => {
          const isDone = i < activeStep;
          const isCurrent = i === activeStep;
          return (
            <div
              key={step}
              className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                isDone
                  ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]'
                  : isCurrent
                  ? 'bg-[#F0F9FF] border-[#0284C7] text-[#0369A1]'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              {isDone ? `✓ ${step}` : step}
            </div>
          );
        })}
      </div>

      <div className="h-36 rounded-xl skeleton-shimmer mb-4" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="h-24 rounded-xl skeleton-shimmer" />
        ))}
      </div>
      <div className="h-56 rounded-xl skeleton-shimmer" />
    </section>
  );
}
