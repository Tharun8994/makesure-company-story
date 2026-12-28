import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Copy, Download, FileJson, Printer, RotateCcw } from 'lucide-react';
import type { AnalysisResult, AuditAnomaly, AuditDiffItem, NormalizedFiling } from '../types/filings';
import { formatDisplayDate, formatINR, formatINRCompact } from '../lib/filings/engine';
import { AuditLoader } from '../components/AuditLoader';
import { RevenueProfitChart } from '../components/RevenueProfitChart';
import { GovernanceDebtStrip } from '../components/GovernanceDebtStrip';
import { TimelineSection } from '../components/TimelineSection';
import { AuditSection } from '../components/AuditSection';
import { LedgerTable } from '../components/LedgerTable';
import { ErrorStateCard } from '../components/ErrorStateCard';
import { EvidenceDialog } from '../components/EvidenceDialog';

interface DossierPageProps {
  analysis: AnalysisResult;
  isAuditing: boolean;
  pendingMeta?: { companyName?: string; recordCount?: number };
  onBackHome: () => void;
  onOpenAnalyzer: () => void;
  onResetTarangini: () => void;
}

export function DossierPage({
  analysis,
  isAuditing,
  pendingMeta,
  onBackHome,
  onOpenAnalyzer,
  onResetTarangini,
}: DossierPageProps) {
  const [useCorrectedUnit, setUseCorrectedUnit] = useState(true);
  const [selectedFy, setSelectedFy] = useState<string | null>(null);
  const [highlightIds, setHighlightIds] = useState<string[]>([]);
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle');

  const [evidenceModal, setEvidenceModal] = useState<{
    open: boolean;
    title: string;
    records: NormalizedFiling[];
    diff?: AuditDiffItem;
  }>({ open: false, title: '', records: [] });

  useEffect(() => {
    setUseCorrectedUnit(true);
    setSelectedFy(null);
    setHighlightIds([]);
  }, [analysis]);

  const sparkline = useMemo(() => {
    if (analysis.status !== 'ok') return null;
    const pts = analysis.chartPoints.filter((p) => !p.isGap);
    if (pts.length < 2) return null;
    const vals = pts.map((p) => (useCorrectedUnit ? p.revenueCorrected : p.revenueReported) ?? 0);
    const max = Math.max(...vals);
    const min = Math.min(...vals);
    const span = max - min || 1;
    const w = 112;
    const h = 28;
    const coords = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return { d: `M ${coords.join(' L ')}`, w, h };
  }, [analysis, useCorrectedUnit]);

  if (isAuditing) {
    return <AuditLoader companyName={pendingMeta?.companyName} recordCount={pendingMeta?.recordCount} />;
  }

  if (analysis.status !== 'ok') {
    return (
      <div className="animate-view-enter">
        <ErrorStateCard
          result={analysis}
          onLoadTarangini={onResetTarangini}
          onOpenAnalyzer={onOpenAnalyzer}
        />
      </div>
    );
  }

  const res = analysis;
  const beats = res.getStoryBeats(useCorrectedUnit);

  const latestRev = res.latestAcc
    ? useCorrectedUnit && res.latestAcc.unitAnomaly
      ? res.latestAcc.unitAnomaly.correctedRevenueInr
      : res.latestAcc.revenueInr
    : null;

  const latestProf = res.latestAcc
    ? useCorrectedUnit && res.latestAcc.unitAnomaly
      ? res.latestAcc.unitAnomaly.correctedProfitInr
      : res.latestAcc.profitInr
    : null;

  const prevRev = res.prevAcc
    ? useCorrectedUnit && res.prevAcc.unitAnomaly
      ? res.prevAcc.unitAnomaly.correctedRevenueInr
      : res.prevAcc.revenueInr
    : null;

  let yoyText = 'Latest fiscal year';
  if (latestRev !== null && prevRev && prevRev > 0) {
    const pct = ((latestRev - prevRev) / prevRev) * 100;
    const sign = pct >= 0 ? '+' : '';
    yoyText = `${sign}${pct.toFixed(1)}% vs FY ${res.prevAcc?.financialYear ?? res.prevAcc?.derivedFy ?? 'Prior'}`;
  }

  const marginPct =
    latestRev !== null && latestRev > 0 && latestProf !== null
      ? Number(((latestProf / latestRev) * 100).toFixed(1))
      : null;

  const totalCapital = res.initialCapitalInr + res.totalRaisedInr;
  const initialPct = totalCapital > 0 ? Math.max(4, Math.round((res.initialCapitalInr / totalCapital) * 100)) : 50;
  const raisedPct = totalCapital > 0 ? 100 - initialPct : 50;

  const openEvidenceForIds = (ids: string[], title: string, diff?: AuditDiffItem) => {
    const matched = res.allParsedRecords.filter((r) => ids.includes(r.id));
    setEvidenceModal({ open: true, title, records: matched, diff });
  };

  const handleInspectAnomaly = (a: AuditAnomaly) => {
    openEvidenceForIds(a.filingIds, a.title, a.diff);
  };

  const handleJumpToLedger = (ids: string[]) => {
    setSelectedFy(null);
    setHighlightIds(ids);
    document.getElementById('ledger-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCopyBrief = async () => {
    const text = res.buildExecutivePlainText(useCorrectedUnit);
    try {
      await navigator.clipboard.writeText(text);
      setCopied('copied');
      window.setTimeout(() => setCopied('idle'), 2000);
    } catch {
      setCopied('failed');
      window.setTimeout(() => setCopied('idle'), 2500);
    }
  };

  const handleExportCleanJson = () => {
    const exportPayload = {
      company: res.company,
      exportedAt: new Date().toISOString(),
      unitMode: useCorrectedUnit ? 'corrected' : 'as_reported',
      directors: res.directorTenures,
      loans: res.loans,
      auditSummary: res.severityCounts,
      anomalies: res.anomalies,
      normalizedFilings: res.records.map((r) => ({
        id: r.id,
        form: r.form,
        filedIso: r.filedIso,
        financialYear: r.financialYear,
        ...(r.revenueInr !== null
          ? {
              revenueInr:
                useCorrectedUnit && r.unitAnomaly ? r.unitAnomaly.correctedRevenueInr : r.revenueInr,
              profitInr:
                useCorrectedUnit && r.unitAnomaly ? r.unitAnomaly.correctedProfitInr : r.profitInr,
            }
          : {}),
        ...(r.unitAnomaly ? { unitAnomaly: r.unitAnomaly } : {}),
        ...(r.capitalInr !== null ? { capitalInr: r.capitalInr } : {}),
        ...(r.shares !== null ? { shares: r.shares } : {}),
        ...(r.raisedInr !== null ? { raisedInr: r.raisedInr } : {}),
        ...(r.lender ? { lender: r.lender } : {}),
        ...(r.amountInr !== null ? { amountInr: r.amountInr } : {}),
        ...(r.shareholders !== null ? { shareholders: r.shareholders } : {}),
        ...(r.directors ? { directors: r.directors } : {}),
        ...(r.directorName ? { directorName: r.directorName } : {}),
        statusTag: r.statusTag,
        flags: r.flags,
      })),
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${res.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-makesure-audit.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasCritical = res.severityCounts.critical > 0;
  const totalIssues = res.anomalies.length;
  const disputedLoan = res.loans.find((l) => l.status === 'Disputed Chronology');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="mb-3 print:hidden">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to MakeSure Home</span>
        </button>
      </div>

      {/* Compact Workspace Action & Section Jump Bar — single row at 1440px, clean no-scrollbar swipe on mobile */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5 mb-4 print:hidden">
        <div className="relative min-w-0">
          <nav
            aria-label="Dossier sections"
            className="no-scrollbar flex items-center gap-1.5 text-xs font-semibold flex-nowrap overflow-x-auto pr-6 xl:pr-0"
          >
            {[
              ['#story-section', 'Story & KPIs'],
              ['#financials-section', 'Financials'],
              ['#governance-section', 'Board & Debt'],
              ['#timeline-section', 'Year-by-Year'],
              ['#audit-section', hasCritical ? `Audit (${res.severityCounts.critical} Critical)` : `Audit (${totalIssues})`],
              ['#ledger-section', 'Ledger'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                {label}
              </a>
            ))}
          </nav>
          <div
            aria-hidden="true"
            className="xl:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-[#F8FAFC] to-transparent"
          />
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer transition-colors whitespace-nowrap"
          >
            {copied === 'copied' ? <Check className="w-3.5 h-3.5 text-[#1D4ED8]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>
              {copied === 'copied' ? 'Copied' : copied === 'failed' ? 'Use Print' : 'Copy Brief'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportCleanJson}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Clean JSON</span>
          </button>
          <button
            type="button"
            onClick={onOpenAnalyzer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] cursor-pointer transition-colors whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Analyze JSON</span>
          </button>
          <button
            type="button"
            onClick={onResetTarangini}
            aria-label="Reload Tarangini sample"
            title="Reload Tarangini sample"
            className="inline-flex items-center justify-center p-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Global Unit-Anomaly Sync Banner above the fold */}
      {res.hasUnitAnomaly && res.primaryUnitAnomaly && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 bg-[#FEF7EC] border border-[#F3D5A3] rounded-xl px-4 py-2.5 text-xs sm:text-[13px] text-[#7C3708] print:hidden">
          <div>
            <strong>Unit Anomaly Active ({res.primaryUnitAnomaly.filingId}, FY {res.primaryUnitAnomaly.fy}):</strong>{' '}
            Metrics &amp; story currently reflect{' '}
            <strong>
              {useCorrectedUnit
                ? `Corrected (${formatINR(res.primaryUnitAnomaly.info.correctedRevenueInr)})`
                : `As Reported (${formatINR(res.primaryUnitAnomaly.info.reportedRevenueInr)})`}
            </strong>.
          </div>
          <div className="inline-flex bg-white border border-[#F3D5A3] rounded-md p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setUseCorrectedUnit(true)}
              aria-pressed={useCorrectedUnit}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                useCorrectedUnit ? 'bg-[#0F233C] text-white' : 'text-[#7C3708]'
              }`}
            >
              Corrected
            </button>
            <button
              type="button"
              onClick={() => setUseCorrectedUnit(false)}
              aria-pressed={!useCorrectedUnit}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                !useCorrectedUnit ? 'bg-[#0F233C] text-white' : 'text-[#7C3708]'
              }`}
            >
              As Reported
            </button>
          </div>
        </div>
      )}

      {/* Executive Story Hero */}
      <section
        id="story-section"
        aria-label="Company executive story"
        className="bg-gradient-to-br from-white via-[#F8FAFF] to-[#FFFBEB] border border-[#BFDBFE] border-t-4 border-t-[#1D4ED8] rounded-2xl p-5 sm:p-7 shadow-[0_10px_30px_-14px_rgba(29,78,216,0.14)] grid grid-cols-1 lg:grid-cols-[minmax(0,1.72fr)_minmax(265px,1fr)] gap-6 items-start scroll-mt-20"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded border ${
                hasCritical
                  ? 'bg-[#FDF2F2] text-[#B91C1C] border-[#F5C2C2]'
                  : 'bg-[#EEF2F7] text-[#0F233C] border-[#C5D1E0]'
              }`}
            >
              {hasCritical ? `Audit Flagged · ${res.severityCounts.critical} Critical` : 'Normalized Dossier'}
            </span>
            {res.spanYears > 0 && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#F0EEE8] text-[#334155] border border-[#DFDDD4] tnum">
                {res.spanYears}-Year Record
              </span>
            )}
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#F0EEE8] text-[#334155] border border-[#DFDDD4] tnum">
              {res.cleanCount} Clean Filings ({res.rawCount} Raw)
            </span>
            {res.sourceNote && (
              <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-[#F0EEE8] text-[#475569] border border-[#DFDDD4] break-words">
                {res.sourceNote}
              </span>
            )}
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F233C] tracking-tight break-words">
            {res.company}
          </h1>
          <p className="mt-1.5 text-sm font-semibold text-[#1D5B9B] tnum">{beats.headline}</p>

          {/* 3 Scannable Narrative Beats instead of a single wall of text */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 text-[14px] text-[#334155] leading-relaxed">
            <div className="p-3 rounded-lg bg-[#F8F7F3] border border-[#E5E3DC]">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#0F233C]">
                1. Growth &amp; Profitability
              </span>
              <p className="mt-0.5">{beats.growthBeat}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#F8F7F3] border border-[#E5E3DC]">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#1D5B9B]">
                2. Capital &amp; Debt Posture
              </span>
              <p className="mt-0.5">{beats.capitalDebtBeat}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#F8F7F3] border border-[#E5E3DC]">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#B45309]">
                3. Governance &amp; Audit Takeaways
              </span>
              <p className="mt-0.5">{beats.governanceAuditBeat}</p>
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#E5E3DC] flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-[#475569]">
            <span>
              <strong className="text-[#111827]">Active Directors:</strong> {res.directors.join(', ') || 'Not listed'}
            </span>
            {res.latestShareholders !== null && (
              <span>
                <strong className="text-[#111827]">Shareholders:</strong> {res.latestShareholders} (FY{' '}
                {res.latestShareholdersFy})
              </span>
            )}
            {res.incorporationDate && (
              <span>
                <strong className="text-[#111827]">Incorporated:</strong> {formatDisplayDate(res.incorporationDate)}
              </span>
            )}
          </div>
        </div>

        {/* Filing Health Check Aside */}
        <aside aria-label="Data audit summary" className="bg-[#F0EEE8] border border-[#DFDDD4] rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-bold text-[#0F233C]">Filing Health Check</span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded border tnum ${
                hasCritical
                  ? 'bg-[#FDF2F2] text-[#B91C1C] border-[#F5C2C2]'
                  : totalIssues > 0
                  ? 'bg-[#FEF7EC] text-[#B45309] border-[#F3D5A3]'
                  : 'bg-[#EBF3FB] text-[#1D5B9B] border-[#BFD6EE]'
              }`}
            >
              {totalIssues} {totalIssues === 1 ? 'Finding' : 'Findings'}
            </span>
          </div>

          {/* Segmented Audit Severity Bar */}
          {totalIssues > 0 && (
            <div className="mt-3 h-2 w-full rounded-full overflow-hidden flex bg-white border border-[#DFDDD4]">
              {res.severityCounts.critical > 0 && (
                <div
                  style={{ width: `${(res.severityCounts.critical / totalIssues) * 100}%` }}
                  className="bg-[#B91C1C]"
                  title={`${res.severityCounts.critical} Critical`}
                />
              )}
              {res.severityCounts.warning > 0 && (
                <div
                  style={{ width: `${(res.severityCounts.warning / totalIssues) * 100}%` }}
                  className="bg-[#B45309]"
                  title={`${res.severityCounts.warning} Warning`}
                />
              )}
              {res.severityCounts.info > 0 && (
                <div
                  style={{ width: `${(res.severityCounts.info / totalIssues) * 100}%` }}
                  className="bg-[#1D5B9B]"
                  title={`${res.severityCounts.info} Auto-Standardized`}
                />
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 mt-3">
            {res.severityCounts.critical > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#FDF2F2] text-[#B91C1C] border border-[#F5C2C2] tnum">
                {res.severityCounts.critical} Critical Risk
              </span>
            )}
            {res.severityCounts.warning > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#FEF7EC] text-[#B45309] border border-[#F3D5A3] tnum">
                {res.severityCounts.warning} Warning
              </span>
            )}
            {res.severityCounts.info > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#EBF3FB] text-[#1D5B9B] border border-[#BFD6EE] tnum">
                {res.severityCounts.info} Auto-Standardized
              </span>
            )}
          </div>

          <p className="mt-2.5 text-xs text-[#475569] leading-relaxed">
            Critical risks require CA/legal review. Auto-standardized items reconcile dates, units, and duplicates transparently.
          </p>

          <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
            <a href="#audit-section" className="text-[#1D5B9B] hover:underline">
              Inspect findings ↓
            </a>
            <button
              type="button"
              onClick={() =>
                openEvidenceForIds(
                  res.allParsedRecords.slice(0, 25).map((r) => r.id),
                  `Raw MCA Input Preview (${res.company})`,
                )
              }
              className="text-[#0F233C] hover:underline cursor-pointer"
            >
              Compare Raw JSON
            </button>
          </div>
        </aside>
      </section>

      {/* Micro-Visual KPI Strip */}
      <section
        aria-label="Key financial and governance metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4"
      >
        <motion.article
          whileHover={{ y: -3 }}
          className="bg-white border border-[#DBEAFE] border-t-[3px] border-t-[#1D4ED8] rounded-xl p-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[#1E40AF]">
                Latest Revenue{' '}
                {res.latestAcc
                  ? `(FY ${res.latestAcc.financialYear ?? res.latestAcc.derivedFy ?? 'Unknown'})`
                  : ''}
              </div>
              <div className="mt-1 text-2xl font-bold text-[#0F172A] tnum">
                {latestRev !== null ? formatINRCompact(latestRev) : '—'}
              </div>
            </div>
            {sparkline && (
              <svg width={sparkline.w} height={sparkline.h} viewBox={`0 0 ${sparkline.w} ${sparkline.h}`} aria-hidden="true">
                <path d={sparkline.d} fill="none" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <div className="mt-1.5 text-xs text-[#475569] tnum">{yoyText}</div>
        </motion.article>

        <motion.article
          whileHover={{ y: -3 }}
          className="bg-white border border-[#BAE6FD] border-t-[3px] border-t-[#0284C7] rounded-xl p-4 shadow-xs"
        >
          <div className="text-xs font-semibold text-[#0369A1]">Latest Net Profit</div>
          <div
            className={`mt-1 text-2xl font-bold tnum ${
              latestProf !== null && latestProf < 0 ? 'text-[#E11D48]' : 'text-[#0F172A]'
            }`}
          >
            {latestProf !== null ? formatINRCompact(latestProf) : '—'}
          </div>
          {marginPct !== null ? (
            <div className="mt-2">
              <div className="flex justify-between text-[11.5px] text-[#475569] tnum mb-1">
                <span>Net Margin</span>
                <strong className={marginPct < 0 ? 'text-[#E11D48]' : 'text-[#0284C7]'}>{marginPct}%</strong>
              </div>
              <div className="h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className={`h-full rounded-full ${marginPct < 0 ? 'bg-[#E11D48]' : 'bg-[#0284C7]'}`}
                  style={{ width: `${Math.min(100, Math.max(6, Math.abs(marginPct) * 3))}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="mt-1.5 text-xs text-[#475569]">Margin unavailable</div>
          )}
        </motion.article>

        <motion.article
          whileHover={{ y: -3 }}
          className="bg-white border border-[#FDE68A] border-t-[3px] border-t-[#D97706] rounded-xl p-4 shadow-xs"
        >
          <div className="text-xs font-semibold text-[#B45309]">Equity Funding Tracked</div>
          <div className="mt-1 text-2xl font-bold text-[#0F172A] tnum">{formatINR(totalCapital)}</div>
          <div className="mt-2 h-1.5 rounded-full overflow-hidden flex bg-[#FEF3C7]">
            <div style={{ width: `${initialPct}%` }} className="bg-[#D97706]" title="Initial Capital" />
            <div style={{ width: `${raisedPct}%` }} className="bg-[#1D4ED8]" title="Allotted Equity" />
          </div>
          <div className="mt-1 text-[11.5px] text-[#475569] tnum">
            Initial {formatINR(res.initialCapitalInr)} · Raised {formatINR(res.totalRaisedInr)}
          </div>
        </motion.article>

        <motion.article
          whileHover={{ y: -3 }}
          className="bg-white border border-[#FECDD3] border-t-[3px] border-t-[#E11D48] rounded-xl p-4 shadow-xs"
        >
          <div className="text-xs font-semibold text-[#BE123C]">Board &amp; Debt Posture</div>
          <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
            {res.directorTenures
              .filter((d) => d.status === 'Active')
              .map((d) => (
                <span
                  key={d.name}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#1E3A8A]"
                >
                  <span className="w-4 h-4 rounded-xs bg-[#1D4ED8] text-white text-[9px] grid place-items-center">
                    {d.initials}
                  </span>
                  {d.name}
                </span>
              ))}
          </div>
          <div className="mt-2 text-xs text-[#475569] tnum">
            {disputedLoan ? (
              <span className="text-[#E11D48] font-semibold">
                {formatINR(disputedLoan.amountInr)} Loan — Disputed Repayment Date
              </span>
            ) : res.loans.length > 0 ? (
              `${res.loans.length} loan facility recorded`
            ) : (
              'No debt charges filed'
            )}
          </div>
        </motion.article>
      </section>

      {/* Revenue & Profit Chart */}
      <section id="financials-section" className="mt-8 scroll-mt-20">
        <div className="mb-3.5">
          <h2 className="font-serif text-xl font-bold text-[#0F233C]">How Revenue and Profit Changed</h2>
          <p className="text-[13.5px] text-[#475569] mt-0.5">
            All amounts normalized across rupees, lakhs, and crores. Click any year to cross-filter Timeline and Ledger.
          </p>
        </div>
        <RevenueProfitChart
          points={res.chartPoints}
          useCorrectedUnit={useCorrectedUnit}
          selectedFy={selectedFy}
          onSelectFy={setSelectedFy}
        />
      </section>

      <GovernanceDebtStrip
        directorTenures={res.directorTenures}
        loans={res.loans}
        shareholderHistory={res.shareholderHistory}
        initialCapitalInr={res.initialCapitalInr}
        totalRaisedInr={res.totalRaisedInr}
        totalSharesAllotted={res.totalSharesAllotted}
        onInspectFilingIds={(ids, title) => openEvidenceForIds(ids, title)}
      />

      <TimelineSection
        timelineYears={res.timelineYears}
        useCorrectedUnit={useCorrectedUnit}
        selectedFy={selectedFy}
        onClearSelectedFy={() => setSelectedFy(null)}
        onInspectFilingIds={(ids, title) => openEvidenceForIds(ids, title)}
      />

      <AuditSection
        anomalies={res.anomalies}
        onInspectAnomaly={handleInspectAnomaly}
        onJumpToLedgerIds={handleJumpToLedger}
      />

      <LedgerTable
        records={res.allParsedRecords}
        selectedFy={selectedFy}
        highlightIds={highlightIds}
        onClearHighlights={() => {
          setHighlightIds([]);
          setSelectedFy(null);
        }}
        onInspectRecord={(r) => openEvidenceForIds([r.id], `${r.id} · ${r.form}`)}
      />

      <EvidenceDialog
        open={evidenceModal.open}
        title={evidenceModal.title}
        records={evidenceModal.records}
        diff={evidenceModal.diff}
        onClose={() => setEvidenceModal((prev) => ({ ...prev, open: false }))}
      />
    </motion.div>
  );
}
