import { useState } from 'react';
import type { AuditAnomaly } from '../types/filings';

interface AuditSectionProps {
  anomalies: AuditAnomaly[];
  onInspectAnomaly: (anomaly: AuditAnomaly) => void;
  onJumpToLedgerIds: (ids: string[]) => void;
}

export function AuditSection({ anomalies, onInspectAnomaly, onJumpToLedgerIds }: AuditSectionProps) {
  const [showAll, setShowAll] = useState(false);

  const diffs = anomalies.filter((a) => Boolean(a.diff));
  const visibleAnomalies = showAll ? anomalies : anomalies.slice(0, 12);

  return (
    <section id="audit-section" className="mt-8 scroll-mt-20">
      <div className="mb-3.5">
        <h2 className="font-serif text-xl font-bold text-[#0F233C]">
          Problems Hidden in the Data &amp; How We Handled Them
        </h2>
        <p className="text-[13.5px] text-[#475569] mt-0.5">
          Transparent audit trail tying every detected inconsistency to its raw JSON proof and resolution rule.
        </p>
      </div>

      {/* Side-by-side Raw vs. Cleaned Highlights */}
      {diffs.length > 0 && (
        <div className="mb-4 bg-white border border-[#DFDDD4] rounded-xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,35,60,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-sm text-[#0F233C]">Raw MCA Input vs. MakeSure Normalized Output</h3>
            <span className="text-xs text-[#475569]">Click any transformation to inspect full JSON evidence</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {diffs.map((a) => (
              <button
                key={`diff-${a.id}`}
                type="button"
                onClick={() => onInspectAnomaly(a)}
                className="text-left p-3 rounded-lg bg-[#F4F3EE] border border-[#E2DFD7] hover:border-[#0F233C] transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-[#0F233C] mb-1.5">{a.diff?.label}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs tnum">
                  <div className="px-2 py-1.5 rounded bg-[#FDF2F2] border border-[#F5C2C2] text-[#7F1D1D]">
                    <span className="block text-[10px] font-bold uppercase text-[#B91C1C]">Raw</span>
                    {a.diff?.before}
                  </div>
                  <div className="px-2 py-1.5 rounded bg-[#EBF3FB] border border-[#BFD6EE] text-[#0F233C]">
                    <span className="block text-[10px] font-bold uppercase text-[#1D5B9B]">Handled</span>
                    {a.diff?.after}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {anomalies.length === 0 ? (
        <div className="bg-white border border-[#DFDDD4] rounded-xl p-6 text-sm text-[#475569]">
          No anomalies detected in this dataset.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visibleAnomalies.map((a) => {
              const topBorder =
                a.severity === 'critical'
                  ? 'border-t-[#B91C1C]'
                  : a.severity === 'warning'
                  ? 'border-t-[#B45309]'
                  : 'border-t-[#1D5B9B]';

              const pillCls =
                a.severity === 'critical'
                  ? 'bg-[#FDF2F2] text-[#B91C1C] border-[#F5C2C2]'
                  : a.severity === 'warning'
                  ? 'bg-[#FEF7EC] text-[#B45309] border-[#F3D5A3]'
                  : 'bg-[#EBF3FB] text-[#1D5B9B] border-[#BFD6EE]';

              return (
                <article
                  key={a.id}
                  className={`bg-white border border-[#DFDDD4] border-t-[3px] ${topBorder} rounded-xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,35,60,0.06)] flex flex-col gap-2`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded border ${pillCls}`}>
                      {a.category}
                    </span>
                    <span className="font-mono text-[11.5px] text-[#475569] break-words">
                      {a.filingIds.length > 0
                        ? `${a.filingIds.slice(0, 6).join(', ')}${a.filingIds.length > 6 ? ` +${a.filingIds.length - 6} more` : ''}`
                        : 'Timeline gap'}
                    </span>
                  </div>
                  <h3 className="font-bold text-[15px] text-[#0F233C]">{a.title}</h3>
                  <p className="text-[13px] text-[#475569] leading-relaxed">{a.problem}</p>
                  <div className="bg-[#F0EEE8] border border-[#DFDDD4] rounded-md px-3 py-2 text-[12.5px] text-[#1E293B] mt-auto">
                    <strong>How we handled it:</strong> {a.handling}
                  </div>
                  {a.filingIds.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => onInspectAnomaly(a)}
                        className="px-2.5 py-1.5 rounded bg-[#EBF3FB] border border-[#BFD6EE] font-semibold text-[#1D5B9B] hover:bg-[#DCEAF7] cursor-pointer"
                      >
                        Inspect Raw JSON →
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpToLedgerIds(a.filingIds)}
                        className="px-2.5 py-1.5 rounded bg-white border border-[#CBC6BB] font-semibold text-[#475569] hover:text-[#0F233C] cursor-pointer"
                      >
                        Highlight in Ledger ↓
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {anomalies.length > 12 && !showAll && (
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="px-4 py-2 text-xs font-semibold bg-white border border-[#CBC6BB] rounded-md text-[#0F233C] hover:bg-[#F0EEE8] cursor-pointer"
              >
                Show all {anomalies.length} audit findings
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
