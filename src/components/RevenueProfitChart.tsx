import { useEffect, useRef, useState } from 'react';
import type { ChartPoint } from '../types/filings';
import { formatINR, formatINRCompact } from '../lib/filings/engine';

interface RevenueProfitChartProps {
  points: ChartPoint[];
  useCorrectedUnit: boolean;
  selectedFy: string | null;
  onSelectFy: (fy: string | null) => void;
}

type ChartMode = 'combined' | 'margin';

function buildRoundMarginTicks(minVal: number, maxVal: number): number[] {
  const step = maxVal - minVal > 60 ? 20 : maxVal - minVal > 28 ? 10 : 5;
  const start = Math.ceil(minVal / step) * step;
  const end = Math.floor(maxVal / step) * step;
  const set = new Set<number>([0]);
  for (let v = start; v <= end; v += step) {
    set.add(v);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function RevenueProfitChart({
  points,
  useCorrectedUnit,
  selectedFy,
  onSelectFy,
}: RevenueProfitChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [chartMode, setChartMode] = useState<ChartMode>('combined');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleDocPointer = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setHoveredIdx(null);
      }
    };
    document.addEventListener('pointerdown', handleDocPointer);
    return () => document.removeEventListener('pointerdown', handleDocPointer);
  }, []);

  if (!points || points.length === 0) {
    return (
      <div className="bg-white border border-[#DBEAFE] rounded-xl p-6 text-sm text-[#475569]">
        No Accounts filings found to plot revenue and profit.
      </div>
    );
  }

  const displayPoints = points.length > 14 ? points.slice(-14) : points;
  const width = Math.max(660, displayPoints.length * 80);
  const height = 344;
  const padL = 84;
  const padR = 24;
  const padT = 38;
  const padB = 72;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const isMarginMode = chartMode === 'margin';

  const values: number[] = [];
  displayPoints.forEach((p) => {
    if (!p.isGap) {
      if (isMarginMode) {
        const m = useCorrectedUnit ? p.marginCorrectedPct : p.marginReportedPct;
        if (m !== null) values.push(m);
      } else {
        const r = useCorrectedUnit ? p.revenueCorrected : p.revenueReported;
        const pr = useCorrectedUnit ? p.profitCorrected : p.profitReported;
        if (r !== null) values.push(r);
        if (pr !== null) values.push(pr);
      }
    }
  });

  // Add generous headroom/footroom so positive & negative bar labels never collide with bars or X-axis
  const rawMax = isMarginMode ? Math.max(12, ...values, 0) : Math.max(100_000, ...values, 0);
  const maxVal = rawMax > 0 ? rawMax * (isMarginMode ? 1.25 : 1.18) : rawMax;
  const rawMin = isMarginMode ? Math.min(-10, ...values, 0) : Math.min(0, ...values);
  const minVal = rawMin < 0 ? rawMin * (isMarginMode ? 1.28 : 1.18) : rawMin;
  const range = maxVal - minVal || 1;
  const yFor = (v: number) => padT + ((maxVal - v) / range) * plotH;
  const zeroY = yFor(0);

  const stepX = plotW / displayPoints.length;
  const barW = Math.min(40, stepX * 0.46);

  const ticks = isMarginMode
    ? buildRoundMarginTicks(minVal, maxVal)
    : [0, ...[0, 0.33, 0.66, 1].map((t) => minVal + t * range).filter((v) => Math.abs(v) > range * 0.1)].sort(
        (a, b) => a - b,
      );

  // Profit polyline segments broken across missing fiscal years
  const profitSegments: Array<Array<{ x: number; y: number }>> = [];
  let currentSeg: Array<{ x: number; y: number }> = [];
  if (!isMarginMode) {
    displayPoints.forEach((p, idx) => {
      const cx = padL + idx * stepX + stepX / 2;
      const pr = useCorrectedUnit ? p.profitCorrected : p.profitReported;
      if (p.isGap || pr === null) {
        if (currentSeg.length > 0) {
          profitSegments.push(currentSeg);
          currentSeg = [];
        }
      } else {
        currentSeg.push({ x: cx, y: yFor(pr) });
      }
    });
    if (currentSeg.length > 0) profitSegments.push(currentSeg);
  }

  const activeIdx =
    hoveredIdx !== null
      ? hoveredIdx
      : selectedFy
      ? displayPoints.findIndex((p) => p.fy === selectedFy)
      : -1;
  const activePoint = activeIdx >= 0 ? displayPoints[activeIdx] : null;
  const activeLeftPct = activeIdx >= 0 ? ((padL + activeIdx * stepX + stepX / 2) / width) * 100 : 50;

  return (
    <div className="bg-white border border-[#DBEAFE] rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#475569]">
          {isMarginMode ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#1D4ED8]" /> Positive Net Margin %
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#E11D48]" /> Negative Net Margin %
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#1D4ED8]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#0284C7]" /> Net Profit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#E11D48]" /> Net Loss
              </span>
            </>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs border border-dashed border-[#8C877C] bg-[#F1F5F9]" /> Missing Accounts
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {points.length > 14 && (
            <span className="text-xs font-medium text-[#475569] tnum">
              Showing latest 14 of {points.length} fiscal years
            </span>
          )}
          <span className="sm:hidden text-xs font-semibold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
            Swipe years →
          </span>

          <div
            className="inline-flex bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg p-0.5 gap-0.5"
            role="group"
            aria-label="Chart visualization mode"
          >
            <button
              type="button"
              onClick={() => setChartMode('combined')}
              aria-pressed={chartMode === 'combined'}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                chartMode === 'combined' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Revenue &amp; Profit
            </button>
            <button
              type="button"
              onClick={() => setChartMode('margin')}
              aria-pressed={chartMode === 'margin'}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                chartMode === 'margin' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Profit Margin %
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div ref={wrapRef} className="relative min-w-[600px]">
          <svg
            className="w-full h-auto block"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={isMarginMode ? 'Net profit margin percentage chart' : 'Normalized revenue and profit chart'}
          >
            <defs>
              <pattern id="msGapHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="0" y2="6" stroke="#CBD5E1" strokeWidth="2" />
              </pattern>
            </defs>

            {ticks.map((v, i) => {
              const y = yFor(v);
              const isZero = Math.abs(v) < 0.001;
              const label = isMarginMode ? `${v.toFixed(0)}%` : formatINR(v);
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke={isZero ? '#64748B' : '#E2E8F0'}
                    strokeWidth={isZero ? 1.4 : 1}
                    strokeDasharray={isZero ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill={isZero ? '#0F172A' : '#475569'}
                    fontSize="11"
                    fontWeight={isZero ? 700 : 500}
                    style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {activeIdx >= 0 && (
              <line
                x1={padL + activeIdx * stepX + stepX / 2}
                y1={padT}
                x2={padL + activeIdx * stepX + stepX / 2}
                y2={padT + plotH}
                stroke="#94A3B8"
                strokeDasharray="3 3"
              />
            )}

            {/* Layer 1: Bars, gap markers, and interactive hit areas */}
            {displayPoints.map((p, idx) => {
              const cx = padL + idx * stepX + stepX / 2;
              const bx = cx - barW / 2;
              const isSelected = selectedFy === p.fy;
              const isActive = activeIdx === idx;
              const badgeLabel =
                p.milestoneBadges.length > 1
                  ? p.milestoneBadges.slice(0, 2).join(' · ')
                  : p.milestoneBadges[0] ?? null;

              const handleActivate = () => {
                setHoveredIdx(idx);
                onSelectFy(selectedFy === p.fy ? null : p.fy);
              };

              const handleKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleActivate();
                } else if (e.key === 'Escape') {
                  setHoveredIdx(null);
                  onSelectFy(null);
                }
              };

              if (p.isGap) {
                const gapTop = padT + 20;
                const gapHeight = Math.max(24, zeroY - gapTop);
                return (
                  <g
                    key={`gap-${chartMode}-${p.fy}`}
                    className="cursor-pointer focus:outline-none"
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    aria-label={`FY ${p.fy}: ${p.hasNonAccountEvents ? 'Missing Accounts' : 'Missing year'}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    onClick={handleActivate}
                    onKeyDown={handleKeyDown}
                  >
                    <rect
                      x={padL + idx * stepX}
                      y={padT}
                      width={stepX}
                      height={plotH}
                      fill={isSelected ? 'rgba(29, 78, 216, 0.08)' : isActive ? 'rgba(15, 23, 42, 0.04)' : 'transparent'}
                    />
                    <rect
                      x={bx}
                      y={gapTop}
                      width={barW}
                      height={gapHeight}
                      rx="3"
                      fill="url(#msGapHatch)"
                      stroke="#E11D48"
                      strokeDasharray="4 3"
                    />
                    <text x={cx} y={gapTop - 7} textAnchor="middle" fill="#E11D48" fontSize="10" fontWeight="700">
                      {p.hasNonAccountEvents ? 'NO ACCTS' : 'GAP'}
                    </text>
                    <text x={cx} y={height - 28} textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600">
                      {p.shortLabel}
                    </text>
                    {p.milestoneBadges.length > 1 && (
                      <text x={cx} y={height - 11} textAnchor="middle" fill="#0284C7" fontSize="9.5" fontWeight="600">
                        {p.milestoneBadges.slice(1, 3).join(' · ')}
                      </text>
                    )}
                  </g>
                );
              }

              if (isMarginMode) {
                const margin = useCorrectedUnit ? p.marginCorrectedPct : p.marginReportedPct;
                const my = margin !== null ? yFor(margin) : zeroY;
                const isNeg = margin !== null && margin < 0;
                // Anchor strictly at exact zeroY baseline
                const topY = isNeg ? zeroY : my;
                const barH = margin !== null ? Math.max(3, Math.abs(my - zeroY)) : 0;
                const barBottom = topY + barH;
                const barColor = isNeg ? '#E11D48' : '#1D4ED8';

                return (
                  <g
                    key={`margin-${p.fy}`}
                    className="cursor-pointer focus:outline-none"
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    aria-label={`FY ${p.fy}: Net Margin ${margin !== null ? `${margin}%` : 'Unavailable'}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    onClick={handleActivate}
                    onKeyDown={handleKeyDown}
                  >
                    <rect
                      x={padL + idx * stepX}
                      y={padT}
                      width={stepX}
                      height={plotH}
                      fill={isSelected ? 'rgba(29, 78, 216, 0.08)' : isActive ? 'rgba(15, 23, 42, 0.04)' : 'transparent'}
                    />
                    {margin !== null && (
                      <>
                        <rect
                          x={bx}
                          y={topY}
                          width={barW}
                          height={barH}
                          rx="3"
                          fill={barColor}
                          fillOpacity={isSelected || isActive ? 1 : 0.9}
                          stroke={isSelected ? '#0F172A' : 'none'}
                          strokeWidth={isSelected ? 1.5 : 0}
                        />
                        <text
                          x={cx}
                          y={isNeg ? barBottom + 14 : topY - 7}
                          textAnchor="middle"
                          fill={barColor}
                          fontSize="10.5"
                          fontWeight="700"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {margin > 0 ? `+${margin}%` : `${margin}%`}
                        </text>
                      </>
                    )}
                    <text x={cx} y={height - 28} textAnchor="middle" fill="#334155" fontSize="11.5" fontWeight="600">
                      {p.shortLabel}
                    </text>
                    {badgeLabel && (
                      <text
                        x={cx}
                        y={height - 11}
                        textAnchor="middle"
                        fill={p.hasUnitAnomaly || isNeg ? '#D97706' : '#0284C7'}
                        fontSize="9.5"
                        fontWeight="600"
                      >
                        {badgeLabel}
                      </text>
                    )}
                  </g>
                );
              }

              const rev = useCorrectedUnit ? p.revenueCorrected : p.revenueReported;
              const isNegRev = rev !== null && rev < 0;
              const ry = rev !== null ? yFor(rev) : zeroY;
              const barTop = isNegRev ? zeroY : ry;
              const barH = rev !== null ? Math.max(2, Math.abs(ry - zeroY)) : 0;
              const barBottom = barTop + barH;
              const barFill = isNegRev
                ? '#E11D48'
                : p.hasUnitAnomaly && !useCorrectedUnit
                ? '#D97706'
                : '#1D4ED8';

              return (
                <g
                  key={`combined-${p.fy}`}
                  className="cursor-pointer focus:outline-none"
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSelected}
                  aria-label={`FY ${p.fy}: Revenue ${formatINR(rev)}, Profit ${formatINR(
                    useCorrectedUnit ? p.profitCorrected : p.profitReported,
                  )}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  onClick={handleActivate}
                  onKeyDown={handleKeyDown}
                >
                  <rect
                    x={padL + idx * stepX}
                    y={padT}
                    width={stepX}
                    height={plotH}
                    fill={isSelected ? 'rgba(29, 78, 216, 0.08)' : isActive ? 'rgba(15, 23, 42, 0.04)' : 'transparent'}
                  />
                  {rev !== null && (
                    <>
                      <rect
                        x={bx}
                        y={barTop}
                        width={barW}
                        height={barH}
                        rx="3"
                        fill={barFill}
                        fillOpacity={isSelected || isActive ? 1 : 0.88}
                        stroke={isSelected ? '#0F172A' : 'none'}
                        strokeWidth={isSelected ? 1.5 : 0}
                        style={{
                          transition:
                            'y 300ms cubic-bezier(0.22,1,0.36,1), height 300ms cubic-bezier(0.22,1,0.36,1), fill 220ms ease',
                        }}
                      />
                      <text
                        x={cx}
                        y={isNegRev ? barBottom + 14 : barTop - 7}
                        textAnchor="middle"
                        fill={isNegRev ? '#E11D48' : '#334155'}
                        fontSize="10"
                        fontWeight="600"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {formatINR(rev)}
                      </text>
                    </>
                  )}
                  <text x={cx} y={height - 28} textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="600">
                    {p.shortLabel}
                  </text>
                  {badgeLabel && (
                    <text
                      x={cx}
                      y={height - 11}
                      textAnchor="middle"
                      fill={p.hasUnitAnomaly || p.milestoneBadges.includes('Loss') ? '#D97706' : '#0284C7'}
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      {badgeLabel}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Layer 2: Profit line rendered BEFORE circle markers so dots always sit cleanly on top */}
            {!isMarginMode &&
              profitSegments.map((seg, sIdx) => {
                if (seg.length < 2) return null;
                const d = seg.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
                return (
                  <g key={sIdx} className="pointer-events-none">
                    <path
                      d={d}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.92"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}

            {/* Layer 3: Profit/Loss dots on top of paths */}
            {!isMarginMode &&
              displayPoints.map((p, idx) => {
                if (p.isGap) return null;
                const prof = useCorrectedUnit ? p.profitCorrected : p.profitReported;
                if (prof === null) return null;
                const cx = padL + idx * stepX + stepX / 2;
                const py = yFor(prof);
                const isLoss = prof < 0;
                return (
                  <circle
                    key={`dot-${p.fy}`}
                    cx={cx}
                    cy={py}
                    r="5"
                    fill={isLoss ? '#E11D48' : '#0284C7'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    className="pointer-events-none"
                    style={{ transition: 'cy 300ms cubic-bezier(0.22,1,0.36,1)' }}
                  />
                );
              })}
          </svg>

          <div
            role="status"
            aria-live="polite"
            style={{ left: `clamp(8px, calc(${activeLeftPct}% - 100px), calc(100% - 216px))` }}
            className={`hidden sm:block absolute top-2 z-10 pointer-events-none bg-[#0F172A] text-white rounded-lg px-3 py-2.5 text-xs shadow-lg w-[206px] transition-opacity duration-150 ${
              activePoint ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {activePoint &&
              (activePoint.isGap ? (
                <>
                  <div className="font-bold">FY {activePoint.fy}</div>
                  <div className="text-rose-200 mt-0.5">
                    {activePoint.hasNonAccountEvents
                      ? 'Missing Accounts & Return (event filings only)'
                      : 'Missing filing year — no records'}
                  </div>
                </>
              ) : (
                <>
                  <div className="font-bold">
                    FY {activePoint.fy}{' '}
                    <span className="font-mono font-normal text-slate-300">({activePoint.filingId})</span>
                  </div>
                  <div className="mt-1 tnum">
                    Revenue:{' '}
                    <strong>
                      {formatINRCompact(useCorrectedUnit ? activePoint.revenueCorrected : activePoint.revenueReported)}
                    </strong>
                  </div>
                  <div className="tnum">
                    Profit:{' '}
                    <strong>
                      {formatINRCompact(useCorrectedUnit ? activePoint.profitCorrected : activePoint.profitReported)}
                    </strong>
                  </div>
                  <div className="tnum text-slate-200">
                    Net Margin:{' '}
                    <strong>
                      {(useCorrectedUnit ? activePoint.marginCorrectedPct : activePoint.marginReportedPct) !== null
                        ? `${useCorrectedUnit ? activePoint.marginCorrectedPct : activePoint.marginReportedPct}%`
                        : '—'}
                    </strong>
                  </div>
                  {activePoint.isRevised && <div className="text-sky-200 mt-1">Revised filing applied</div>}
                  {activePoint.hasUnitAnomaly && (
                    <div className="text-amber-200 mt-1">Suspected unit typo (lakhs vs crores)</div>
                  )}
                </>
              ))}
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
        {activePoint ? (
          <div className="flex flex-wrap items-center gap-3 tnum">
            <strong className="text-[#0F172A]">FY {activePoint.fy}:</strong>
            {activePoint.isGap ? (
              <span className="text-[#E11D48] font-semibold">
                {activePoint.hasNonAccountEvents ? 'Missing Accounts & Annual Return' : 'Missing Filing Year'}
              </span>
            ) : (
              <>
                <span>
                  Rev{' '}
                  <strong className="text-[#0F172A]">
                    {formatINRCompact(useCorrectedUnit ? activePoint.revenueCorrected : activePoint.revenueReported)}
                  </strong>
                </span>
                <span>
                  Profit{' '}
                  <strong className="text-[#0F172A]">
                    {formatINRCompact(useCorrectedUnit ? activePoint.profitCorrected : activePoint.profitReported)}
                  </strong>
                </span>
                <span>
                  Margin{' '}
                  <strong className="text-[#1D4ED8]">
                    {(useCorrectedUnit ? activePoint.marginCorrectedPct : activePoint.marginReportedPct) !== null
                      ? `${useCorrectedUnit ? activePoint.marginCorrectedPct : activePoint.marginReportedPct}%`
                      : '—'}
                  </strong>
                </span>
              </>
            )}
          </div>
        ) : (
          <span>Click or tap any fiscal year bar to spotlight its timeline &amp; ledger records.</span>
        )}

        {selectedFy && (
          <button
            type="button"
            onClick={() => onSelectFy(null)}
            className="px-2 py-1 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] font-semibold cursor-pointer"
          >
            Clear FY {selectedFy} Filter ×
          </button>
        )}
      </div>
    </div>
  );
}
