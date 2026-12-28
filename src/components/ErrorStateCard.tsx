import type { AnalysisErrorResult } from '../types/filings';

interface ErrorStateCardProps {
  result: AnalysisErrorResult;
  onLoadTarangini: () => void;
  onOpenAnalyzer: () => void;
}

export function ErrorStateCard({ result, onLoadTarangini, onOpenAnalyzer }: ErrorStateCardProps) {
  const isEmpty = result.status === 'empty' || result.status === 'empty_filings';

  return (
    <section className="max-w-xl mx-auto my-8 bg-white border border-[#E5E3DC] rounded-xl p-8 text-center shadow-xs animate-view-enter">
      <div
        className={`w-12 h-12 rounded-lg mx-auto mb-4 grid place-items-center font-serif text-2xl font-bold ${
          isEmpty ? 'bg-[#EEF2F7] text-[#0F233C]' : 'bg-[#FDF2F2] text-[#B91C1C]'
        }`}
      >
        {isEmpty ? '∅' : '!'}
      </div>
      <h1 className="font-serif text-2xl font-bold text-[#0F233C]">{result.errorTitle}</h1>
      <p className="mt-2 text-sm text-[#475569] max-w-md mx-auto leading-relaxed">{result.errorMessage}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <button
          type="button"
          onClick={onLoadTarangini}
          className="px-4 py-2 rounded-md bg-[#0F233C] text-white text-[13.5px] font-semibold hover:bg-[#091729] cursor-pointer transition-colors"
        >
          Load Tarangini Sample Story
        </button>
        <button
          type="button"
          onClick={onOpenAnalyzer}
          className="px-4 py-2 rounded-md bg-white border border-[#CBC6BB] text-[#0F233C] text-[13.5px] font-semibold hover:bg-[#F3F2ED] cursor-pointer transition-colors"
        >
          Edit JSON in Analyzer
        </button>
      </div>
    </section>
  );
}
