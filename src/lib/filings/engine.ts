import type {
  AnalysisResult,
  AuditAnomaly,
  ChartPoint,
  DirectorTenure,
  ExecutiveStoryBeats,
  LoanRecord,
  NormalizedFiling,
  RawCompanyPayload,
  RawFilingRecord,
  TimelineYearEntry,
  UnitAnomalyInfo,
} from '../../types/filings';

const UNIT_MULTIPLIER: Record<string, number> = {
  rupees: 1,
  rupee: 1,
  inr: 1,
  rs: 1,
  lakhs: 100_000,
  lakh: 100_000,
  crores: 10_000_000,
  crore: 10_000_000,
};

interface ParsedDate {
  valid: boolean;
  iso: string | null;
  format: string;
  ts: number;
  year?: number;
  month?: number;
  day?: number;
}

function toFiniteNumber(val: unknown): { num: number | null; wasString: boolean } {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? { num: val, wasString: false } : { num: null, wasString: false };
  }
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/,/g, '');
    if (!cleaned) return { num: null, wasString: false };
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      return { num: parsed, wasString: true };
    }
  }
  return { num: null, wasString: false };
}

/**
 * Parses YYYY-MM-DD, DD/MM/YYYY, and DD-MM-YYYY date strings strictly.
 */
export function parseFlexibleDate(raw: unknown): ParsedDate {
  if (!raw || typeof raw !== 'string') {
    return { valid: false, iso: null, format: 'missing', ts: NaN };
  }
  const str = raw.trim();

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(str);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
      return {
        valid: true,
        iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        format: 'ISO (YYYY-MM-DD)',
        ts: dt.getTime(),
        year: y,
        month: m,
        day: d,
      };
    }
  }

  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
      return {
        valid: true,
        iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        format: 'Slash/DMY (DD/MM/YYYY)',
        ts: dt.getTime(),
        year: y,
        month: m,
        day: d,
      };
    }
  }

  return { valid: false, iso: null, format: 'invalid', ts: NaN };
}

/**
 * Normalizes variants like "FY2022-23", "2022-2023", "2022/23", "2022–23" into canonical "YYYY-YY".
 */
export function normalizeFinancialYear(rawFy: unknown): {
  canonical: string | null;
  wasReformatted: boolean;
  invalid: boolean;
} {
  if (rawFy === null || rawFy === undefined) {
    return { canonical: null, wasReformatted: false, invalid: false };
  }
  if (typeof rawFy !== 'string') {
    return { canonical: null, wasReformatted: false, invalid: true };
  }
  const trimmed = rawFy.trim();
  if (!trimmed) {
    return { canonical: null, wasReformatted: false, invalid: false };
  }

  const cleaned = trimmed.replace(/^fy\s*/i, '').replace(/[–—/]/g, '-').trim();
  const match = /^(\d{4})-(\d{2}|\d{4})$/.exec(cleaned);
  if (!match) {
    return { canonical: null, wasReformatted: false, invalid: true };
  }

  const startYear = Number(match[1]);
  const endRaw = match[2];
  const expectedTwoDigit = String((startYear + 1) % 100).padStart(2, '0');
  const expectedFourDigit = String(startYear + 1);

  if (endRaw.length === 2 && endRaw !== expectedTwoDigit) {
    return { canonical: null, wasReformatted: false, invalid: true };
  }
  if (endRaw.length === 4 && endRaw !== expectedFourDigit) {
    return { canonical: null, wasReformatted: false, invalid: true };
  }

  const canonical = `${startYear}-${expectedTwoDigit}`;
  return {
    canonical,
    wasReformatted: canonical !== trimmed,
    invalid: false,
  };
}

