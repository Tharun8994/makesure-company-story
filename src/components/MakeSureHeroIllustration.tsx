import { motion } from 'framer-motion';

/**
 * Animated editorial fintech illustration for MakeSure Hero:
 * Depicts messy raw MCA JSON records transforming into verified charts & an executive brief.
 */
export function MakeSureHeroIllustration() {
  const bars = [
    { x: 258, h: 24, color: '#93C5FD', delay: 0.2 },
    { x: 282, h: 42, color: '#60A5FA', delay: 0.28 },
    { x: 306, h: 62, color: '#3B82F6', delay: 0.36 },
    { x: 330, h: 56, color: '#F59E0B', delay: 0.44 },
    { x: 354, h: 86, color: '#2563EB', delay: 0.52 },
    { x: 378, h: 112, color: '#1D4ED8', delay: 0.6 },
  ];

  return (
    <div className="relative w-full max-w-[490px] mx-auto select-none">
      {/* Soft ambient sunlit glow */}
      <div
        aria-hidden="true"
        className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#DBEAFE]/70 via-[#EFF6FF]/60 to-[#FEF3C7]/70 blur-2xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-2xl bg-white/95 backdrop-blur-sm border border-[#BFDBFE] shadow-[0_20px_50px_-15px_rgba(30,58,138,0.18)] p-4 sm:p-5 overflow-hidden"
      >
        <svg viewBox="0 0 430 300" className="w-full h-auto block" role="img" aria-label="Raw JSON filings transforming into verified financial story">
          <defs>
            <linearGradient id="msBgGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="55%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#FFFBEB" />
            </linearGradient>
            <linearGradient id="msFlowBeam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#0284C7" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Soft backdrop plate */}
          <rect x="0" y="0" width="430" height="300" rx="14" fill="url(#msBgGrad)" />

          {/* Subtle dot grid */}
          <g fill="#CBD5E1" opacity="0.45">
            {[24, 48, 72, 96, 120, 144, 168, 192, 216, 240, 264, 288, 312, 336, 360, 384, 408].map((gx) =>
              [28, 56, 84, 112, 140, 168, 196, 224, 252, 278].map((gy) => (
                <circle key={`${gx}-${gy}`} cx={gx} cy={gy} r="1.2" />
              )),
            )}
          </g>

          {/* Left side: Floating Raw Filing Cards */}
          <motion.g
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect x="18" y="34" width="142" height="62" rx="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <rect x="28" y="46" width="46" height="14" rx="4" fill="#FEE2E2" />
            <text x="51" y="56" textAnchor="middle" fill="#DC2626" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              S1081 ×2
            </text>
            <rect x="82" y="48" width="64" height="8" rx="3" fill="#CBD5E1" />
            <rect x="28" y="68" width="114" height="6" rx="3" fill="#E2E8F0" />
            <rect x="28" y="80" width="84" height="6" rx="3" fill="#F1F5F9" />
          </motion.g>

          <motion.g
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          >
            <rect x="18" y="116" width="142" height="62" rx="10" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1.5" />
            <rect x="28" y="128" width="56" height="14" rx="4" fill="#FEF3C7" />
            <text x="56" y="138" textAnchor="middle" fill="#B45309" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              8.91 L ?
            </text>
            <rect x="92" y="130" width="56" height="8" rx="3" fill="#CBD5E1" />
            <rect x="28" y="150" width="110" height="6" rx="3" fill="#E2E8F0" />
            <rect x="28" y="162" width="72" height="6" rx="3" fill="#F1F5F9" />
          </motion.g>

          <motion.g
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          >
            <rect x="18" y="198" width="142" height="62" rx="10" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
            <rect x="28" y="210" width="60" height="14" rx="4" fill="#E0F2FE" />
            <text x="58" y="220" textAnchor="middle" fill="#0369A1" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              REVISED
            </text>
            <rect x="96" y="212" width="52" height="8" rx="3" fill="#CBD5E1" />
            <rect x="28" y="232" width="116" height="6" rx="3" fill="#E2E8F0" />
            <rect x="28" y="244" width="90" height="6" rx="3" fill="#F1F5F9" />
          </motion.g>

          {/* Center Transformation Flow Paths */}
          <motion.path
            d="M 164 65 C 198 65, 198 145, 224 145"
            fill="none"
            stroke="url(#msFlowBeam)"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            animate={{ strokeDashoffset: [0, -22] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />
          <motion.path
            d="M 164 147 L 224 147"
            fill="none"
            stroke="url(#msFlowBeam)"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            animate={{ strokeDashoffset: [0, -22] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />
          <motion.path
            d="M 164 229 C 198 229, 198 149, 224 149"
            fill="none"
            stroke="url(#msFlowBeam)"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            animate={{ strokeDashoffset: [0, -22] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />

          {/* Center MakeSure Audit Core */}
          <motion.g
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '216px 147px' }}
          >
            <circle cx="216" cy="147" r="20" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="3" />
            <text x="216" y="153" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="700" fontFamily="IBM Plex Serif, serif">
              M
            </text>
          </motion.g>

          {/* Right side: Verified Visual Company Dossier Card */}
          <rect x="242" y="28" width="170" height="244" rx="14" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.8" />

          {/* Header Pill inside Dossier */}
          <rect x="256" y="42" width="84" height="16" rx="8" fill="#DBEAFE" />
          <text x="298" y="53" textAnchor="middle" fill="#1E40AF" fontSize="8.5" fontWeight="700">
            VERIFIED STORY
          </text>
          <circle cx="394" cy="50" r="8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.2" />
          <path d="M 390 50 L 393 53 L 399 47" fill="none" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

          {/* Title placeholders */}
          <rect x="256" y="68" width="132" height="10" rx="3" fill="#0F172A" />
          <rect x="256" y="84" width="96" height="7" rx="3" fill="#64748B" opacity="0.6" />

          {/* Animated Rising Chart */}
          <line x1="254" y1="224" x2="398" y2="224" stroke="#E2E8F0" strokeWidth="1.5" />
          {bars.map((bar) => (
            <motion.rect
              key={bar.x}
              x={bar.x}
              width="16"
              rx="4"
              fill={bar.color}
              initial={{ y: 224, height: 0 }}
              animate={{ y: 224 - bar.h, height: bar.h }}
              transition={{ duration: 0.75, delay: bar.delay, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}

          {/* Trend curve overlay */}
          <motion.path
            d="M 266 196 L 290 176 L 314 156 L 338 164 L 362 132 L 386 106"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.0, delay: 0.5 }}
          />
          <motion.path
            d="M 266 196 L 290 176 L 314 156 L 338 164 L 362 132 L 386 106"
            fill="none"
            stroke="#D97706"
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.0, delay: 0.5 }}
          />

          {/* Bottom Summary Pills */}
          <rect x="256" y="236" width="66" height="22" rx="6" fill="#EFF6FF" stroke="#BFDBFE" />
          <text x="289" y="250" textAnchor="middle" fill="#1D4ED8" fontSize="9" fontWeight="700">
            ₹11.25 Cr
          </text>
          <rect x="330" y="236" width="68" height="22" rx="6" fill="#FEF3C7" stroke="#FDE68A" />
          <text x="364" y="250" textAnchor="middle" fill="#B45309" fontSize="9" fontWeight="700">
            9 Audited
          </text>
        </svg>
      </motion.div>
    </div>
  );
}
