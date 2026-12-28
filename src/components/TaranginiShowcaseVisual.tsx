import { motion } from 'framer-motion';

/**
 * Colorful isometric packaging & growth visual for the Tarangini Packaging showcase card.
 */
export function TaranginiShowcaseVisual() {
  const miniBars = [
    { label: "'17", h: 10, color: '#93C5FD' },
    { label: "'18", h: 20, color: '#60A5FA' },
    { label: "'19", h: 32, color: '#3B82F6' },
    { label: "'20", h: 28, color: '#E11D48' },
    { label: "'21", h: 0, color: '#CBD5E1', gap: true },
    { label: "'22", h: 48, color: '#0284C7' },
    { label: "'23", h: 64, color: '#2563EB' },
    { label: "'24", h: 80, color: '#D97706' },
    { label: "'25", h: 98, color: '#1D4ED8' },
  ];

  return (
    <div className="relative rounded-xl bg-gradient-to-br from-[#EFF6FF] via-[#FFFFFF] to-[#FFFBEB] border border-[#BFDBFE] p-4 overflow-hidden">
      <svg viewBox="0 0 360 190" className="w-full h-auto block" role="img" aria-label="Tarangini Packaging 9-year revenue trajectory and industrial packaging icon">
        <defs>
          <linearGradient id="tarBoxTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FCD34D" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="tarBoxSide" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        {/* Isometric Packaging Cartons (Left) */}
        <motion.g
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Large Base Box */}
          <polygon points="56,92 92,74 128,92 92,110" fill="url(#tarBoxTop)" />
          <polygon points="56,92 92,110 92,148 56,130" fill="#F59E0B" />
          <polygon points="92,110 128,92 128,130 92,148" fill="url(#tarBoxSide)" />
          <line x1="74" y1="83" x2="110" y2="101" stroke="#FEF3C7" strokeWidth="2.5" />

          {/* Stacked Top Box */}
          <polygon points="70,58 96,45 122,58 96,71" fill="#60A5FA" />
          <polygon points="70,58 96,71 96,94 70,81" fill="#2563EB" />
          <polygon points="96,71 122,58 122,81 96,94" fill="#1E40AF" />
        </motion.g>

        {/* Connecting arrow */}
        <path
          d="M 136 105 L 156 105"
          stroke="#0284C7"
          strokeWidth="2.5"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />

        {/* Mini Growth Bar Chart (Right) */}
        <line x1="164" y1="150" x2="342" y2="150" stroke="#CBD5E1" strokeWidth="1.5" />
        {miniBars.map((b, i) => {
          const x = 170 + i * 19;
          if (b.gap) {
            return (
              <g key={b.label}>
                <rect
                  x={x}
                  y={104}
                  width="12"
                  height="46"
                  rx="2.5"
                  fill="#F1F5F9"
                  stroke="#E11D48"
                  strokeDasharray="3 2"
                />
                <text x={x + 6} y={165} textAnchor="middle" fill="#E11D48" fontSize="8" fontWeight="700">
                  {b.label}
                </text>
              </g>
            );
          }
          return (
            <g key={b.label}>
              <motion.rect
                x={x}
                width="12"
                rx="3"
                fill={b.color}
                initial={{ y: 150, height: 0 }}
                animate={{ y: 150 - b.h, height: b.h }}
                transition={{ duration: 0.65, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              />
              <text x={x + 6} y={165} textAnchor="middle" fill="#475569" fontSize="8" fontWeight="600">
                {b.label}
              </text>
            </g>
          );
        })}

        {/* Floating Scale Callout */}
        <rect x="242" y="20" width="96" height="24" rx="12" fill="#1D4ED8" />
        <text x="290" y="35" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
          61× Growth
        </text>
      </svg>
    </div>
  );
}
