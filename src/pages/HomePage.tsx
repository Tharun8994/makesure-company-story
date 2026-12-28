import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, FileJson, FileText, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react';
import { TARANGINI_RAW_DATA } from '../data/tarangini';
import { analyzeCompanyFilings, formatINRCompact } from '../lib/filings/engine';
import { MakeSureHeroIllustration } from '../components/MakeSureHeroIllustration';
import { TaranginiShowcaseVisual } from '../components/TaranginiShowcaseVisual';

interface HomePageProps {
  onOpenTarangini: () => void;
  onOpenAnalyzer: () => void;
}

export function HomePage({ onOpenTarangini, onOpenAnalyzer }: HomePageProps) {
  const tarangini = useMemo(() => analyzeCompanyFilings(TARANGINI_RAW_DATA), []);

  const latestRev =
    tarangini.status === 'ok' && tarangini.latestAcc ? formatINRCompact(tarangini.latestAcc.revenueInr) : '₹11.25 Cr';
  const latestProf =
    tarangini.status === 'ok' && tarangini.latestAcc ? formatINRCompact(tarangini.latestAcc.profitInr) : '₹1.02 Cr';
  const criticalCount = tarangini.status === 'ok' ? tarangini.severityCounts.critical : 3;
  const totalFindings = tarangini.status === 'ok' ? tarangini.anomalies.length : 9;

  return (
    <div className="space-y-8">
      {/* 1. Colorful Animated MakeSure Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-[#F8FAFF] to-[#FFFBEB] border border-[#DBEAFE] p-6 sm:p-10 shadow-[0_12px_36px_-14px_rgba(29,78,216,0.14)]">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,1fr)] gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
              <span>MakeSure · Corporate Filing Intelligence</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-[42px] font-bold text-[#0F172A] leading-[1.14] tracking-tight">
              Turn messy MCA filings into a{' '}
              <span className="bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] bg-clip-text text-transparent">
                verified company story
              </span>{' '}
              in sixty seconds.
            </h1>

            <p className="mt-4 text-[15.5px] sm:text-base text-[#334155] leading-relaxed max-w-xl">
              MakeSure transforms raw statutory JSON filings—Accounts, Annual Returns, Share Allotments, Loans, and
              Director changes—into clear financial charts, year-by-year milestones, and an honest audit of hidden errors
              for business owners, Chartered Accountants, and corporate lawyers.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onOpenTarangini}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white text-sm font-semibold shadow-md shadow-blue-900/15 hover:shadow-lg cursor-pointer transition-shadow"
              >
                <span>View Tarangini Sample Story</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onOpenAnalyzer}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#BFDBFE] text-[#1E3A8A] text-sm font-semibold hover:bg-[#EFF6FF] cursor-pointer transition-colors"
              >
                <FileJson className="w-4 h-4 text-[#0284C7]" />
                <span>Dump &amp; Analyze Your JSON</span>
              </motion.button>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
                Normalizes Rupees, Lakhs &amp; Crores
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D97706]" />
                Catches Duplicates &amp; Unit Typos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" />
                Instant Custom JSON Upload
              </span>
            </div>
          </motion.div>

          <MakeSureHeroIllustration />
        </div>
      </section>

      {/* 2. Featured Pre-Built Sample Company: Tarangini Packaging Private Limited */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        aria-label="Featured sample company"
        className="rounded-2xl bg-white border border-[#DBEAFE] p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-[minmax(280px,0.95fr)_minmax(0,1.25fr)] gap-7 items-center"
      >
        <TaranginiShowcaseVisual />

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
              Pre-Loaded Live Dossier
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#E11D48] border border-[#FECDD3] tnum">
              {criticalCount} Critical Flags · {totalFindings} Findings
            </span>
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Tarangini Packaging Private Limited
          </h2>
          <p className="mt-2.5 text-[14.5px] text-[#475569] leading-relaxed">
            Explore a complete 9-year corporate record (2016–2025). Watch how MakeSure turns 19 messy filings into a
            clear growth arc—from ₹18.4 L revenue to ₹11.25 Cr—while catching a duplicate FY 2018-19 entry, a revised
            2021-22 statement, a missing 2020-21 accounts year, an impossible 2019 loan repayment date, and a 100× unit typo.
          </p>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 tnum">
            <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE]">
              <span className="block text-[11px] font-semibold text-[#1E40AF]">FY25 Revenue</span>
              <strong className="text-lg text-[#0F172A]">{latestRev}</strong>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD]">
              <span className="block text-[11px] font-semibold text-[#0369A1]">Net Profit</span>
              <strong className="text-lg text-[#0F172A]">{latestProf}</strong>
            </div>
            <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]">
              <span className="block text-[11px] font-semibold text-[#B45309]">Equity Raised</span>
              <strong className="text-lg text-[#0F172A]">₹46 L</strong>
            </div>
            <div className="p-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3]">
              <span className="block text-[11px] font-semibold text-[#BE123C]">Audit Alerts</span>
              <strong className="text-lg text-[#0F172A]">{totalFindings} Surfaced</strong>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <motion.button
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onOpenTarangini}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] cursor-pointer transition-colors"
            >
              <span>Open Full Tarangini Dossier</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </motion.section>

      {/* 3. What MakeSure Delivers (Colorful Visual Cards) */}
      <section aria-label="What MakeSure delivers">
        <div className="mb-4">
          <h2 className="font-serif text-2xl font-bold text-[#0F172A]">What MakeSure Delivers</h2>
          <p className="text-sm text-[#475569] mt-0.5">
            Built for business owners, Chartered Accountants, and legal teams who need answers in one minute.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <motion.article
            whileHover={{ y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-white border border-[#DBEAFE] border-t-4 border-t-[#2563EB] p-5 shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] grid place-items-center mb-3.5">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#0F172A]">1. 60-Second Executive Story</h3>
            <p className="mt-1.5 text-[13.5px] text-[#475569] leading-relaxed">
              Distills growth, capital raises, debt facilities, and board transitions into three crisp story beats anyone can read immediately.
            </p>
          </motion.article>

          <motion.article
            whileHover={{ y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-white border border-[#BAE6FD] border-t-4 border-t-[#0284C7] p-5 shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F0F9FF] text-[#0284C7] grid place-items-center mb-3.5">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#0F172A]">2. Interactive Growth &amp; Margin</h3>
            <p className="mt-1.5 text-[13.5px] text-[#475569] leading-relaxed">
              Reconciles rupees, lakhs, and crores into one scale, adds a dedicated Net Margin % view, and marks missing fiscal years honestly.
            </p>
          </motion.article>

          <motion.article
            whileHover={{ y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-white border border-[#FDE68A] border-t-4 border-t-[#D97706] p-5 shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FFFBEB] text-[#D97706] grid place-items-center mb-3.5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#0F172A]">3. Transparent Data Audit</h3>
            <p className="mt-1.5 text-[13.5px] text-[#475569] leading-relaxed">
              Never silently alters statutory numbers. Click any flagged anomaly to inspect the exact raw JSON vs. MakeSure normalized proof.
            </p>
          </motion.article>
        </div>
      </section>

      {/* 4. Interactive Dump Your Own JSON CTA */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0369A1] text-white p-6 sm:p-8 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="max-w-xl">
          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/15 text-sky-100 mb-2">
            Try Your Own Company Data
          </span>
          <h2 className="font-serif text-2xl font-bold">Dump any JSON filings &amp; run the MakeSure algorithm</h2>
          <p className="mt-1.5 text-sm text-blue-100 leading-relaxed">
            Paste custom company filings, upload a <code className="font-mono text-amber-200">.json</code> file, or run
            1-click tests for empty payloads, invalid syntax, and 540-filing stress tests.
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onOpenAnalyzer}
          className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F59E0B] text-[#0F172A] font-bold text-sm shadow-sm hover:bg-[#FBBF24] cursor-pointer transition-colors"
        >
          <FileJson className="w-4 h-4" />
          <span>Open JSON Analyzer</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
      </section>
    </div>
  );
}
