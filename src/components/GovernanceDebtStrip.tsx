import { useState } from 'react';
import type { DirectorTenure, LoanRecord } from '../types/filings';
import { formatDisplayDate, formatINR } from '../lib/filings/engine';

interface GovernanceDebtStripProps {
  directorTenures: DirectorTenure[];
  loans: LoanRecord[];
  shareholderHistory: Array<{ fy: string; shareholders: number; filingId: string }>;
  initialCapitalInr: number;
  totalRaisedInr: number;
  totalSharesAllotted: number;
  onInspectFilingIds: (ids: string[], title: string) => void;
}

export function GovernanceDebtStrip({
  directorTenures,
  loans,
  shareholderHistory,
  initialCapitalInr,
  totalRaisedInr,
  totalSharesAllotted,
  onInspectFilingIds,
}: GovernanceDebtStripProps) {
  const [showAllLoans, setShowAllLoans] = useState(false);
  const [showAllDirectors, setShowAllDirectors] = useState(false);

  const visibleDirectors = showAllDirectors ? directorTenures : directorTenures.slice(0, 8);
  const visibleLoans = showAllLoans ? loans : loans.slice(0, 6);
  return (
    <section id="governance-section" className="mt-8 scroll-mt-20">
      <div className="mb-3.5">
        <h2 className="font-serif text-xl font-bold text-[#0F233C]">
          Board Tenure, Ownership &amp; Credit Facilities
        </h2>
        <p className="text-[13.5px] text-[#475569] mt-0.5">
          Chronological governance history, equity dilution, and charge registration vs. satisfaction status.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Board & Ownership Evolution */}
        <article className="bg-white border border-[#DFDDD4] rounded-xl p-5 shadow-[0_1px_3px_rgba(15,35,60,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E3DC]">
            <h3 className="font-bold text-[15px] text-[#0F233C]">Board &amp; Ownership Evolution</h3>
            {shareholderHistory.length > 0 && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#EEF2F7] text-[#0F233C] border border-[#C5D1E0] tnum">
                {shareholderHistory[0].shareholders} → {shareholderHistory[shareholderHistory.length - 1].shareholders}{' '}
                Shareholders
              </span>
            )}
          </div>

          <div className="mt-3.5 flex flex-col gap-2.5">
            {directorTenures.length === 0 ? (
              <p className="text-xs text-[#64748B]">No director records filed.</p>
            ) : (
              visibleDirectors.map((d) => (
                <div
                  key={d.name}
                  className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-lg bg-[#F4F3EE] border border-[#E5E3DC]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-md grid place-items-center text-xs font-bold shrink-0 ${
                        d.status === 'Active'
                          ? 'bg-[#0F233C] text-white'
                          : 'bg-[#E2DFD7] text-[#334155]'
                      }`}
                    >
                      {d.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[13.5px] text-[#0F233C] truncate">{d.name}</div>
                      <div className="text-xs text-[#475569] tnum">
                        {d.role} ·{' '}
                        {d.startDate ? formatDisplayDate(d.startDate) : 'Initial'} →{' '}
                        {d.endDate ? formatDisplayDate(d.endDate) : 'Present'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[11.5px] font-semibold px-2 py-0.5 rounded border ${
                        d.status === 'Active'
                          ? 'bg-[#EBF3FB] text-[#1D5B9B] border-[#BFD6EE]'
                          : 'bg-white text-[#475569] border-[#CBC6BB]'
                      }`}
                    >
                      {d.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectFilingIds(d.filingIds, `Director filings — ${d.name}`)}
                      className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded bg-white border border-[#CBC6BB] text-[#0F233C] hover:bg-[#EEF2F7] cursor-pointer"
                    >
                      {d.filingIds.join(', ')}
                    </button>
                  </div>
                </div>
              ))
            )}
            {directorTenures.length > 8 && !showAllDirectors && (
              <button
                type="button"
                onClick={() => setShowAllDirectors(true)}
                className="text-xs font-semibold text-[#1D5B9B] hover:underline text-left cursor-pointer"
              >
                Show all {directorTenures.length} director records
              </button>
            )}
          </div>

          <div className="mt-3.5 pt-3 border-t border-[#E5E3DC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] tnum">
            <span>
              <strong>Capital Mix:</strong> Initial {formatINR(initialCapitalInr)} + Allotted {formatINR(totalRaisedInr)}
              {totalSharesAllotted > 0 ? ` (${totalSharesAllotted.toLocaleString('en-IN')} shares)` : ''}
            </span>
          </div>
        </article>

        {/* Credit & Charge Lifecycle */}
        <article className="bg-white border border-[#DFDDD4] rounded-xl p-5 shadow-[0_1px_3px_rgba(15,35,60,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E3DC]">
            <h3 className="font-bold text-[15px] text-[#0F233C]">Credit &amp; Charge Register</h3>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#F4F3EE] text-[#475569] border border-[#DFDDD4] tnum">
              {loans.length} {loans.length === 1 ? 'Facility' : 'Facilities'}
            </span>
          </div>

          <div className="mt-3.5 flex flex-col gap-3">
            {loans.length === 0 ? (
              <p className="text-xs text-[#475569]">No registered charges or bank loans recorded in this filing extract.</p>
            ) : (
              visibleLoans.map((loan, idx) => {
                const isDisputed = loan.status === 'Disputed Chronology';
                const statusCls = isDisputed
                  ? 'bg-[#FDF2F2] text-[#B91C1C] border-[#F5C2C2]'
                  : loan.status === 'Open Charge'
                  ? 'bg-[#FEF7EC] text-[#B45309] border-[#F3D5A3]'
                  : 'bg-[#EBF3FB] text-[#1D5B9B] border-[#BFD6EE]';

                const ids = [loan.registeredId, loan.repaidId].filter((x): x is string => Boolean(x));

                return (
                  <div
                    key={`${loan.lender}-${idx}`}
                    className={`p-3.5 rounded-lg border ${
                      isDisputed
                        ? 'bg-[#FDF2F2]/60 border-[#F5C2C2]'
                        : 'bg-[#F4F3EE] border-[#E5E3DC]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-[14px] text-[#0F233C]">{loan.lender}</span>
                        <span className="ml-2 text-sm font-bold text-[#111827] tnum">
                          {formatINR(loan.amountInr)}
                        </span>
                      </div>
                      <span className={`text-[11.5px] font-semibold px-2 py-0.5 rounded border ${statusCls}`}>
                        {loan.status}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-[#475569] tnum">
                      <div>
                        <span className="block text-[11px] text-[#64748B]">Charge Registered (CHG-1)</span>
                        <strong>{loan.registeredDate ? formatDisplayDate(loan.registeredDate) : '—'}</strong>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#64748B]">Charge Repaid (CHG-4)</span>
                        <strong className={isDisputed ? 'text-[#B91C1C]' : ''}>
                          {loan.repaidDate ? formatDisplayDate(loan.repaidDate) : 'Open / Unsatisfied'}
                        </strong>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-[#334155] leading-relaxed">{loan.note}</p>

                    {ids.length > 0 && (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => onInspectFilingIds(ids, `Loan filings — ${loan.lender}`)}
                          className="font-mono text-[11px] font-semibold px-2.5 py-1.5 rounded bg-white border border-[#CBC6BB] text-[#0F233C] hover:bg-[#EEF2F7] cursor-pointer"
                        >
                          Inspect {ids.join(' & ')} Raw JSON
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {loans.length > 6 && !showAllLoans && (
              <button
                type="button"
                onClick={() => setShowAllLoans(true)}
                className="text-xs font-semibold text-[#1D5B9B] hover:underline text-left cursor-pointer"
              >
                Show all {loans.length} credit facilities
              </button>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
