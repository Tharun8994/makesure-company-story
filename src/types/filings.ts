export interface RawFilingRecord {
  id?: string;
  form?: string;
  filed?: string;
  financial_year?: string | null;
  unit?: string;
  revenue?: number | string;
  profit?: number | string;
  note?: string;
  directors?: string[];
  name?: string;
  capital_inr?: number | string;
  shareholders?: number | string;
  shares?: number | string;
  raised_inr?: number | string;
  lender?: string;
  amount_inr?: number | string;
  [key: string]: unknown;
}

export interface RawCompanyPayload {
  note?: string;
  company?: string;
  filings: RawFilingRecord[];
}

export type AnomalySeverity = 'critical' | 'warning' | 'info';

export interface UnitAnomalyInfo {
  reportedUnit: string;
  suspectedUnit: string;
  reportedRevenueInr: number;
  reportedProfitInr: number | null;
  correctedRevenueInr: number;
  correctedProfitInr: number | null;
  prevRevenueInr: number;
  nextRevenueInr: number;
  dropPct: number;
}

export interface NormalizedFiling {
  rawIndex: number;
  id: string;
  idNum: number;
  form: string;
  formKey: string;
  filedRaw: string | null;
  filedIso: string | null;
  filedTs: number;
  filedValid: boolean;
  dateFormat: string;
  financialYearRaw: string | null;
  financialYear: string | null;
  derivedFy: string | null;
  unit: string | null;
  rawRevenue: number | null;
  rawProfit: number | null;
  revenueInr: number | null;
  profitInr: number | null;
  note: string | null;
  directors: string[] | null;
  directorName: string | null;
  capitalInr: number | null;
  shareholders: number | null;
  shares: number | null;
  raisedInr: number | null;
  lender: string | null;
  amountInr: number | null;
  statusTag: string;
  flags: string[];
  unitAnomaly?: UnitAnomalyInfo;
  raw: RawFilingRecord;
}

export interface AuditDiffItem {
  label: string;
  before: string;
  after: string;
}

export interface AuditAnomaly {
  id: string;
  severity: AnomalySeverity;
  category: string;
  title: string;
  filingIds: string[];
  relatedFy?: string;
  problem: string;
  handling: string;
  diff?: AuditDiffItem;
}

export interface DirectorTenure {
  name: string;
  initials: string;
  role: string;
  startDate: string | null;
  endDate: string | null;
  status: 'Active' | 'Resigned';
  filingIds: string[];
}

export interface LoanRecord {
  lender: string;
  amountInr: number | null;
  registeredDate: string | null;
  registeredId: string | null;
  repaidDate: string | null;
  repaidId: string | null;
  status: 'Disputed Chronology' | 'Repaid' | 'Open Charge';
  note: string;
}

export interface TimelineYearEntry {
  key: string;
  label: string;
  sublabel: string;
  isGap: boolean;
  isMissingAccounts: boolean;
  isMissingAnnualReturn: boolean;
  account: NormalizedFiling | null;
  annualReturn?: NormalizedFiling | null;
  events: NormalizedFiling[];
  hasWarning: boolean;
  hasCritical: boolean;
  headlineReported: string;
  headlineCorrected: string;
  summaryReported: string;
  summaryCorrected: string;
}

export interface ChartPoint {
  fy: string;
  shortLabel: string;
  isGap: boolean;
  hasNonAccountEvents: boolean;
  revenueReported: number | null;
  profitReported: number | null;
  revenueCorrected: number | null;
  profitCorrected: number | null;
  marginReportedPct: number | null;
  marginCorrectedPct: number | null;
  hasUnitAnomaly: boolean;
  unitAnomaly?: UnitAnomalyInfo;
  isRevised: boolean;
  isLate: boolean;
  filingId: string | null;
  milestoneBadges: string[];
}

export type AnalysisStatus =
  | 'ok'
  | 'empty'
  | 'syntax_error'
  | 'schema_error'
  | 'empty_filings';

export interface AnalysisErrorResult {
  status: Exclude<AnalysisStatus, 'ok'>;
  company?: string;
  errorTitle: string;
  errorMessage: string;
}

export interface ExecutiveStoryBeats {
  headline: string;
  growthBeat: string;
  capitalDebtBeat: string;
  governanceAuditBeat: string;
}

export interface AnalysisSuccessResult {
  status: 'ok';
  company: string;
  sourceNote: string | null;
  rawCount: number;
  cleanCount: number;
  spanYears: number;
  incorporationDate: string | null;
  initialCapitalInr: number;
  totalRaisedInr: number;
  totalSharesAllotted: number;
  directors: string[];
  directorTenures: DirectorTenure[];
  loans: LoanRecord[];
  shareholderHistory: Array<{ fy: string; shareholders: number; filingId: string }>;
  latestShareholders: number | null;
  latestShareholdersFy: string | null;
  firstAcc: NormalizedFiling | null;
  latestAcc: NormalizedFiling | null;
  prevAcc: NormalizedFiling | null;
  hasUnitAnomaly: boolean;
  primaryUnitAnomaly: { fy: string; info: UnitAnomalyInfo; filingId: string } | null;
  anomalies: AuditAnomaly[];
  severityCounts: {
    critical: number;
    warning: number;
    info: number;
  };
  chartPoints: ChartPoint[];
  timelineYears: TimelineYearEntry[];
  records: NormalizedFiling[];
  allParsedRecords: NormalizedFiling[];
  getStoryBeats: (useCorrectedUnits: boolean) => ExecutiveStoryBeats;
  buildExecutivePlainText: (useCorrectedUnits: boolean) => string;
}

export type AnalysisResult = AnalysisSuccessResult | AnalysisErrorResult;
