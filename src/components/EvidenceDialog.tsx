import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { AuditDiffItem, NormalizedFiling } from '../types/filings';
import { formatINR } from '../lib/filings/engine';

interface EvidenceDialogProps {
  open: boolean;
  title: string;
  records: NormalizedFiling[];
  diff?: AuditDiffItem;
  onClose: () => void;
}

export function EvidenceDialog({ open, title, records, diff, onClose }: EvidenceDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      window.requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Explicit Escape key handler + light-dismiss fallback
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) onClose();
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      closedby="any"
      aria-labelledby="evidence-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      className="m-auto w-[min(780px,calc(100vw-24px))] max-h-[88vh] rounded-2xl border border-[#DBEAFE] bg-white p-0 shadow-2xl backdrop:bg-[#0F172A]/50 backdrop:backdrop-blur-[2px] overscroll-contain"
    >
      <div className="flex flex-col max-h-[88vh]">
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] bg-white">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0284C7]">
              Source Filing Evidence
            </span>
            <h2 id="evidence-dialog-title" className="font-serif text-lg font-bold text-[#0F172A] truncate">
              {title}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence inspector"
            className="shrink-0 p-2 rounded-lg border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Normal block-flow scroll container with shrink-0 cards so rows NEVER squish vertically */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          {diff && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3]">
                <span className="block text-[11px] font-bold text-[#E11D48]">RAW MCA INPUT</span>
                <p className="mt-1 text-xs font-medium text-[#0F172A] tnum">{diff.before}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
                <span className="block text-[11px] font-bold text-[#1D4ED8]">MAKESURE NORMALIZED</span>
                <p className="mt-1 text-xs font-medium text-[#0F172A] tnum">{diff.after}</p>
              </div>
            </div>
          )}

          {records.length === 0 ? (
            <p className="text-sm text-[#475569]">No raw filing records matched this selection (gap period).</p>
          ) : (
            records.map((r, i) => (
              <div key={`${r.id}-${i}`} className="shrink-0 border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
                <div className="px-3.5 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0F172A]">
                    {r.id} · {r.form}
                  </span>
                  <span className="font-semibold text-[#475569] tnum">
                    Status: {r.statusTag}
                    {r.revenueInr !== null ? ` · Normalized Rev: ${formatINR(r.revenueInr)}` : ''}
                  </span>
                </div>
                <pre className="p-3.5 bg-[#FBFCFE] font-mono text-xs text-[#1E293B] overflow-x-auto leading-relaxed m-0 whitespace-pre">
                  {JSON.stringify(r.raw, null, 2)}
                </pre>
              </div>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
