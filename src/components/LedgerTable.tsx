import { useEffect, useMemo, useState } from 'react';
import type { NormalizedFiling } from '../types/filings';
import { formatINR } from '../lib/filings/engine';

interface LedgerTableProps {
  records: NormalizedFiling[];
  selectedFy: string | null;
  highlightIds: string[];
  onClearHighlights: () => void;
  onInspectRecord: (record: NormalizedFiling) => void;
}

export function LedgerTable({
  records,
  selectedFy,
  highlightIds,
  onClearHighlights,
  onInspectRecord,
}: LedgerTableProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const pageSize = 20;

  useEffect(() => {
    if (highlightIds.length > 0 || selectedFy) {
      setExpanded(true);
      setPage(1);
    }
  }, [highlightIds, selectedFy]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedFy && r.financialYear !== selectedFy && r.derivedFy !== selectedFy) {
        return false;
      }
      if (highlightIds.length > 0 && !highlightIds.includes(r.id)) {
        return false;
      }
      if (!q) return true;
      return `${r.id} ${r.form} ${r.financialYear ?? ''} ${r.filedRaw ?? ''} ${r.statusTag} ${r.flags.join(' ')} ${r.note ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [records, search, selectedFy, highlightIds]);

  const effectiveLimit = expanded ? pageSize : 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveLimit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * effectiveLimit;
  const pageRows = filtered.slice(start, start + effectiveLimit);

  return (
    <section id="ledger-section" className="mt-8 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3.5">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#0F233C]">
            Complete Filing Ledger ({records.length} Records)
          </h2>
          <p className="text-[13.5px] text-[#475569] mt-0.5">
            Raw vs. standardized dates, normalized INR values, and duplicate/superseded status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {(highlightIds.length > 0 || selectedFy) && (
            <button
              type="button"
              onClick={onClearHighlights}
              className="px-2.5 py-1.5 rounded-md bg-[#EBF3FB] border border-[#BFD6EE] text-xs font-semibold text-[#1D5B9B] cursor-pointer"
            >
              Show All Filings ×
            </button>
          )}
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by ID, form, or FY…"
            aria-label="Filter filings table"
            className="w-full sm:w-64 px-3 py-1.5 text-[13px] bg-white border border-[#CBC6BB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D5B9B]"
          />
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Complete filing ledger"
        className="ledger-wrapper bg-white border border-[#DFDDD4] rounded-xl focus-visible:ring-2 focus-visible:ring-[#1D5B9B]"
      >
        <table className="ledger-table text-[13px]">
          <thead className="bg-[#F0EEE8] text-[#334155]">
            <tr>
              <th scope="col" className="px-3.5 py-2.5 text-left text-xs font-bold border-b border-[#DFDDD4] whitespace-nowrap">Filing ID</th>
              <th scope="col" className="px-3.5 py-2.5 text-left text-xs font-bold border-b border-[#DFDDD4] whitespace-nowrap">Form</th>
              <th scope="col" className="px-3.5 py-2.5 text-left text-xs font-bold border-b border-[#DFDDD4] whitespace-nowrap">Raw Date → Normalized</th>
              <th scope="col" className="px-3.5 py-2.5 text-left text-xs font-bold border-b border-[#DFDDD4] whitespace-nowrap">FY</th>
              <th scope="col" className="px-3.5 py-2.5 text-left text-xs font-bold border-b border-[#DFDDD4] whitespace-nowrap">Details / Normalized Value</th>
              <th scope="col" className="px-3.5 py-2.5 text-left text-xs font-bold border-b border-[#DFDDD4] whitespace-nowrap">Audit Status</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#475569]">
                  No filings match your search.
                </td>
              </tr>
            ) : (
              pageRows.map((r, idx) => {
                let details = '—';
                if (r.formKey === 'accounts') {
                  details = `Rev ${formatINR(r.revenueInr)} · Profit ${formatINR(r.profitInr)} (raw: ${r.rawRevenue ?? '—'} ${r.unit ?? ''})`;
                } else if (r.formKey === 'incorporation') {
                  details = `Capital ${formatINR(r.capitalInr)} · ${(r.directors ?? []).join(', ')}`;
                } else if (r.formKey === 'annual return') {
                  details = `${r.shareholders ?? '—'} shareholders`;
                } else if (r.formKey === 'share allotment') {
                  details = `${(r.shares ?? 0).toLocaleString('en-IN')} shares · Raised ${formatINR(r.raisedInr)}`;
                } else if (r.formKey.startsWith('loan')) {
                  details = `${r.lender ?? 'Lender'} · ${formatINR(r.amountInr)}`;
                } else if (r.directorName) {
                  details = r.directorName;
                } else if (r.note || r.amountInr !== null) {
                  details = [r.note, r.amountInr !== null ? formatINR(r.amountInr) : null].filter(Boolean).join(' · ');
                }

                const isCritical =
                  r.statusTag.startsWith('Duplicate') ||
                  r.flags.includes('Impossible Date') ||
                  r.flags.includes('Unit Mismatch?');
                const isWarning = r.statusTag === 'Superseded' || r.flags.includes('Late Filing');
                const isRevised = r.flags.includes('Revised Active');

                const statusCls = isCritical
                  ? 'bg-[#FDF2F2] text-[#B91C1C] border-[#F5C2C2]'
                  : isWarning
                  ? 'bg-[#FEF7EC] text-[#B45309] border-[#F3D5A3]'
                  : isRevised
                  ? 'bg-[#EBF3FB] text-[#1D5B9B] border-[#BFD6EE]'
                  : 'bg-[#EEF2F7] text-[#0F233C] border-[#C5D1E0]';

                const statusText = [r.statusTag, ...r.flags.filter((f) => f !== r.statusTag)].join(' · ');

                return (
                  <tr
                    key={`${r.id}-${idx}`}
                    className="group hover:bg-[#F4F6FA] transition-colors"
                  >
                    <th scope="row" className="px-3.5 py-2.5 text-left font-mono text-xs font-semibold bg-white group-hover:bg-[#F4F6FA] border-b border-[#E5E3DC] transition-colors">
                      <button
                        type="button"
                        onClick={() => onInspectRecord(r)}
                        className="inline-flex items-center gap-1.5 py-1 text-[#1D5B9B] hover:underline cursor-pointer"
                        aria-label={`Inspect raw JSON for ${r.id}`}
                      >
                        <span>{r.id}</span>
                        <span className="sm:hidden text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded bg-[#EBF3FB] border border-[#BFD6EE]">
                          Inspect
                        </span>
                      </button>
                    </th>
                    <td data-label="Form" className="px-3.5 py-2.5 border-b border-[#E5E3DC] text-[#111827]">
                      {r.form}
                    </td>
                    <td data-label="Raw Date → Normalized" className="px-3.5 py-2.5 border-b border-[#E5E3DC] tnum text-[#475569]">
                      {r.filedRaw ?? '—'} → {r.filedIso ?? 'Invalid'}
                    </td>
                    <td data-label="FY" className="px-3.5 py-2.5 border-b border-[#E5E3DC] tnum text-[#334155]">
                      {r.financialYear ?? '—'}
                    </td>
                    <td data-label="Details" className="px-3.5 py-2.5 border-b border-[#E5E3DC] tnum text-[#334155]">
                      {details}
                    </td>
                    <td data-label="Audit Status" className="px-3.5 py-2.5 border-b border-[#E5E3DC]">
                      <span className={`inline-block text-[11.5px] font-semibold px-2 py-0.5 rounded border ${statusCls}`}>
                        {statusText}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 mt-3 text-[13px] text-[#475569]">
        <div className="flex items-center gap-3">
          <span className="tnum">
            Showing {filtered.length === 0 ? 0 : start + 1}–{Math.min(start + effectiveLimit, filtered.length)} of {filtered.length} rows
          </span>
          {!expanded && filtered.length > 8 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="text-xs font-semibold text-[#1D5B9B] hover:underline cursor-pointer"
            >
              Expand full table ({filtered.length} rows)
            </button>
          )}
        </div>
        {(expanded || totalPages > 1) && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 text-xs font-semibold bg-white border border-[#CBC6BB] rounded text-[#0F233C] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="tnum text-xs font-semibold">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 text-xs font-semibold bg-white border border-[#CBC6BB] rounded text-[#0F233C] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
