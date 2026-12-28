# Deep Analysis & End-to-End Plan — FileSure Take-Home ("A company's story")

## 1. Looking From Your Shoes (What Actually Matters to Win This)

Notice the grading breakdown (100 points):
1. **AI steering — 35 pts** (BIGGEST single weight! They read `ai-chats/*.md` unedited + ask about it in the video + test it live in the 30-min round)
2. **System architecture — 20 pts** (Clean separation: data parsing/normalization/validation engine vs presentation/UI, tests, edge-case resilience)
3. **Functionality — 20 pts** (Finds all hidden data problems, works when input is empty / wrong / very long, responsive mobile + laptop)
4. **Presentation — 15 pts** (Clear story a business owner understands in 1 minute, no instructions needed, video walkthrough)
5. **Design — 10 pts** (Looks ready for `filesure.in` tomorrow — for CAs, lawyers, and business owners)

### Critical Traps to Avoid
1. **Silent auto-fixes without telling the user:** In compliance/legal/financial tools, silently changing `8.91 lakhs` to `8.91 crores` or dropping `S1166` without explanation is dangerous. Every fix or flag must be transparent and traceable back to the filing ID (`S1081`, `S1171`, etc.).
2. **Ignoring custom input edge cases:** The rubric explicitly says: *"What it shows when the input is empty, wrong, or very long"*. If we only hardcode `filings-raw.json` with no way to paste/upload/clear/test custom JSON, automated or manual evaluators testing empty/malformed/huge inputs won't see how our app handles them!
   - Solution: Load `Tarangini Packaging Private Limited` by default so a first-time visitor gets the full story **immediately in 1 minute with zero instructions**, AND provide a clean, unobtrusive **"Load / Paste Filings JSON"** drawer/modal (or expandable data source bar) where someone can:
     - Reset to the Tarangini sample
     - Paste or upload any JSON (including empty, invalid syntax, wrong schema, partial fields, or 500+ filings)
     - Try quick test presets (e.g. Empty, Malformed, Large dataset) OR paste their own!
3. **AI Chats & Video Disqualification Rules:**
   - *"Without the AI chats and the video, the project is not reviewed."*
   - *"Don't ask the AI to write out the chat for you: that is a rewrite, not the chat."*
   - *"If you read from a script, we can't take your project forward."*
   - Because AI steering is 35% of the score, **how you interact in this chat matters**: give clear context, review outputs critically, catch bugs/UX flaws, and steer refinements rather than blindly accepting the first draft.

---

## 2. Complete Audit of Hidden Problems in `filings-raw.json`

| # | Filing ID(s) | Problem | Exact Details | How Our Engine & UI Handle It |
|---|---|---|---|---|
| 1 | `S1081` (x2) | **Duplicate filing + mixed date format** | Appears twice for FY `2018-19` (`29/10/2019` and `2019-10-29`) with identical revenue (`214.7 L`) & profit (`18.2 L`). | Parse both `YYYY-MM-DD` and `DD/MM/YYYY` strictly; deduplicate exact/ID duplicates; keep 1 canonical record & show an audit log entry (`S1081` deduplicated + date normalized). |
| 2 | `S1014`, `S1042`–`S1171`, `S1204`, `S1239`, `S1266` | **Mixed monetary units** | `2016-17` is in `rupees` (`1,840,000`), `2017-18` to `2021-22` in `lakhs`, `2022-23` in `crores` (`6.38`), `2023-24` & `2024-25` in `lakhs`. | Normalize every monetary field into INR (`amountInr`) and formatted Indian Lakhs/Crores for fair year-over-year comparison. |
| 3 | `S1239` (FY `2023-24`) | **Probable 100x unit mislabeling (`lakhs` vs `crores`)** | Reported as `unit: "lakhs"`, `revenue: 8.91`, `profit: 0.77`. Surrounding years are `6.38 Cr` (`2022-23`) and `11.246 Cr` (`2024-25`). `8.91 Cr` gives an 8.64% margin and smooth growth curve (`4.13 -> 6.38 -> 8.91 -> 11.25 Cr`), whereas `8.91 L` implies a 98.6% crash and 126x rebound. | Flag as **High-Severity Unit Anomaly**. Show the reported value honestly (`₹8.91 L`) + explain the 100x mismatch. Offer an interactive **"Interpret S1239 as Crores (₹8.91 Cr) / Show As Reported"** toggle so charts & YoY stats can be inspected both ways without hiding raw data! |
| 4 | `S1166` vs `S1171` (FY `2021-22`) | **Revised / Superseded Accounts** | `S1166` (filed `2022-10-27`: Rev ₹402.9 L, Profit ₹31.5 L) followed by `S1171` (filed `2022-12-15`, `note: "Revised"`: Rev ₹412.9 L, Profit ₹29.8 L). | Use `S1171` as the active FY `2021-22` figures; mark `S1166` as **Superseded** with revision delta (+₹10.0 L rev, -₹1.7 L profit) visible on inspection. Never sum both. |
| 5 | `S1190` vs `S1102` | **Impossible chronology + out-of-order array** | `S1102` (`Loan registered`, ₹1.20 Cr) is dated `2020-01-20`. `S1190` (`Loan repaid`, ₹1.20 Cr) is dated `2019-06-30` (7 months BEFORE registration!), even though ID `S1190` sits between Dec 2022 and Oct 2023. | Flag as **Timeline / Date Anomaly**. Explain that repayment predates registration while ID `S1190` suggests a likely filing/typo year error (e.g. `2023-06-30`). Sort timeline safely and surface the warning on both the loan card and data-health panel. |
| 6 | FY `2020-21` | **Missing financial year** | Accounts exist for `2016-17`..`2019-20` and `2021-22`..`2024-25`, with zero filings in FY `2020-21` (and zero filings in calendar year 2021 after Jan). | Render `2020-21` explicitly as a **Missing Year / Filing Gap** in both the year-by-year story and the revenue/profit chart (dashed/broken gap, never plotted as `₹0`). |
| 7 | `Annual return` & `S1129` | **Missing Annual Returns + late filing** | Annual returns only appear for `2016-17`, `2017-18`, and `2022-23` (jumping from 2 to 5 shareholders after the Feb 2019 share allotment `S1077`). Also `S1129` (FY `2019-20`) was filed `2021-01-12` (Jan instead of Oct). | Surface Annual Return gaps in the compliance/data-health summary, note the shareholder jump (2 -> 5) alongside the `S1077` share allotment (15,000 shares / ₹45 L), and note the Jan 2021 delayed filing for COVID-impacted FY `2019-20`. |