export function formatDisplayDate(iso: string | null): string {
  if (!iso) return 'Unknown date';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[mIdx] || parts[1]} ${parts[0]}`;
}

export function formatINR(amountInr: number | null | undefined, options?: { forceSign?: boolean }): string {
  if (amountInr === null || amountInr === undefined || Number.isNaN(amountInr)) return '—';
  const abs = Math.abs(amountInr);
  const sign = amountInr < 0 ? '-' : options?.forceSign && amountInr > 0 ? '+' : '';
  if (abs >= 10_000_000) {
    return `${sign}₹${(abs / 10_000_000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${(abs / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

export function formatINRCompact(amountInr: number | null | undefined): string {
  if (amountInr === null || amountInr === undefined || Number.isNaN(amountInr)) return '—';
  const abs = Math.abs(amountInr);
  const sign = amountInr < 0 ? '-' : '';
  if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
  if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(1)} L`;
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function deriveFinancialYearFromDate(parsedDate: ParsedDate): string | null {
  if (!parsedDate.valid || parsedDate.year === undefined || parsedDate.month === undefined) return null;
  const startYear = parsedDate.month >= 4 ? parsedDate.year : parsedDate.year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

function parseFyStartYear(fy: string | null): number {
  if (!fy || typeof fy !== 'string') return NaN;
  const m = /^(\d{4})-(\d{2})$/.exec(fy.trim());
  return m ? Number(m[1]) : NaN;
}

function formatFyFromStartYear(startYear: number): string {
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

function parseIdNumber(id: string): number {
  const m = /(\d+)/.exec(id);
  return m ? Number(m[1]) : NaN;
}

/**
 * Deterministic corporate filing analyzer.
 * Validates raw JSON, normalizes dates, FY labels, and currencies, flags anomalies
 * without silently overwriting official records, and generates executive stories.
 */
export function analyzeCompanyFilings(input: string | RawCompanyPayload | unknown): AnalysisResult {
  let data: unknown = null;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        status: 'empty',
        errorTitle: 'No filing data loaded',
        errorMessage: 'Paste a company filings JSON payload or load the Tarangini sample to generate its story.',
      };
    }
    try {
      data = JSON.parse(trimmed);
    } catch (err) {
      return {
        status: 'syntax_error',
        errorTitle: 'Invalid JSON syntax',
        errorMessage: err instanceof Error ? err.message : 'Could not parse JSON text.',
      };
    }
  } else if (input && typeof input === 'object') {
    data = input;
  } else {
    return {
      status: 'empty',
      errorTitle: 'No filing data loaded',
      errorMessage: 'Provide a valid JSON object containing a company name and filings array.',
    };
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      status: 'schema_error',
      errorTitle: 'Unexpected JSON root structure',
      errorMessage: 'Expected a JSON object shaped like { "company": "...", "filings": [ ... ] }.',
    };
  }

  const payload = data as Record<string, unknown>;
  if (!Array.isArray(payload.filings)) {
    return {
      status: 'schema_error',
      errorTitle: 'Missing "filings" list',
      errorMessage: 'The JSON object must include a "filings" array of filing records.',
    };
  }

  const companyName =
    typeof payload.company === 'string' && payload.company.trim()
      ? payload.company.trim()
      : 'Unnamed Company';

  if (payload.filings.length === 0) {
    return {
      status: 'empty_filings',
      company: companyName,
      errorTitle: 'Filings list is empty',
      errorMessage: 'This payload contains 0 filings, so there are no financial records or milestones to summarize.',
    };
  }

  const sourceNote = typeof payload.note === 'string' ? payload.note : null;
  const rawCount = payload.filings.length;

  const anomalies: AuditAnomaly[] = [];
  const dateFormatsSeen = new Set<string>();
  const unitsSeen = new Set<string>();
  const invalidRecords: number[] = [];
  const reformattedFyIds: string[] = [];
  const stringNumberIds: string[] = [];
  const parsedRecords: NormalizedFiling[] = [];

  payload.filings.forEach((rawItem, index) => {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      invalidRecords.push(index);
      return;
    }

    const raw = rawItem as RawFilingRecord;
    const id = raw.id ? String(raw.id).trim() : `ROW-${index + 1}`;
    const form = raw.form ? String(raw.form).trim() : 'Unknown form';
    const parsedDate = parseFlexibleDate(raw.filed);
    if (parsedDate.valid) {
      dateFormatsSeen.add(parsedDate.format);
    }

    const fyInfo = normalizeFinancialYear(raw.financial_year);
    if (fyInfo.wasReformatted) reformattedFyIds.push(id);

    let unitRaw = typeof raw.unit === 'string' ? raw.unit.trim().toLowerCase() : null;
    let multiplier = unitRaw ? UNIT_MULTIPLIER[unitRaw] ?? null : null;
    if (unitRaw && multiplier) {
      unitsSeen.add(unitRaw);
    }

    const revParsed = toFiniteNumber(raw.revenue);
    const profParsed = toFiniteNumber(raw.profit);
    if (revParsed.wasString || profParsed.wasString) {
      stringNumberIds.push(id);
    }

    let revenueInr: number | null = null;
    let profitInr: number | null = null;
    if (form.toLowerCase() === 'accounts') {
      if (!multiplier && revParsed.num !== null) {
        multiplier = 1;
        unitRaw = unitRaw || 'rupees (assumed)';
      }
      if (revParsed.num !== null) {
        revenueInr = revParsed.num * (multiplier ?? 1);
      }
      if (profParsed.num !== null) {
        profitInr = profParsed.num * (multiplier ?? 1);
      }
    }

    const capitalParsed = toFiniteNumber(raw.capital_inr);
    const shareholdersParsed = toFiniteNumber(raw.shareholders);
    const sharesParsed = toFiniteNumber(raw.shares);
    const raisedParsed = toFiniteNumber(raw.raised_inr);
    const amountParsed = toFiniteNumber(raw.amount_inr);

    parsedRecords.push({
      rawIndex: index,
      id,
      idNum: parseIdNumber(id),
      form,
      formKey: form.toLowerCase(),
      filedRaw: typeof raw.filed === 'string' ? raw.filed : null,
      filedIso: parsedDate.iso,
      filedTs: parsedDate.ts,
      filedValid: parsedDate.valid,
      dateFormat: parsedDate.format,
      financialYearRaw: typeof raw.financial_year === 'string' ? raw.financial_year : null,
      financialYear: fyInfo.canonical,
      derivedFy: fyInfo.canonical ?? deriveFinancialYearFromDate(parsedDate),
      unit: unitRaw,
      rawRevenue: revParsed.num,
      rawProfit: profParsed.num,
      revenueInr,
      profitInr,
      note: typeof raw.note === 'string' ? raw.note : null,
      directors: Array.isArray(raw.directors) ? raw.directors.map(String) : null,
      directorName: typeof raw.name === 'string' ? raw.name : null,
      capitalInr: capitalParsed.num,
      shareholders: shareholdersParsed.num,
      shares: sharesParsed.num,
      raisedInr: raisedParsed.num,
      lender: typeof raw.lender === 'string' ? raw.lender : null,
      amountInr: amountParsed.num,
      statusTag: 'Active',
      flags: [],
      raw,
    });
  });

  if (invalidRecords.length > 0) {
    anomalies.push({
      id: 'invalid-rows',
      severity: 'warning',
      category: 'Malformed Records',
      title: `${invalidRecords.length} malformed filing row(s) skipped`,
      filingIds: invalidRecords.map((i) => `Row #${i + 1}`),
      problem: 'Some items inside the filings list were not valid JSON objects.',
      handling: 'Skipped non-object items safely so remaining valid records render cleanly.',
    });
  }

  const badDateRecs = parsedRecords.filter((r) => !r.filedValid);
  if (badDateRecs.length > 0) {
    anomalies.push({
      id: 'invalid-dates',
      severity: 'warning',
      category: 'Date Hygiene',
      title: `${badDateRecs.length} filing(s) with missing or unreadable dates`,
      filingIds: badDateRecs.map((r) => r.id),
      problem: 'One or more filing dates could not be parsed cleanly.',
      handling: 'Kept rows visible in the ledger while preserving raw date text.',
    });
  }

  if (reformattedFyIds.length > 0) {
    anomalies.push({
      id: 'normalized-fy-labels',
      severity: 'info',
      category: 'FY Format Normalization',
      title: `${reformattedFyIds.length} non-standard financial year label(s) normalized`,
      filingIds: reformattedFyIds.slice(0, 12),
      problem: 'Detected variants such as "FY2022-23", "2022-2023", or slash separators.',
      handling: 'Standardized all financial year tags to canonical YYYY-YY format for accurate grouping.',
    });
  }

  if (stringNumberIds.length > 0) {
    anomalies.push({
      id: 'coerced-string-numbers',
      severity: 'info',
      category: 'Type Normalization',
      title: `${stringNumberIds.length} string-formatted financial figure(s) parsed`,
      filingIds: stringNumberIds.slice(0, 12),
      problem: 'Numeric revenue or profit fields were encoded as strings.',
      handling: 'Coerced valid numeric strings safely before currency conversion.',
    });
  }

  if (dateFormatsSeen.size > 1) {
    const mixedRecs = parsedRecords.filter((r) => r.filedValid && r.dateFormat !== 'ISO (YYYY-MM-DD)');
    anomalies.push({
      id: 'mixed-date-formats',
      severity: 'info',
      category: 'Date Format Normalization',
      title: 'Mixed date formats standardized to ISO',
      filingIds: mixedRecs.slice(0, 25).map((r) => r.id),
      problem: `Detected ${Array.from(dateFormatsSeen).join(' and ')} date strings across filings (e.g. "${mixedRecs[0]?.filedRaw ?? ''}").`,
      handling: 'Parsed both YYYY-MM-DD and DD/MM/YYYY formats strictly before chronological sorting.',
      diff: mixedRecs[0]
        ? {
            label: `${mixedRecs[0].id} Date Format`,
            before: mixedRecs[0].filedRaw ?? '—',
            after: mixedRecs[0].filedIso ?? '—',
          }
        : undefined,
    });
  }

  // Deduplicate exact filings
  const seenByKey = new Map<string, NormalizedFiling>();
  const dedupedRecords: NormalizedFiling[] = [];
  const duplicatePairs: Array<{ original: NormalizedFiling; duplicate: NormalizedFiling }> = [];

  for (const rec of parsedRecords) {
    const dedupeKey = `${rec.id}::${rec.formKey}::${rec.financialYear ?? ''}::${rec.filedIso ?? ''}::${rec.rawRevenue ?? ''}::${rec.rawProfit ?? ''}::${rec.amountInr ?? ''}::${rec.raisedInr ?? ''}::${rec.shares ?? ''}`;
    const existing = seenByKey.get(dedupeKey);
    if (existing) {
      rec.statusTag = 'Duplicate (Removed)';
      rec.flags.push('Duplicate');
      if (!existing.flags.includes('Had Duplicate')) {
        existing.flags.push('Had Duplicate');
      }
      duplicatePairs.push({ original: existing, duplicate: rec });
    } else {
      seenByKey.set(dedupeKey, rec);
      dedupedRecords.push(rec);
    }
  }

  if (duplicatePairs.length > 0) {
    const firstPair = duplicatePairs[0];
    const uniqueDupIds = Array.from(new Set(duplicatePairs.map((p) => p.duplicate.id)));
    anomalies.push({
      id: 'duplicate-filings',
      severity: 'warning',
      category: 'Duplicate Records',
      title: `${duplicatePairs.length} duplicate filing(s) removed`,
      filingIds: uniqueDupIds,
      relatedFy: firstPair.duplicate.financialYear ?? undefined,
      problem: duplicatePairs
        .slice(0, 4)
        .map(
          (p) =>
            `${p.duplicate.id} (${p.duplicate.form} ${p.duplicate.financialYear ?? ''}) appeared multiple times ("${p.original.filedRaw}" and "${p.duplicate.filedRaw}").`,
        )
        .join(' '),
      handling: 'Deduplicated identical records into one canonical entry so revenue and counts are never double-counted.',
      diff: {
        label: `${firstPair.duplicate.id} (FY ${firstPair.duplicate.financialYear ?? '—'})`,
        before: `2 rows (${firstPair.original.filedRaw} & ${firstPair.duplicate.filedRaw})`,
        after: `1 canonical row (${firstPair.original.filedIso})`,
      },
    });
  }

  if (unitsSeen.size > 1) {
    anomalies.push({
      id: 'mixed-units',
      severity: 'info',
      category: 'Unit Standardization',
      title: `Mixed financial units (${Array.from(unitsSeen).join(', ')}) normalized`,
      filingIds: dedupedRecords.filter((r) => r.formKey === 'accounts').map((r) => r.id),
      problem: `Accounts switched units across years (${Array.from(unitsSeen).join(' → ')}).`,
      handling: 'Converted all Accounts figures into canonical INR internally and formatted consistently in ₹ Lakhs / ₹ Crores.',
    });
  }

  // Flag negative revenue anomalies
  const negativeRevRecs = dedupedRecords.filter(
    (r) => r.formKey === 'accounts' && r.revenueInr !== null && r.revenueInr < 0,
  );
  if (negativeRevRecs.length > 0) {
    anomalies.push({
      id: 'negative-revenue',
      severity: 'warning',
      category: 'Negative Revenue',
      title: `${negativeRevRecs.length} filing(s) report negative revenue`,
      filingIds: negativeRevRecs.map((r) => r.id),
      relatedFy: negativeRevRecs[0].financialYear ?? undefined,
      problem: `${negativeRevRecs[0].id} (${negativeRevRecs[0].financialYear ?? 'FY'}) reports revenue of ${formatINR(negativeRevRecs[0].revenueInr)}.`,
      handling: 'Plotted downward below zero and suppressed net margin % division to prevent misleading positive margins.',
    });
  }

  // Flag missing financial_year on statutory Accounts / Annual Return records
  const missingFyStatutory = dedupedRecords.filter(
    (r) => (r.formKey === 'accounts' || r.formKey === 'annual return') && !r.financialYear,
  );
  if (missingFyStatutory.length > 0) {
    anomalies.push({
      id: 'missing-fy-field',
      severity: 'info',
      category: 'FY Label Derived',
      title: `${missingFyStatutory.length} statutory filing(s) omitted financial_year`,
      filingIds: missingFyStatutory.map((r) => r.id),
      problem: 'Accounts or Annual Return entries had no explicit financial_year field.',
      handling: 'Derived fiscal year from filing date (Indian Apr–Mar convention) where a valid date existed.',
    });
  }

  // Group Accounts by FY and resolve Revised filings
  const accountsByFy = new Map<string, NormalizedFiling[]>();
  for (const rec of dedupedRecords) {
    if (rec.formKey === 'accounts') {
      const fy = rec.financialYear || rec.derivedFy || 'Unknown FY';
      if (!rec.financialYear && rec.derivedFy) {
        rec.financialYear = rec.derivedFy;
      }
      const list = accountsByFy.get(fy) ?? [];
      list.push(rec);
      accountsByFy.set(fy, list);
    }
  }

  const activeAccountByFy = new Map<string, NormalizedFiling>();
  for (const [fy, recs] of accountsByFy.entries()) {
    if (recs.length === 1) {
      activeAccountByFy.set(fy, recs[0]);
      continue;
    }

    const sorted = recs.slice().sort((a, b) => {
      const aRev = a.note && /revised/i.test(a.note) ? 1 : 0;
      const bRev = b.note && /revised/i.test(b.note) ? 1 : 0;
      if (aRev !== bRev) return bRev - aRev;
      if (a.filedValid && b.filedValid && a.filedTs !== b.filedTs) return b.filedTs - a.filedTs;
      return b.rawIndex - a.rawIndex;
    });

    const winner = sorted[0];
    winner.flags.push('Revised Active');
    activeAccountByFy.set(fy, winner);

    for (let i = 1; i < sorted.length; i++) {
      const old = sorted[i];
      old.statusTag = 'Superseded';
      old.flags.push('Superseded');
      const revDiff = (winner.revenueInr ?? 0) - (old.revenueInr ?? 0);
      const profDiff = (winner.profitInr ?? 0) - (old.profitInr ?? 0);
      anomalies.push({
        id: `revised-${fy}`,
        severity: 'warning',
        category: 'Revised Accounts',
        title: `FY ${fy} accounts were revised (${old.id} → ${winner.id})`,
        filingIds: [old.id, winner.id],
        relatedFy: fy,
        problem: `${old.id} (${formatDisplayDate(old.filedIso)}) reported ${formatINR(old.revenueInr)} revenue / ${formatINR(old.profitInr)} profit, then ${winner.id} (${formatDisplayDate(winner.filedIso)}) filed revised figures of ${formatINR(winner.revenueInr)} / ${formatINR(winner.profitInr)}.`,
        handling: `Used revised filing ${winner.id} (Revenue ${formatINR(revDiff, { forceSign: true })}, Profit ${formatINR(profDiff, { forceSign: true })}) and marked ${old.id} as superseded.`,
        diff: {
          label: `FY ${fy} Revision (${old.id} → ${winner.id})`,
          before: `Rev ${formatINR(old.revenueInr)} · Profit ${formatINR(old.profitInr)}`,
          after: `Rev ${formatINR(winner.revenueInr)} (${formatINR(revDiff, { forceSign: true })}) · Profit ${formatINR(winner.profitInr)} (${formatINR(profDiff, { forceSign: true })})`,
        },
      });
    }
  }

  // Detect probable 100x unit mislabeling outlier (lakhs recorded instead of crores)
  const sortedAccountFys = Array.from(activeAccountByFy.keys())
    .filter((fy) => !Number.isNaN(parseFyStartYear(fy)))
    .sort((a, b) => parseFyStartYear(a) - parseFyStartYear(b));

  let primaryUnitAnomaly: { fy: string; info: UnitAnomalyInfo; filingId: string } | null = null;
  for (let i = 0; i < sortedAccountFys.length; i++) {
    const fy = sortedAccountFys[i];
    const curr = activeAccountByFy.get(fy);
    if (!curr || curr.revenueInr === null || curr.revenueInr <= 0) continue;

    const prev = i > 0 ? activeAccountByFy.get(sortedAccountFys[i - 1]) : undefined;
    const next = i < sortedAccountFys.length - 1 ? activeAccountByFy.get(sortedAccountFys[i + 1]) : undefined;

    if (prev?.revenueInr && next?.revenueInr && prev.revenueInr > 0 && next.revenueInr > 0) {
      const dropVsPrev = curr.revenueInr / prev.revenueInr;
      const dropVsNext = curr.revenueInr / next.revenueInr;
      if (dropVsPrev < 0.08 && dropVsNext < 0.08 && curr.unit?.startsWith('lakh')) {
        const scaledRev = curr.revenueInr * 100;
        const scaledProf = curr.profitInr !== null ? curr.profitInr * 100 : null;
        if (scaledRev >= prev.revenueInr * 0.4 && scaledRev <= next.revenueInr * 2.5) {
          const dropPct = Number(((1 - dropVsPrev) * 100).toFixed(1));
          const info: UnitAnomalyInfo = {
            reportedUnit: curr.unit,
            suspectedUnit: 'crores',
            reportedRevenueInr: curr.revenueInr,
            reportedProfitInr: curr.profitInr,
            correctedRevenueInr: scaledRev,
            correctedProfitInr: scaledProf,
            prevRevenueInr: prev.revenueInr,
            nextRevenueInr: next.revenueInr,
            dropPct,
          };
          curr.unitAnomaly = info;
          curr.flags.push('Unit Mismatch?');
          if (!primaryUnitAnomaly) {
            primaryUnitAnomaly = { fy, info, filingId: curr.id };
          }
          const marginPctNum =
            curr.rawRevenue && curr.rawProfit !== null ? (curr.rawProfit / curr.rawRevenue) * 100 : null;
          const prevMarginNum =
            prev.revenueInr > 0 && prev.profitInr !== null ? (prev.profitInr / prev.revenueInr) * 100 : null;
          const nextMarginNum =
            next.revenueInr > 0 && next.profitInr !== null ? (next.profitInr / next.revenueInr) * 100 : null;
          const marginMatchesNeighbor =
            marginPctNum !== null &&
            ((prevMarginNum !== null && Math.abs(marginPctNum - prevMarginNum) <= 6) ||
              (nextMarginNum !== null && Math.abs(marginPctNum - nextMarginNum) <= 6));
          const marginPhrase =
            marginPctNum === null
              ? ''
              : marginMatchesNeighbor
              ? `, while profit margin (${marginPctNum.toFixed(1)}%) matches neighboring years`
              : ` (reported margin: ${marginPctNum.toFixed(1)}%)`;

          anomalies.push({
            id: `unit-mismatch-${fy}`,
            severity: 'critical',
            category: 'Suspected 100× Unit Error',
            title: `FY ${fy} (${curr.id}) likely entered "lakhs" instead of "crores"`,
            filingIds: [curr.id],
            relatedFy: fy,
            problem: `Reported as ${formatINR(curr.revenueInr)} revenue (${curr.rawRevenue} ${curr.unit}) — a ${dropPct}% drop from ${formatINR(prev.revenueInr)} followed by a ${Math.round(next.revenueInr / curr.revenueInr)}× jump to ${formatINR(next.revenueInr)}${marginPhrase}.`,
            handling: `Preserved raw figures and added a global toggle so readers can inspect both "As Reported (${formatINR(curr.revenueInr)})" and "Corrected to Crores (${formatINR(scaledRev)})".`,
            diff: {
              label: `${curr.id} (FY ${fy}) Unit Scale`,
              before: `${curr.rawRevenue} ${curr.unit} (${formatINR(curr.revenueInr)})`,
              after: `${curr.rawRevenue} crores (${formatINR(scaledRev)})`,
            },
          });
        }
      }
    }
  }

  // Chronological sorting (transitive: valid dates before invalid dates)
  const sortedChrono = dedupedRecords.slice().sort((a, b) => {
    if (a.filedValid !== b.filedValid) return a.filedValid ? -1 : 1;
    if (a.filedValid && b.filedValid && a.filedTs !== b.filedTs) return a.filedTs - b.filedTs;
    return a.rawIndex - b.rawIndex;
  });

  // Index registered loans as queues per lender+amount so multi-loan matching consumes 1-to-1
  const loansRegistered = dedupedRecords.filter((r) => r.formKey === 'loan registered');
  const loansRepaid = dedupedRecords.filter((r) => r.formKey === 'loan repaid');
  const loanRegQueue = new Map<string, NormalizedFiling[]>();
  for (const reg of loansRegistered) {
    const k = `${(reg.lender ?? '').trim().toLowerCase()}::${reg.amountInr ?? ''}`;
    const list = loanRegQueue.get(k) ?? [];
    list.push(reg);
    loanRegQueue.set(k, list);
  }

  const loans: LoanRecord[] = [];
  const matchedRegIds = new Set<string>();

  for (const repaid of loansRepaid) {
    const exactKey = `${(repaid.lender ?? '').trim().toLowerCase()}::${repaid.amountInr ?? ''}`;
    const exactList = loanRegQueue.get(exactKey) ?? [];
    let matchReg = exactList.find((reg) => !matchedRegIds.has(reg.id));

    if (!matchReg) {
      const repLender = (repaid.lender ?? '').trim().toLowerCase();
      matchReg = loansRegistered.find((reg) => {
        if (matchedRegIds.has(reg.id)) return false;
        const regLender = (reg.lender ?? '').trim().toLowerCase();
        const lenderOk = !repLender || !regLender || regLender === repLender;
        const amountOk = repaid.amountInr === null || reg.amountInr === null || repaid.amountInr === reg.amountInr;
        return lenderOk && amountOk;
      });
    }

    if (matchReg) matchedRegIds.add(matchReg.id);

    const isImpossible = Boolean(matchReg && repaid.filedValid && matchReg.filedValid && repaid.filedTs < matchReg.filedTs);

    if (isImpossible && matchReg) {
      repaid.flags.push('Impossible Date');
      matchReg.flags.push('Linked to Date Error');

      // Reverse search (findLast semantics) for the immediately preceding record with smaller numeric ID
      let prevRec: NormalizedFiling | undefined;
      for (let i = dedupedRecords.length - 1; i >= 0; i--) {
        const r = dedupedRecords[i];
        if (
          r.rawIndex < repaid.rawIndex &&
          r.filedValid &&
          !Number.isNaN(r.idNum) &&
          !Number.isNaN(repaid.idNum) &&
          r.idNum < repaid.idNum
        ) {
          prevRec = r;
          break;
        }
      }

      const nextRec = dedupedRecords.find(
        (r) =>
          r.rawIndex > repaid.rawIndex &&
          r.filedValid &&
          !Number.isNaN(r.idNum) &&
          !Number.isNaN(repaid.idNum) &&
          r.idNum > repaid.idNum,
      );

      const seqHint =
        prevRec && nextRec
          ? `Its filing ID (${repaid.id}) sits sequentially between ${prevRec.id} (${prevRec.filedIso}) and ${nextRec.id} (${nextRec.filedIso}), pointing to a likely year typo (e.g. 2023 entered as 2019).`
          : '';

      anomalies.push({
        id: `loan-chronology-${repaid.id}`,
        severity: 'critical',
        category: 'Impossible Chronology',
        title: `Loan repaid (${repaid.id}) is dated before loan registration (${matchReg.id})`,
        filingIds: [matchReg.id, repaid.id],
        relatedFy: repaid.derivedFy ?? undefined,
        problem: `${repaid.lender ?? 'Loan'} (${formatINR(repaid.amountInr)}) shows Loan registered on ${formatDisplayDate(matchReg.filedIso)}, yet Loan repaid is dated ${formatDisplayDate(repaid.filedIso)}. ${seqHint}`,
        handling: 'Flagged the charge satisfaction as Disputed Chronology (potential Open Charge risk) rather than guessing a silent date.',
        diff: {
          label: `${matchReg.id} vs ${repaid.id} Sequence`,
          before: `Repaid ${repaid.filedIso} < Registered ${matchReg.filedIso}`,
          after: `Flagged Disputed Chronology (seq ${prevRec?.id ?? '?'} → ${repaid.id} → ${nextRec?.id ?? '?'})`,
        },
      });
    }

    loans.push({
      lender: repaid.lender ?? matchReg?.lender ?? 'Recorded Lender',
      amountInr: repaid.amountInr ?? matchReg?.amountInr ?? null,
      registeredDate: matchReg?.filedIso ?? null,
      registeredId: matchReg?.id ?? null,
      repaidDate: repaid.filedIso,
      repaidId: repaid.id,
      status: isImpossible ? 'Disputed Chronology' : 'Repaid',
      note: isImpossible
        ? `Repayment dated ${formatDisplayDate(repaid.filedIso)} precedes registration (${formatDisplayDate(matchReg?.filedIso ?? null)}) — verify whether charge remains open on MCA.`
        : `Registered ${formatDisplayDate(matchReg?.filedIso ?? null)} and satisfied ${formatDisplayDate(repaid.filedIso)}.`,
    });
  }

  for (const reg of loansRegistered) {
    if (!matchedRegIds.has(reg.id)) {
      loans.push({
        lender: reg.lender ?? 'Recorded Lender',
        amountInr: reg.amountInr,
        registeredDate: reg.filedIso,
        registeredId: reg.id,
        repaidDate: null,
        repaidId: null,
        status: 'Open Charge',
        note: `Active facility registered ${formatDisplayDate(reg.filedIso)}; no satisfaction filing recorded.`,
      });
    }
  }

  // Pre-index records by financialYear & calendar FY buckets for O(N) performance
  const recordsByExplicitFy = new Map<string, NormalizedFiling[]>();
  const eventRecordsByDerivedFy = new Map<string, NormalizedFiling[]>();
  const allFyYears = new Set<number>();

  for (const r of dedupedRecords) {
    const fySource = r.financialYear ?? (r.formKey === 'accounts' || r.formKey === 'annual return' ? r.derivedFy : null);
    const fyStart = parseFyStartYear(fySource);
    if (!Number.isNaN(fyStart)) allFyYears.add(fyStart);

    if (r.financialYear) {
      const list = recordsByExplicitFy.get(r.financialYear) ?? [];
      list.push(r);
      recordsByExplicitFy.set(r.financialYear, list);
    } else if (r.formKey !== 'incorporation' && r.derivedFy) {
      const list = eventRecordsByDerivedFy.get(r.derivedFy) ?? [];
      list.push(r);
      eventRecordsByDerivedFy.set(r.derivedFy, list);
    }
  }

  // Annual returns in chronological order
  const annualReturnsByFy = new Map<string, NormalizedFiling>();
  for (const r of sortedChrono) {
    if (r.formKey === 'annual return' && r.financialYear) {
      annualReturnsByFy.set(r.financialYear, r);
    }
  }

  let minFyStart = allFyYears.size > 0 ? Math.min(...allFyYears) : NaN;
  const maxFyStart = allFyYears.size > 0 ? Math.max(...allFyYears) : NaN;

  // Guard against absurd outlier typo years (e.g., 1900-01) generating thousands of gap cards
  if (!Number.isNaN(minFyStart) && !Number.isNaN(maxFyStart) && maxFyStart - minFyStart > 60) {
    minFyStart = maxFyStart - 60;
    anomalies.push({
      id: 'fy-span-capped',
      severity: 'warning',
      category: 'Outlier Fiscal Year',
      title: 'Fiscal year range capped to latest 60 years',
      filingIds: [],
      problem: 'One or more filings contain an unusually old fiscal year creating >60 years of gaps.',
      handling: 'Capped timeline expansion to the latest 60 financial years to protect browser responsiveness.',
    });
  }

  const missingAccountsFys: string[] = [];
  const completeGapFys: string[] = [];
  const missingAnnualReturnFys: string[] = [];
  const lateAccounts: Array<{ fy: string; acc: NormalizedFiling; daysAfterFy: number }> = [];

  if (!Number.isNaN(minFyStart) && !Number.isNaN(maxFyStart)) {
    for (let y = minFyStart; y <= maxFyStart; y++) {
      const fy = formatFyFromStartYear(y);
      const explicitInFy = recordsByExplicitFy.get(fy) ?? [];
      const eventsInFy = eventRecordsByDerivedFy.get(fy) ?? [];
      const acc = activeAccountByFy.get(fy) ?? null;
      const ar = annualReturnsByFy.get(fy) ?? null;

      if (!acc) {
        missingAccountsFys.push(fy);
        if (explicitInFy.length === 0 && eventsInFy.length === 0) {
          completeGapFys.push(fy);
        }
      }
      if (!ar) {
        missingAnnualReturnFys.push(fy);
      }

      if (acc && acc.filedValid) {
        // AOC-4 benchmark: ~30 Oct (~213 days post March 31 fiscal close; 245-day grace catches Jan/Feb late filings)
        const fyEndTs = Date.UTC(y + 1, 2, 31);
        const daysAfterFy = Math.round((acc.filedTs - fyEndTs) / 86_400_000);
        if (daysAfterFy > 245) {
          acc.flags.push('Late Filing');
          lateAccounts.push({ fy, acc, daysAfterFy });
        }
      }
    }
  }

  if (missingAccountsFys.length > 0) {
    const gapWithEvents = missingAccountsFys.filter((fy) => !completeGapFys.includes(fy));
    const detailNote =
      gapWithEvents.length > 0
        ? `Only non-financial event filings (such as board changes) appear during FY ${gapWithEvents.join(', ')}; statutory Accounts and Annual Return filings are absent.`
        : `Zero Accounts, Annual Returns, or event filings appear for FY ${missingAccountsFys.join(', ')}.`;

    anomalies.push({
      id: 'missing-fys',
      severity: 'critical',
      category: 'Missing Statutory Filings',
      title: `Missing Accounts & Annual Return for FY ${missingAccountsFys.join(', ')}`,
      filingIds: [],
      relatedFy: missingAccountsFys[0],
      problem: detailNote,
      handling: 'Marked as an explicit Missing Accounts gap on the chart and flagged on the year-by-year timeline rather than interpolating.',
    });
  }

  const nonGapMissingAnnualReturns = missingAnnualReturnFys.filter((fy) => !missingAccountsFys.includes(fy));
  if (nonGapMissingAnnualReturns.length > 0) {
    const arFys = Array.from(annualReturnsByFy.keys());
    const arProblem =
      arFys.length === 0
        ? `No Annual Return (MGT-7) filings found; missing for all ${nonGapMissingAnnualReturns.length} active fiscal year(s) (${nonGapMissingAnnualReturns.join(', ')}), leaving shareholder continuity unverified.`
        : `Shareholder counts (Annual Returns) appear only for ${arFys.join(', ')}; missing for ${nonGapMissingAnnualReturns.join(', ')} (Sec 92 compliance & ownership visibility gap).`;

    anomalies.push({
      id: 'missing-annual-returns',
      severity: 'warning',
      category: 'Compliance Gaps',
      title: `Annual return (MGT-7) missing for ${nonGapMissingAnnualReturns.length} active fiscal year(s)`,
      filingIds: [],
      problem: arProblem,
      handling: 'Carried forward shareholder figures only for years backed by an Annual Return filing.',
    });
  }

  if (lateAccounts.length > 0) {
    const latePreview = lateAccounts
      .slice(0, 4)
      .map((l) => {
        const covidHint =
          l.fy === '2019-20' ? ' — likely reflects pandemic-era filing extensions into Dec 2020/Jan 2021' : '';
        return `FY ${l.fy} (${l.acc.id}) was filed on ${formatDisplayDate(l.acc.filedIso)} (${l.daysAfterFy} days after fiscal close, vs usual late-Oct AOC-4 window${covidHint}).`;
      })
      .join(' ');
    const lateSuffix = lateAccounts.length > 4 ? ` (+${lateAccounts.length - 4} more late filing(s)).` : '';

    anomalies.push({
      id: 'late-filings',
      severity: 'info',
      category: 'Delayed Filing',
      title: `Delayed accounts filing (${lateAccounts.slice(0, 4).map((l) => `FY ${l.fy}`).join(', ')}${lateAccounts.length > 4 ? ` +${lateAccounts.length - 4}` : ''})`,
      filingIds: lateAccounts.slice(0, 25).map((l) => l.acc.id),
      relatedFy: lateAccounts[0].fy,
      problem: `${latePreview}${lateSuffix}`,
      handling: 'Highlighted filing delay alongside the year performance so reviewers see timing context.',
    });
  }

  // Track Directors Tenure & Capital/Ownership Evolution chronologically
  const directorMap = new Map<string, DirectorTenure>();
  let initialCapitalInr = 0;
  let totalRaisedInr = 0;
  let totalSharesAllotted = 0;
  let incorporationDate: string | null = null;
  let latestShareholders: number | null = null;
  let latestShareholdersFy: string | null = null;
  const shareholderHistory: Array<{ fy: string; shareholders: number; filingId: string }> = [];

  for (const r of sortedChrono) {
    if (r.formKey === 'incorporation') {
      incorporationDate = r.filedIso;
      r.directors?.forEach((d) => {
        directorMap.set(d, {
          name: d,
          initials: getInitials(d),
          role: 'Founding Director',
          startDate: r.filedIso,
          endDate: null,
          status: 'Active',
          filingIds: [r.id],
        });
      });
      if (r.capitalInr) initialCapitalInr = r.capitalInr;
    } else if (r.formKey === 'director joined' && r.directorName) {
      const existing = directorMap.get(r.directorName);
      if (existing) {
        existing.status = 'Active';
        existing.endDate = null;
        existing.filingIds.push(r.id);
      } else {
        directorMap.set(r.directorName, {
          name: r.directorName,
          initials: getInitials(r.directorName),
          role: 'Appointed Director',
          startDate: r.filedIso,
          endDate: null,
          status: 'Active',
          filingIds: [r.id],
        });
      }
    } else if (r.formKey === 'director left' && r.directorName) {
      const existing = directorMap.get(r.directorName);
      if (existing) {
        existing.status = 'Resigned';
        existing.endDate = r.filedIso;
        existing.filingIds.push(r.id);
      } else {
        directorMap.set(r.directorName, {
          name: r.directorName,
          initials: getInitials(r.directorName),
          role: 'Former Director',
          startDate: null,
          endDate: r.filedIso,
          status: 'Resigned',
          filingIds: [r.id],
        });
      }
    } else if (r.formKey === 'share allotment') {
      if (r.raisedInr && r.raisedInr > 0) totalRaisedInr += r.raisedInr;
      if (r.shares && r.shares > 0) totalSharesAllotted += r.shares;
    } else if (r.formKey === 'annual return' && r.shareholders !== null) {
      latestShareholders = r.shareholders;
      latestShareholdersFy = r.financialYear;
      if (r.financialYear) {
        shareholderHistory.push({ fy: r.financialYear, shareholders: r.shareholders, filingId: r.id });
      }
    }
  }

  const directorTenures = Array.from(directorMap.values());
  const activeDirectors = directorTenures.filter((d) => d.status === 'Active').map((d) => d.name);

  // Build Year-by-Year Timeline (using pre-indexed maps)
  const timelineYears: TimelineYearEntry[] = [];
  const incRecs = sortedChrono.filter((r) => r.formKey === 'incorporation');
  if (incRecs.length > 0) {
    const inc = incRecs[0];
    const incText = `Incorporated on ${formatDisplayDate(inc.filedIso)} by founding directors ${inc.directors?.join(' and ') || '—'}.`;
    const incHead = `Founded with ${formatINR(inc.capitalInr)} initial capital`;
    timelineYears.push({
      key: 'incorporation',
      label: inc.filedIso ? inc.filedIso.slice(0, 4) : 'Start',
      sublabel: 'Incorporation',
      isGap: false,
      isMissingAccounts: false,
      isMissingAnnualReturn: false,
      account: null,
      events: incRecs,
      hasWarning: false,
      hasCritical: false,
      headlineReported: incHead,
      headlineCorrected: incHead,
      summaryReported: incText,
      summaryCorrected: incText,
    });
  }

  if (!Number.isNaN(minFyStart) && !Number.isNaN(maxFyStart)) {
    for (let y = minFyStart; y <= maxFyStart; y++) {
      const fy = formatFyFromStartYear(y);
      const acc = activeAccountByFy.get(fy) ?? null;
      const ar = annualReturnsByFy.get(fy) ?? null;
      const explicitInFy = recordsByExplicitFy.get(fy) ?? [];
      const derivedEventsInFy = eventRecordsByDerivedFy.get(fy) ?? [];
      const eventsInFy = [...explicitInFy, ...derivedEventsInFy];

      const isCompleteGap = !acc && !ar && eventsInFy.length === 0;
      const isMissingAccounts = !acc;
      const isMissingAnnualReturn = !ar;

      const revisedSuperseded = explicitInFy.filter(
        (r) => r.formKey === 'accounts' && r.statusTag === 'Superseded',
      );

      let headlineReported = '';
      let headlineCorrected = '';
      const eventParts: string[] = [];

      for (const ev of eventsInFy) {
        if (ev.formKey === 'accounts') continue;
        if (ev.formKey === 'share allotment') {
          const perShare =
            ev.shares && ev.shares > 0 && ev.raisedInr && ev.raisedInr > 0
              ? ` (~₹${Math.round(ev.raisedInr / ev.shares)}/share)`
              : '';
          eventParts.push(
            `Raised ${formatINR(ev.raisedInr)} via allotment of ${(ev.shares ?? 0).toLocaleString('en-IN')} shares${perShare} (${formatDisplayDate(ev.filedIso)}).`,
          );
        } else if (ev.formKey === 'loan registered') {
          eventParts.push(`Registered a ${formatINR(ev.amountInr)} loan from ${ev.lender ?? 'lender'} (${formatDisplayDate(ev.filedIso)}).`);
        } else if (ev.formKey === 'loan repaid') {
          const flagNote = ev.flags.includes('Impossible Date') ? ' [Flagged: repayment date precedes loan registration]' : '';
          eventParts.push(
            `Loan repayment of ${formatINR(ev.amountInr)} to ${ev.lender ?? 'lender'} dated ${formatDisplayDate(ev.filedIso)}${flagNote}.`,
          );
        } else if (ev.formKey === 'director left') {
          eventParts.push(`${ev.directorName ?? 'Director'} stepped down (${formatDisplayDate(ev.filedIso)}).`);
        } else if (ev.formKey === 'director joined') {
          eventParts.push(`${ev.directorName ?? 'Director'} joined the board (${formatDisplayDate(ev.filedIso)}).`);
        } else if (ev.formKey === 'annual return') {
          eventParts.push(`Annual return confirmed ${ev.shareholders} shareholder(s).`);
        } else {
          eventParts.push(`${ev.form}${ev.note ? `: ${ev.note}` : ''} (${formatDisplayDate(ev.filedIso)}).`);
        }
      }

      let accSummaryReported = '';
      let accSummaryCorrected = '';

      if (isCompleteGap) {
        headlineReported = 'Missing Filing Year — No Records Found';
        headlineCorrected = headlineReported;
        accSummaryReported = `No Accounts, Annual Return, or corporate events were filed for FY ${fy}.`;
        accSummaryCorrected = accSummaryReported;
      } else if (acc) {
        const formatAccLine = (revVal: number | null, profVal: number | null, isCorrectedView: boolean) => {
          const profitLabel =
            profVal === null
              ? 'profit omitted'
              : `${profVal < 0 ? 'Loss of' : 'Profit of'} ${formatINR(Math.abs(profVal))}`;
          const headline =
            revVal === null
              ? 'Accounts filed (revenue omitted)'
              : revVal < 0
              ? `Negative revenue (${formatINR(revVal)})`
              : `${formatINR(revVal)} revenue · ${profitLabel}`;

          const sentences: string[] = [];
          if (revVal !== null && profVal !== null) {
            if (profVal < 0) {
              sentences.push(`Recorded ${formatINR(revVal)} revenue with a net loss of ${formatINR(Math.abs(profVal))}.`);
            } else if (revVal > 0) {
              const margin = ((profVal / revVal) * 100).toFixed(1);
              sentences.push(`Generated ${formatINR(revVal)} revenue and ${formatINR(profVal)} profit (${margin}% margin).`);
            } else {
              sentences.push(`Recorded ${formatINR(revVal)} revenue and ${formatINR(profVal)} profit.`);
            }
          }
          if (revisedSuperseded.length > 0) {
            sentences.push(`Figures reflect revised filing ${acc.id} (superseding ${revisedSuperseded.map((s) => s.id).join(', ')}).`);
          }
          if (acc.flags.includes('Late Filing')) {
            sentences.push(`Filed late on ${formatDisplayDate(acc.filedIso)}.`);
          }
          if (acc.unitAnomaly) {
            sentences.push(
              isCorrectedView
                ? `Adjusted from raw "${acc.unitAnomaly.reportedUnit}" (${formatINR(acc.unitAnomaly.reportedRevenueInr)}) to "crores" (${formatINR(acc.unitAnomaly.correctedRevenueInr)}).`
                : `Warning: reported unit "${acc.unitAnomaly.reportedUnit}" likely meant "crores" (${formatINR(acc.unitAnomaly.correctedRevenueInr)} rev / ${formatINR(acc.unitAnomaly.correctedProfitInr)} profit).`,
            );
          }
          return { headline, text: sentences.join(' ') };
        };

        const rep = formatAccLine(acc.revenueInr, acc.profitInr, false);
        const corr = acc.unitAnomaly
          ? formatAccLine(acc.unitAnomaly.correctedRevenueInr, acc.unitAnomaly.correctedProfitInr, true)
          : rep;

        headlineReported = rep.headline;
        headlineCorrected = corr.headline;
        accSummaryReported = rep.text;
        accSummaryCorrected = corr.text;
      } else {
        headlineReported = 'Missing Accounts & Annual Return · Board/Event Filings Only';
        headlineCorrected = headlineReported;
        accSummaryReported = `Statutory Accounts and Annual Return were not filed for FY ${fy}.`;
        accSummaryCorrected = accSummaryReported;
      }

      const joinParts = (accPart: string) => [accPart, ...eventParts].filter(Boolean).join(' ');
      const hasCritical = Boolean(
        isMissingAccounts || acc?.unitAnomaly || eventsInFy.some((e) => e.flags.includes('Impossible Date')),
      );
      const hasWarning = Boolean(
        hasCritical || (acc && acc.flags.length > 0) || eventsInFy.some((e) => e.flags.length > 0),
      );

      timelineYears.push({
        key: fy,
        label: `FY ${fy}`,
        sublabel: isCompleteGap
          ? 'Filing Gap'
          : isMissingAccounts
          ? 'Missing Accounts'
          : acc
          ? `Filed ${formatDisplayDate(acc.filedIso)}`
          : 'Event Year',
        isGap: isCompleteGap,
        isMissingAccounts,
        isMissingAnnualReturn,
        account: acc,
        annualReturn: ar,
        events: eventsInFy,
        hasWarning,
        hasCritical,
        headlineReported,
        headlineCorrected,
        summaryReported: joinParts(accSummaryReported),
        summaryCorrected: joinParts(accSummaryCorrected),
      });
    }
  }

  // Build Chart Series with annotated milestone badges
  const chartPoints: ChartPoint[] = [];
  if (!Number.isNaN(minFyStart) && !Number.isNaN(maxFyStart)) {
    for (let y = minFyStart; y <= maxFyStart; y++) {
      const fy = formatFyFromStartYear(y);
      const acc = activeAccountByFy.get(fy) ?? null;
      const events = [
        ...(recordsByExplicitFy.get(fy) ?? []),
        ...(eventRecordsByDerivedFy.get(fy) ?? []),
      ];
      const badges: string[] = [];
      if (!acc) {
        badges.push(events.length > 0 ? 'No Accounts' : 'Missing FY');
      } else {
        if (acc.unitAnomaly) badges.push('100× Flag');
        if (acc.flags.includes('Revised Active')) badges.push('Revised');
        if (acc.profitInr !== null && acc.profitInr < 0) badges.push('Loss');
      }
      if (events.some((e) => e.formKey === 'share allotment')) badges.push('Equity');
      if (events.some((e) => e.formKey === 'loan registered')) badges.push('Loan');
      if (events.some((e) => e.formKey === 'director joined' || e.formKey === 'director left')) badges.push('Board');

      const revRep = acc ? acc.revenueInr : null;
      const profRep = acc ? acc.profitInr : null;
      const revCorr = acc ? (acc.unitAnomaly ? acc.unitAnomaly.correctedRevenueInr : acc.revenueInr) : null;
      const profCorr = acc ? (acc.unitAnomaly ? acc.unitAnomaly.correctedProfitInr : acc.profitInr) : null;

      chartPoints.push({
        fy,
        shortLabel: `'${String(y).slice(2)}–${String((y + 1) % 100).padStart(2, '0')}`,
        isGap: !acc,
        hasNonAccountEvents: !acc && events.length > 0,
        revenueReported: revRep,
        profitReported: profRep,
        revenueCorrected: revCorr,
        profitCorrected: profCorr,
        marginReportedPct: revRep && revRep > 0 && profRep !== null ? Number(((profRep / revRep) * 100).toFixed(1)) : null,
        marginCorrectedPct: revCorr && revCorr > 0 && profCorr !== null ? Number(((profCorr / revCorr) * 100).toFixed(1)) : null,
        hasUnitAnomaly: Boolean(acc?.unitAnomaly),
        unitAnomaly: acc?.unitAnomaly,
        isRevised: Boolean(acc?.flags.includes('Revised Active')),
        isLate: Boolean(acc?.flags.includes('Late Filing')),
        filingId: acc ? acc.id : null,
        milestoneBadges: badges,
      });
    }
  }

  const firstAcc = sortedAccountFys.length > 0 ? (activeAccountByFy.get(sortedAccountFys[0]) ?? null) : null;
  const latestAcc = sortedAccountFys.length > 0 ? (activeAccountByFy.get(sortedAccountFys[sortedAccountFys.length - 1]) ?? null) : null;
  const prevAcc = sortedAccountFys.length > 1 ? (activeAccountByFy.get(sortedAccountFys[sortedAccountFys.length - 2]) ?? null) : null;
  const spanYears = !Number.isNaN(minFyStart) && !Number.isNaN(maxFyStart) ? maxFyStart - minFyStart + 1 : 0;

  const criticalCount = anomalies.filter((a) => a.severity === 'critical').length;
  const warningCount = anomalies.filter((a) => a.severity === 'warning').length;
  const infoCount = anomalies.filter((a) => a.severity === 'info').length;

  const getStoryBeats = (useCorrectedUnits: boolean): ExecutiveStoryBeats => {
    if (!latestAcc || !firstAcc) {
      return {
        headline: `${companyName} has ${dedupedRecords.length} filing(s) recorded in this dataset.`,
        growthBeat: 'No Accounts filings were found to track revenue and profit.',
        capitalDebtBeat:
          totalRaisedInr > 0 || loans.length > 0
            ? `Equity raised: ${formatINR(totalRaisedInr)} · Loans recorded: ${loans.length}.`
            : 'No share allotment or loan filings recorded.',
        governanceAuditBeat: `Led by ${activeDirectors.join(' and ') || 'recorded directors'}. ${anomalies.length} audit note(s) surfaced.`,
      };
    }

    const startRevVal = useCorrectedUnits && firstAcc.unitAnomaly ? firstAcc.unitAnomaly.correctedRevenueInr : firstAcc.revenueInr;
    const endRevVal = useCorrectedUnits && latestAcc.unitAnomaly ? latestAcc.unitAnomaly.correctedRevenueInr : latestAcc.revenueInr;
    const endProfVal = useCorrectedUnits && latestAcc.unitAnomaly ? latestAcc.unitAnomaly.correctedProfitInr : latestAcc.profitInr;

    const startRev = formatINR(startRevVal);
    const endRev = formatINR(endRevVal);
    const endProf = formatINR(Math.abs(endProfVal ?? 0));
    const profPhrase =
      endProfVal === null
        ? 'no net profit figure reported'
        : endProfVal < 0
        ? `a net loss of ${endProf}`
        : `${endProf} in net profit`;

    const incYear = incorporationDate ? `Incorporated in ${incorporationDate.slice(0, 4)}, ` : '';
    let growthBeat = '';
    if (firstAcc.financialYear === latestAcc.financialYear) {
      growthBeat = `${incYear}${companyName} reported ${endRev} in revenue and ${profPhrase} in FY ${latestAcc.financialYear}.`;
    } else if (startRevVal && endRevVal && startRevVal > 0 && endRevVal >= startRevVal) {
      const mult = Math.round((endRevVal / startRevVal) * 10) / 10;
      const multText = mult >= 1.5 ? ` (${mult}× expansion)` : '';
      const midLoss = dedupedRecords.some(
        (r) => r.formKey === 'accounts' && r.profitInr !== null && r.profitInr < 0 && r.financialYear !== firstAcc.financialYear,
      );
      const dipPhrase = midLoss ? ' after weathering an interim loss year,' : '';
      growthBeat = `${incYear}revenue scaled from ${startRev} (FY ${firstAcc.financialYear}) to ${endRev} (FY ${latestAcc.financialYear})${multText},${dipPhrase} delivering ${profPhrase}.`;
    } else {
      growthBeat = `${incYear}revenue shifted from ${startRev} (FY ${firstAcc.financialYear}) to ${endRev} (FY ${latestAcc.financialYear}), posting ${profPhrase}.`;
    }

    const capParts: string[] = [];
    if (totalRaisedInr > 0) {
      capParts.push(`Raised ${formatINR(totalRaisedInr)} in equity (${totalSharesAllotted.toLocaleString('en-IN')} shares)`);
    } else if (initialCapitalInr > 0) {
      capParts.push(`Founded with ${formatINR(initialCapitalInr)} initial capital`);
    }
    if (latestShareholders !== null) {
      capParts.push(`expanding to ${latestShareholders} shareholders (FY ${latestShareholdersFy})`);
    }
    const loanFlagged = loans.filter((l) => l.status === 'Disputed Chronology');
    const loanText =
      loans.length > 0
        ? loanFlagged.length > 0
          ? loanFlagged.length === 1
            ? `Registered ${formatINR(loanFlagged[0].amountInr)} loan from ${loanFlagged[0].lender} — repayment date flagged as disputed chronology.`
            : `${loans.length} loan facilities recorded (${loanFlagged.length} with disputed repayment chronology).`
          : `Tracked ${loans.length} loan facility record(s).`
        : '';

    const capitalDebtBeat = [capParts.length ? `${capParts.join(', ')}.` : '', loanText].filter(Boolean).join(' ') || 'No capital raises or debt charges filed.';

    const formerCount = directorTenures.filter((d) => d.status === 'Resigned').length;
    const boardText =
      activeDirectors.length > 0
        ? `Currently led by ${activeDirectors.join(' and ')}${formerCount > 0 ? ` (${formerCount} board transition recorded)` : ''}.`
        : 'Director details unavailable.';

    const auditSummary =
      criticalCount > 0
        ? `Audit flagged ${criticalCount} critical integrity issue(s) (${warningCount} warning, ${infoCount} auto-standardized) requiring CA/legal verification.`
        : anomalies.length > 0
        ? `Audit completed with ${warningCount} warning(s) and ${infoCount} automatic standardizations.`
        : 'All financial and governance filings passed consistency checks.';

    return {
      headline: `${companyName}: ${startRev} → ${endRev} across ${spanYears || 1} fiscal year(s)`,
      growthBeat,
      capitalDebtBeat,
      governanceAuditBeat: `${boardText} ${auditSummary}`,
    };
  };

  const buildExecutivePlainText = (useCorrectedUnits: boolean): string => {
    const beats = getStoryBeats(useCorrectedUnits);
    const lines = [
      `MAKESURE CORPORATE DOSSIER — ${companyName.toUpperCase()}`,
      `============================================================`,
      `1. Growth & Profitability: ${beats.growthBeat}`,
      `2. Capital & Debt: ${beats.capitalDebtBeat}`,
      `3. Governance & Audit: ${beats.governanceAuditBeat}`,
      ``,
      `AUDIT FINDINGS (${anomalies.length}):`,
      ...anomalies.map((a, idx) => `${idx + 1}. [${a.severity.toUpperCase()}] ${a.title} — ${a.handling}`),
    ];
    return lines.join('\n');
  };

  return {
    status: 'ok',
    company: companyName,
    sourceNote,
    rawCount,
    cleanCount: dedupedRecords.length,
    spanYears,
    incorporationDate,
    initialCapitalInr,
    totalRaisedInr,
    totalSharesAllotted,
    directors: activeDirectors,
    directorTenures,
    loans,
    shareholderHistory,
    latestShareholders,
    latestShareholdersFy,
    firstAcc,
    latestAcc,
    prevAcc,
    hasUnitAnomaly: Boolean(primaryUnitAnomaly),
    primaryUnitAnomaly,
    anomalies,
    severityCounts: {
      critical: criticalCount,
      warning: warningCount,
      info: infoCount,
    },
    chartPoints,
    timelineYears,
    records: sortedChrono,
    allParsedRecords: parsedRecords,
    getStoryBeats,
    buildExecutivePlainText,
  };
}

