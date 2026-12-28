import { describe, expect, it } from 'vitest';
import { TARANGINI_RAW_DATA } from '../../data/tarangini';
import { analyzeCompanyFilings, generateLargeDataset, normalizeFinancialYear } from './engine';

describe('MakeSure Filing Story Engine', () => {
  it('analyzes Tarangini and surfaces all planted data anomalies accurately', () => {
    const res = analyzeCompanyFilings(TARANGINI_RAW_DATA);
    expect(res.status).toBe('ok');
    if (res.status !== 'ok') return;

    expect(res.company).toBe('Tarangini Packaging Private Limited');
    expect(res.rawCount).toBe(19);
    expect(res.cleanCount).toBe(18);
    expect(res.directors).toEqual(['Meera Joshi', 'Farah Khan']);
    expect(res.directorTenures).toHaveLength(3);
    expect(res.loans[0]?.status).toBe('Disputed Chronology');
    expect(res.latestShareholders).toBe(5);

    const anomalyIds = res.anomalies.map((a) => a.id);
    expect(anomalyIds).toContain('mixed-date-formats');
    expect(anomalyIds).toContain('duplicate-filings');
    expect(anomalyIds).toContain('mixed-units');
    expect(anomalyIds).toContain('revised-2021-22');
    expect(anomalyIds).toContain('unit-mismatch-2023-24');
    expect(anomalyIds).toContain('loan-chronology-S1190');
    expect(anomalyIds).toContain('missing-fys');
    expect(anomalyIds).toContain('missing-annual-returns');
    expect(anomalyIds).toContain('late-filings');

    // S1190 chronology hint must cite immediate predecessor S1171, not S1001
    const loanAudit = res.anomalies.find((a) => a.id === 'loan-chronology-S1190');
    expect(loanAudit?.problem).toContain('S1171');
    expect(loanAudit?.problem).not.toContain('S1001');

    // FY 2020-21 has Dec 2020 director events but missing Accounts & Annual Return
    const fy2021 = res.timelineYears.find((t) => t.key === '2020-21');
    expect(fy2021?.isMissingAccounts).toBe(true);
    expect(fy2021?.hasCritical).toBe(true);

    // FY 2021-22 uses revised S1171
    const fy2122 = res.chartPoints.find((p) => p.fy === '2021-22');
    expect(fy2122?.filingId).toBe('S1171');
    expect(fy2122?.revenueReported).toBe(41_290_000);

    // FY 2023-24 keeps reported and offers corrected
    const fy2324 = res.chartPoints.find((p) => p.fy === '2023-24');
    expect(fy2324?.hasUnitAnomaly).toBe(true);
    expect(fy2324?.revenueReported).toBe(891_000);
    expect(fy2324?.revenueCorrected).toBe(89_100_000);
  });

  it('normalizes non-standard FY labels and handles negative revenue or single-year payloads safely', () => {
    expect(normalizeFinancialYear('FY2022-23').canonical).toBe('2022-23');
    expect(normalizeFinancialYear('2022-2023').canonical).toBe('2022-23');
    expect(normalizeFinancialYear('2022/23').canonical).toBe('2022-23');

    const res = analyzeCompanyFilings({
      company: 'Edge Case Exports Ltd',
      filings: [
        {
          id: 'E1',
          form: 'Accounts',
          filed: '2023-10-15',
          financial_year: 'FY 2022-2023',
          unit: 'lakhs',
          revenue: '-12.5',
          profit: '-20',
        },
      ],
    });
    expect(res.status).toBe('ok');
    if (res.status !== 'ok') return;

    expect(res.chartPoints[0]?.fy).toBe('2022-23');
    expect(res.chartPoints[0]?.marginReportedPct).toBeNull();
    expect(res.anomalies.some((a) => a.id === 'negative-revenue')).toBe(true);
    const beats = res.getStoryBeats(true);
    expect(beats.growthBeat).toContain('net loss of');
    expect(beats.growthBeat).not.toContain('pandemic');
  });

  it('matches multiple identical loans 1-to-1 and handles omitted FY/profit cleanly', () => {
    const res = analyzeCompanyFilings({
      company: 'Multi Loan Logistics Pvt Ltd',
      filings: [
        { id: 'M1', form: 'Loan registered', filed: '2021-01-10', lender: 'Axis Bank', amount_inr: 5000000 },
        { id: 'M2', form: 'Loan registered', filed: '2021-06-15', lender: 'Axis Bank', amount_inr: 5000000 },
        { id: 'M3', form: 'Loan repaid', filed: '2022-01-10', lender: 'Axis Bank', amount_inr: 5000000 },
        { id: 'M4', form: 'Loan repaid', filed: '2022-07-01', lender: 'Axis Bank', amount_inr: 5000000 },
        { id: 'M5', form: 'Accounts', filed: '2023-10-20', financial_year: null, unit: 'lakhs', revenue: 120 },
      ],
    });
    expect(res.status).toBe('ok');
    if (res.status !== 'ok') return;

    expect(res.loans).toHaveLength(2);
    expect(res.loans.every((l) => l.status === 'Repaid')).toBe(true);
    expect(res.latestAcc?.financialYear).toBe('2023-24');
    expect(res.timelineYears.find((t) => t.key === '2023-24')?.headlineReported).toContain('profit omitted');

    // 0-annual-returns test: must never render "only for ;"
    const arAudit = res.anomalies.find((a) => a.id === 'missing-annual-returns');
    expect(arAudit?.problem).toContain('No Annual Return (MGT-7) filings found');
    expect(arAudit?.problem).not.toContain('only for ;');
  });

  it('handles empty, malformed, schema error, empty filings, and 500+ filings cleanly', () => {
    expect(analyzeCompanyFilings('').status).toBe('empty');
    expect(analyzeCompanyFilings('   ').status).toBe('empty');
    expect(analyzeCompanyFilings('{ "company": "Bad" ').status).toBe('syntax_error');
    expect(analyzeCompanyFilings('["not-an-object"]').status).toBe('schema_error');
    expect(analyzeCompanyFilings({ company: 'Missing Filings' }).status).toBe('schema_error');
    expect(analyzeCompanyFilings({ company: 'Empty Co', filings: [] }).status).toBe('empty_filings');

    const large = generateLargeDataset(540);
    const res = analyzeCompanyFilings(large);
    expect(res.status).toBe('ok');
    if (res.status !== 'ok') return;

    expect(res.rawCount).toBeGreaterThanOrEqual(500);
    expect(res.chartPoints.length).toBe(19);
    expect(res.timelineYears.find((t) => t.key === '2020-21')?.isGap).toBe(true);
  });
});