---

## 3. End-to-End Process (Start to Finish)

1. **Phase 1: Align on Scope, Architecture & UX (Now)**
   - Confirm tech stack (e.g., Next.js / React + TypeScript + Tailwind CSS + clean SVG/custom responsive charts or lightweight chart library + Vitest unit tests for the data engine).
   - Confirm aesthetic direction tailored to `filesure.in` (editorial financial clarity: crisp light theme, FileSure-inspired clean slate/indigo-purple or authoritative ink-and-paper palette, tabular numerals, scannable in 60 seconds).
2. **Phase 2: Build the Pure Data Engine + Unit Tests (`src/lib/filings/`)**
   - Strictly separate parsing, validation, normalization, anomaly detection, and narrative/story generation from UI components (easy to test, easy to explain in video, easy to modify in the live 30-min interview!).
   - Handle: empty input, invalid JSON, non-array filings, missing required fields, bad dates, unknown units, negative/zero values, duplicate IDs, revisions, missing FYs, and very long inputs (hundreds/thousands of filings with pagination/virtualization/windowing & summary caps).
   - Write comprehensive unit tests covering Tarangini + all edge cases.
3. **Phase 3: Build the UI & Responsive Experience**
   - **60-Second Executive Story Hero:** Company header, plain-English 3–4 sentence narrative ("In 9 years, Tarangini grew from ₹18.4 L revenue to ₹11.25 Cr..."), 4 KPI cards (Latest Revenue, Latest Profit & Margin, Active Directors, Data Health Warnings).
   - **Revenue & Profit Visuals:** Responsive dual/combo chart (Revenue bars + Profit line/markers, or toggleable view) with clear handling of the `2020-21` gap and the `2023-24` unit-anomaly toggle (`As Reported` vs `Unit-Corrected`).
   - **Year-by-Year Story Timeline:** Chronological/FY cards combining financial performance + corporate events (incorporation, share allotment, loan lifecycle, director transitions: Arvind Rao -> Farah Khan, shareholder growth 2 -> 5).
   - **Data Problems & How We Handled Them Panel:** Dedicated, human-readable audit breakdown showing each anomaly, exact filing IDs, impact, and how the system resolved or flagged it—plus a "Raw vs Cleaned" view.
   - **Custom JSON Input & Edge-Case Tester:** Clean modal/drawer (`Try Your Own JSON`) supporting paste, file upload, clear (empty state), malformed JSON error state, and large-dataset stress test (e.g., 500+ generated filings) so evaluators can test empty/wrong/very long inputs effortlessly.
4. **Phase 4: Verification & Polish**
   - Run automated tests + build check.
   - Visually inspect in real browser (desktop 1440px + mobile 375px) across all states: Tarangini default, unit toggle on/off, empty input, wrong/malformed JSON, very long input (500+ filings).
5. **Phase 5: Deployment, GitHub Repo & AI Chat Export**
   - Push clean repo to public GitHub.
   - Deploy live to Vercel (or Netlify/GitHub Pages) and verify public access without login.
   - Export unedited AI chat(s) as `.md` into `ai-chats/` in the repo and verify every message is visible in full.
6. **Phase 6: Record Unscripted 5-Min Video & Submit**
   - Prepare 4–6 bullet cues on paper (no script!), record screen + webcam + voice walking through the live page, one data flow from input -> engine -> UI, decisions made, AI steering & mistakes caught/fixed.
   - Submit all 4 items on `https://careers.filesure.in/project/send` well before **Tuesday, 29 December, 11:59 pm IST**.