/**
 * Generates a 500+ filing synthetic payload to verify long-input performance & pagination.
 */
export function generateLargeDataset(count = 540): RawCompanyPayload {
  const filings: RawFilingRecord[] = [
    {
      id: 'L1001',
      form: 'Incorporation',
      filed: '2006-04-18',
      financial_year: null,
      directors: ['Ananya Iyer', 'Rohan Kulkarni'],
      capital_inr: 500000,
    },
  ];
  let seq = 1002;
  const startYear = 2006;
  for (let i = 0; i < 19; i++) {
    const y = startYear + i;
    if (y === 2020) continue; // Keep FY 2020-21 as an explicit missing gap year
    const fy = formatFyFromStartYear(y);
    const rev = Number((45 + i * 38 + Math.sin(i) * 12).toFixed(1));
    const prof = Number((rev * (0.07 + (i % 3) * 0.015)).toFixed(1));
    filings.push({
      id: `L${seq++}`,
      form: 'Accounts',
      filed: `${y + 1}-10-25`,
      financial_year: fy,
      unit: 'lakhs',
      revenue: rev,
      profit: prof,
    });
    filings.push({
      id: `L${seq++}`,
      form: 'Annual return',
      filed: `${y + 1}-11-22`,
      financial_year: fy,
      shareholders: 2 + Math.floor(i / 4),
    });
    const extraPerYear = Math.floor((count - 36) / 18);
    for (let j = 0; j < extraPerYear; j++) {
      const month = String((j % 12) + 1).padStart(2, '0');
      const day = String(((j * 3) % 27) + 1).padStart(2, '0');
      const eventYear = Number(month) >= 4 ? y : y + 1;
      filings.push({
        id: `L${seq++}`,
        form: j % 5 === 0 ? 'Share allotment' : j % 3 === 0 ? 'Loan registered' : 'Compliance update',
        filed: `${eventYear}-${month}-${day}`,
        financial_year: null,
        shares: j % 5 === 0 ? 1000 : undefined,
        raised_inr: j % 5 === 0 ? 250000 : undefined,
        lender: j % 3 === 0 ? 'Metro Industrial Bank' : undefined,
        amount_inr: j % 3 === 0 ? 1500000 : undefined,
      });
    }
  }
  return {
    note: 'Synthetic 500+ filing stress test dataset',
    company: 'Vardhaman Precision Components Limited',
    filings,
  };
}
