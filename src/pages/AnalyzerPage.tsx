import { useMemo, useRef } from 'react';
import { ArrowLeft, Upload, Play } from 'lucide-react';
import { TARANGINI_RAW_DATA } from '../data/tarangini';
import { generateLargeDataset } from '../lib/filings/engine';

interface AnalyzerPageProps {
  editorText: string;
  onChangeText: (text: string) => void;
  onRunAnalysis: (text: string) => void;
  onBackToStory: () => void;
  onBackHome: () => void;
}

export function AnalyzerPage({
  editorText,
  onChangeText,
  onRunAnalysis,
  onBackToStory,
  onBackHome,
}: AnalyzerPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lineCount = useMemo(() => {
    if (!editorText) return 0;
    let count = 1;
    for (let i = 0; i < editorText.length; i++) {
      if (editorText.charCodeAt(i) === 10) count++;
    }
    return count;
  }, [editorText]);

  const charCount = editorText.length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="animate-view-enter">
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to MakeSure Home</span>
        </button>

        <button
          type="button"
          onClick={onBackToStory}
          className="px-3 py-1.5 rounded-lg bg-white border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
        >
          View Active Dossier →
        </button>
      </div>

      <div className="mb-5">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F233C]">
          Dump &amp; Analyze Filing JSON
        </h1>
        <p className="text-[14px] text-[#475569] mt-1">
          Paste any company’s filing JSON, upload a <code className="font-mono">.json</code> file, or try the edge-case presets below to test MakeSure’s algorithm.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,1fr)] gap-5 items-start">
        <div className="bg-white border border-[#DFDDD4] rounded-xl p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onChangeText(JSON.stringify(TARANGINI_RAW_DATA, null, 2))}
                className="px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] cursor-pointer"
              >
                Load Tarangini Sample
              </button>
              <button
                type="button"
                onClick={() => onChangeText('')}
                className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                Load Empty Input
              </button>
              <button
                type="button"
                onClick={() => onChangeText('{ "company": "Malformed Payload Pvt Ltd", "filings": [ ')}
                className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                Load Wrong JSON
              </button>
              <button
                type="button"
                onClick={() => onChangeText(JSON.stringify(generateLargeDataset(540), null, 2))}
                className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                Load 500+ Filings
              </button>
            </div>

            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-[#CBC6BB] text-xs font-semibold text-[#0F233C] hover:bg-[#F0EEE8] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload .json</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                hidden
              />
            </div>
          </div>

          <textarea
            value={editorText}
            onChange={(e) => onChangeText(e.target.value)}
            spellCheck={false}
            aria-label="Paste company filings JSON"
            placeholder='{ "company": "Example Private Limited", "filings": [ ... ] }'
            className="w-full min-h-[360px] p-3.5 rounded-lg border border-[#CBC6BB] bg-[#FBFAF7] font-mono text-xs leading-relaxed text-[#111827] resize-y focus:outline-none focus:ring-2 focus:ring-[#1D5B9B]"
          />

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#475569] tnum">
              {charCount.toLocaleString('en-IN')} chars · {lineCount.toLocaleString('en-IN')} lines
            </span>
            <button
              type="button"
              onClick={() => onRunAnalysis(editorText)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white text-[13.5px] font-semibold shadow-sm hover:shadow-md cursor-pointer transition-all"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run MakeSure Analysis</span>
            </button>
          </div>
        </div>

        <aside className="bg-white border border-[#DFDDD4] rounded-xl p-5 shadow-xs">
          <h2 className="font-serif text-lg font-bold text-[#0F233C]">What MakeSure Checks</h2>
          <p className="text-xs text-[#475569] mt-1 mb-3.5">
            Engineered to handle clean, messy, empty, broken, or massive payloads safely:
          </p>
          <div className="flex flex-col gap-2.5 text-[13px] text-[#475569]">
            {[
              ['Empty or Missing Filings', 'Displays a guided recovery state instead of a blank screen.'],
              ['Invalid Syntax / Wrong Shape', 'Pinpoints JSON parse errors or missing "filings" arrays cleanly.'],
              ['Very Long Histories (500+ Rows)', 'Paginates the filing ledger, caps initial timeline rows, and keeps charts legible.'],
              ['Automated Anomaly Rules', 'Catches duplicate IDs, mixed date formats, mixed units, revised accounts, 100× unit typos, impossible loan dates, and missing statutory years.'],
            ].map(([title, desc]) => (
              <div key={title} className="bg-[#F4F3EE] border border-[#E5E3DC] rounded-lg p-3">
                <strong className="block text-[#0F233C] text-[13px]">{title}</strong>
                <span className="block mt-0.5 text-xs text-[#475569] leading-relaxed">{desc}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
