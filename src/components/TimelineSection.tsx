import { useMemo, useState } from 'react';
import type { TimelineYearEntry } from '../types/filings';
import { formatINRCompact } from '../lib/filings/engine';

interface TimelineSectionProps {
  timelineYears: TimelineYearEntry[];
  useCorrectedUnit: boolean;
  selectedFy: string | null;
  onClearSelectedFy: () => void;
  onInspectFilingIds: (ids: string[], title: string) => void;
}

type FilterMode = 'all' | 'financials' | 'events' | 'flagged';

export function TimelineSection({
  timelineYears,
  useCorrectedUnit,
  selectedFy,
  onClearSelectedFy,
  onInspectFilingIds,
}: TimelineSectionProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(12);

  // Peak revenue across all years to scale proportional micro-bars
  const peakRevenue = useMemo(() => {
    let max = 0;
    for (const item of timelineYears) {
      const acc = item.account;
      if (!acc) continue;
      const rev =
        useCorrectedUnit && acc.unitAnomaly
          ? acc.unitAnomaly.correctedRevenueInr
          : acc.revenueInr ?? 0;
      if (rev > max) max = rev;
    }
    return max || 1;
  }, [timelineYears, useCorrectedUnit]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return timelineYears.filter((item) => {
      if (selectedFy && item.key !== selectedFy) return false;
      if (filter === 'financials' && !item.account && !item.isGap && !item.isMissingAccounts) return false;
      if (filter === 'events' && item.events.length === 0) return false;
      if (filter === 'flagged' && !item.hasWarning) return false;
      if (q) {
        const headline = useCorrectedUnit ? item.headlineCorrected : item.headlineReported;
        const summary = useCorrectedUnit ? item.summaryCorrected : item.summaryReported;
        const hay = `${item.label} ${headline} ${summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [timelineYears, filter, search, selectedFy, useCorrectedUnit]);

  const visible = filtered.slice(0, limit);
  const remaining = filtered.length - visible.length;

  return (
    <section id="timeline-section" className="mt-8 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-3.5">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#0F233C]">What Happened, Year by Year</h2>
          <p className="text-[13.5px] text-[#475569] mt-0.5">
            Annual performance combined with equity allotments, debt facilities, director handovers, and compliance gaps.
          </p>
        </div>
        <span className="text-xs font-medium text-[#475569] tnum">
          Showing {visible.length} of {filtered.length} period(s)
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter timeline">
          {(
            [
              ['all', 'All Years'],
              ['financials', 'Accounts'],
              ['events', 'Loans, Shares & Directors'],
              ['flagged', 'Flagged Issues'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key);
                setLimit(12);
              }}
              aria-pressed={filter === key}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                filter === key
                  ? 'bg-[#0F233C] text-white border-[#0F233C]'
                  : 'bg-white text-[#475569] border-[#DFDDD4] hover:bg-[#F0EEE8]'
              }`}
            >
              {label}
            </button>
          ))}
          {selectedFy && (
            <button
              type="button"
              onClick={onClearSelectedFy}
              className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#EBF3FB] text-[#1D5B9B] border border-[#BFD6EE] cursor-pointer"
            >
              FY {selectedFy} ×
            </button>
          )}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(20);
          }}
          placeholder="Search year, director, event…"
          aria-label="Search year-by-year timeline"
          className="w-full sm:w-64 px-3 py-1.5 text-[13px] bg-white border border-[#CBC6BB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D5B9B]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DFDDD4] rounded-xl p-6 text-center text-sm text-[#475569]">
          No years match your current filter.
        </div>
      ) : (
        <div key={filter} className="relative pl-5 sm:pl-6 flex flex-col gap-3 animate-view-enter">
          {/* Vertical Spine */}
          <div aria-hidden="true" className="absolute left-[7px] sm:left-[9px] top-5 bottom-5 w-[2px] bg-[#D6D3C9]" />

          {visible.map((item) => {
            const acc = item.account;
            const rev = acc
              ? useCorrectedUnit && acc.unitAnomaly
                ? acc.unitAnomaly.correctedRevenueInr
                : acc.revenueInr
              : null;
            const prof = acc
              ? useCorrectedUnit && acc.unitAnomaly
                ? acc.unitAnomaly.correctedProfitInr
                : acc.profitInr
              : null;

            const headline = useCorrectedUnit ? item.headlineCorrected : item.headlineReported;
            const summary = useCorrectedUnit ? item.summaryCorrected : item.summaryReported;
            const barWidthPct = rev && rev > 0 ? Math.max(4, Math.min(100, Math.round((rev / peakRevenue) * 100))) : 0;

            const nodeColor = item.hasCritical
              ? 'bg-[#B91C1C] ring-[#FDF2F2]'
              : item.hasWarning
              ? 'bg-[#B45309] ring-[#FEF7EC]'
              : item.events.some((e) => e.formKey === 'share allotment')
              ? 'bg-[#1D5B9B] ring-[#EBF3FB]'
              : 'bg-[#0F233C] ring-[#EEF2F7]';

            const itemIds = Array.from(
              new Set([acc?.id, ...item.events.map((e) => e.id)].filter((x): x is string => Boolean(x))),
            );

            return (
              <div key={item.key} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[19px] sm:-left-[21px] top-5 w-3.5 h-3.5 rounded-full ring-4 ${nodeColor}`}
                />

                <article
                  className={`rounded-xl p-4 sm:px-5 grid grid-cols-1 sm:grid-cols-[140px_minmax(0,1fr)_auto] gap-3 sm:gap-4 items-start border shadow-[0_1px_2px_rgba(15,35,60,0.04)] ${
                    item.isGap || item.isMissingAccounts
                      ? 'bg-[#FAF9F6] border-dashed border-[#B91C1C]/40'
                      : item.hasWarning
                      ? 'bg-white border-[#DFDDD4] border-l-[3px] border-l-[#B45309]'
                      : 'bg-white border-[#DFDDD4]'
                  }`}
                >
                  <div>
                    <div className="font-bold text-[15px] text-[#0F233C] tnum">{item.label}</div>
                    <div className="text-xs text-[#475569] mt-0.5">{item.sublabel}</div>
                    {itemIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onInspectFilingIds(itemIds, `${item.label} Source Filings`)}
                        className="mt-1.5 inline-flex items-center py-1 px-2 rounded bg-[#F4F3EE] border border-[#E2DFD7] font-mono text-[11px] font-semibold text-[#1D5B9B] hover:border-[#1D5B9B] cursor-pointer"
                      >
                        {itemIds.slice(0, 3).join(', ')}
                        {itemIds.length > 3 ? ` +${itemIds.length - 3}` : ''}
                      </button>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-[15px] text-[#111827]">{headline}</h3>
                    <p className="text-[13.5px] text-[#475569] mt-1 leading-relaxed">{summary}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {item.isGap && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#FDF2F2] text-[#B91C1C] border border-[#F5C2C2]">
                          Missing FY
                        </span>
                      )}
                      {!item.isGap && item.isMissingAccounts && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#FDF2F2] text-[#B91C1C] border border-[#F5C2C2]">
                          Missing Accounts &amp; Return
                        </span>
                      )}
                      {acc?.flags.includes('Revised Active') && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#EBF3FB] text-[#1D5B9B] border border-[#BFD6EE]">
                          Revised Active
                        </span>
                      )}
                      {acc?.flags.includes('Late Filing') && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#FEF7EC] text-[#B45309] border border-[#F3D5A3]">
                          Late Filing
                        </span>
                      )}
                      {acc?.unitAnomaly && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#FDF2F2] text-[#B91C1C] border border-[#F5C2C2]">
                          Unit Anomaly
                        </span>
                      )}
                      {item.events.some((e) => e.flags.includes('Impossible Date')) && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#FDF2F2] text-[#B91C1C] border border-[#F5C2C2]">
                          Impossible Loan Date
                        </span>
                      )}
                      {item.events.some((e) => e.formKey === 'director left' || e.formKey === 'director joined') && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#EEF2F7] text-[#0F233C] border border-[#C5D1E0]">
                          Leadership Change
                        </span>
                      )}
                      {item.events.some((e) => e.formKey === 'share allotment') && (
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#EBF3FB] text-[#1D5B9B] border border-[#BFD6EE]">
                          Equity Raised
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right min-w-[144px] pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#E5E3DC] flex sm:block gap-6 tnum">
                    {acc ? (
                      <>
                        <div>
                          <span className="block text-xs text-[#475569]">Revenue</span>
                          <strong className="text-[15px] text-[#0F233C]">{formatINRCompact(rev)}</strong>
                          {barWidthPct > 0 && (
                            <div className="mt-1 h-1.5 w-28 sm:ml-auto rounded-full bg-[#ECEAE4] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#0F233C] transition-all duration-300"
                                style={{ width: `${barWidthPct}%` }}
                              />
                            </div>
                          )}
                        </div>
                        <div className="sm:mt-2">
                          <span className="block text-xs text-[#475569]">Profit</span>
                          <strong
                            className={`text-[15px] ${
                              prof !== null && prof < 0 ? 'text-[#B91C1C]' : 'text-[#0F233C]'
                            }`}
                          >
                            {formatINRCompact(prof)}
                          </strong>
                        </div>
                      </>
                    ) : (
                      <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded bg-[#F0EEE8] text-[#475569] border border-[#DFDDD4]">
                        {item.isGap ? 'No Data' : 'No Accounts'}
                      </span>
                    )}
                  </div>
                </article>
              </div>
            );
          })}

          {remaining > 0 && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setLimit((prev) => prev + 20)}
                className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-[#CBC6BB] rounded-md text-[#0F233C] hover:bg-[#F0EEE8] cursor-pointer"
              >
                Show more years ({remaining} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
