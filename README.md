# MakeSure — Corporate Filing Intelligence

MakeSure turns raw corporate filing lists into a clear, audited company story that a business owner, Chartered Accountant, or lawyer can understand in sixty seconds.

## Key Capabilities

- **Pre-Built Sample Dossier (`Tarangini Packaging Private Limited`):** 1-click access to a 9-year corporate history (2016–2025) with revenue/profit trends, leadership transitions, capital raises, debt events, and surfaced filing flaws.
- **Custom JSON Analyzer (`Dump & Analyze`):** Paste or upload any company's filings JSON—or run 1-click stress tests for **Empty**, **Malformed JSON**, and **500+ Filing** datasets.
- **Deterministic Filing Audit Engine (`src/lib/filings/engine.ts`):**
  - Standardizes mixed date formats (`YYYY-MM-DD`, `DD/MM/YYYY`)
  - Normalizes mixed units (`rupees`, `lakhs`, `crores`) into canonical INR
  - Deduplicates identical filings (`S1081`)
  - Applies revised accounts (`S1171`) over superseded ones (`S1166`) with revision deltas
  - Flags probable 100× unit mislabeling (`S1239`) with an interactive **As Reported vs. Corrected** toggle
  - Catches impossible loan chronology (`S1190` dated before `S1102`)
  - Marks missing fiscal years (`2020-21`), missing annual returns, and delayed filings transparently

## Local Development

```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:5173
npm test         # Runs Vitest unit tests
npm run build    # Type-checks and builds production bundle into dist/
```

## Architecture

- `src/types/filings.ts` — TypeScript domain models for raw filings, normalized records, anomalies, chart points, and timelines
- `src/lib/filings/engine.ts` — Framework-free parsing, normalization, anomaly detection, and narrative engine
- `src/lib/filings/engine.test.ts` — Unit tests covering Tarangini anomalies and edge cases
- `src/pages/` — `HomePage`, `DossierPage`, `AnalyzerPage`
- `src/components/` — `Header`, `AuditLoader`, `RevenueProfitChart`, `TimelineSection`, `AuditSection`, `LedgerTable`, `ErrorStateCard`
- `vercel.json` — SPA fallback rewrites for Vercel deployment
