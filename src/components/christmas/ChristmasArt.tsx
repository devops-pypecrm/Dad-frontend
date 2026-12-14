/** Hand-drawn SVG art for the Christmas theme (no image assets). */

export function SantaHat({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 44 38" aria-hidden="true">
      <path d="M6 30 C6 10 20 2 34 8 C30 12 32 20 40 30 Z" fill="#e11d2e" />
      <path d="M6 30 C6 14 16 6 28 6 C20 10 16 18 18 30 Z" fill="#fb4a58" opacity=".55" />
      <rect x="3" y="27" width="40" height="9" rx="4.5" fill="#fff" />
      <circle cx="35" cy="8" r="5" fill="#fff" />
    </svg>
  );
}

/** Winter scene that sits above the sidebar footer: cabin, pines, snowman, lit tree and gifts. */
export function SidebarScene({ className }: { className?: string }) {
  const lights: [number, number, string][] = [[206, 34, '#fde047'], [196, 46, '#f87171'], [216, 48, '#fde047'], [190, 60, '#fde047'], [206, 62, '#f87171'], [222, 60, '#fde047'], [200, 74, '#f87171'], [214, 76, '#fde047']];
  const pine = (x: number, h: number) => <g key={x}><polygon points={`${x},${92 - h} ${x - h * 0.34},92 ${x + h * 0.34},92`} fill="#0f4a35" /><polygon points={`${x},${92 - h} ${x - h * 0.12},${92 - h * 0.7} ${x + h * 0.12},${92 - h * 0.7}`} fill="#e6f3ee" opacity=".85" /></g>;
  return (
    <svg className={className} viewBox="0 0 256 110" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="xsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b3d2e" stopOpacity="0" /><stop offset="1" stopColor="#0f5a40" stopOpacity=".55" /></linearGradient>
        <linearGradient id="xsSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4fbff" /><stop offset="1" stopColor="#b9d8de" /></linearGradient>
        <radialGradient id="xsGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fde68a" stopOpacity=".6" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="256" height="110" fill="url(#xsSky)" />
      {[pine(14, 40), pine(40, 28), pine(238, 36), pine(252, 24)]}
      {/* cabin */}
      <rect x="42" y="64" width="50" height="28" fill="#7a4524" /><rect x="42" y="64" width="50" height="4" fill="#5e3319" />
      <polygon points="36,66 67,44 98,66" fill="#5a2f17" /><polygon points="36,66 67,44 98,66 92,66 67,50 42,66" fill="#f3fafb" />
      <rect x="49" y="72" width="10" height="9" rx="1.5" fill="#fcd34d" /><rect x="75" y="72" width="10" height="9" rx="1.5" fill="#fcd34d" />
      <rect x="61" y="76" width="10" height="16" rx="1.5" fill="#3b1d0d" /><circle cx="54" cy="76" r="12" fill="url(#xsGlow)" />
      <rect x="78" y="50" width="6" height="10" fill="#4a2a18" /><rect x="77" y="48" width="8" height="3" fill="#f3fafb" />
      {/* snowman */}
      <circle cx="130" cy="82" r="10" fill="#fff" /><circle cx="130" cy="68" r="7.5" fill="#fff" />
      <rect x="123.5" y="58" width="13" height="5" rx="1" fill="#e11d2e" /><rect x="126" y="52" width="8" height="8" rx="1" fill="#e11d2e" /><rect x="126" y="58" width="8" height="2" fill="#fff" />
      <circle cx="127.5" cy="67" r="1" fill="#111" /><circle cx="132.5" cy="67" r="1" fill="#111" /><polygon points="130,69 137,70.5 130,71.5" fill="#f97316" />
      <path d="M123 74 Q130 79 137 74" stroke="#e11d2e" strokeWidth="3.5" fill="none" strokeLinecap="round" /><circle cx="130" cy="81" r="1" fill="#111" /><circle cx="130" cy="86" r="1" fill="#111" />
      {/* lit tree */}
      <circle cx="206" cy="58" r="30" fill="url(#xsGlow)" opacity=".5" />
      <polygon points="206,24 188,56 224,56" fill="#157a4a" /><polygon points="206,38 184,70 228,70" fill="#12683f" /><polygon points="206,52 180,88 232,88" fill="#0f5a36" />
      <rect x="203" y="88" width="6" height="6" fill="#5a2f17" /><polygon points="206,14 208.5,21 216,21.5 210,26 212,33 206,29 200,33 202,26 196,21.5 203.5,21" fill="#fde047" />
      {lights.map(([x, y, c]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill={c} />)}
      {/* gifts */}
      <rect x="164" y="82" width="14" height="11" rx="1.5" fill="#e11d2e" /><rect x="170" y="82" width="2.5" height="11" fill="#fde047" /><rect x="164" y="86" width="14" height="2.5" fill="#fde047" />
      <rect x="238" y="84" width="11" height="9" rx="1.5" fill="#fde047" /><rect x="242.2" y="84" width="2.5" height="9" fill="#e11d2e" />
      {/* snow ground */}
      <path d="M0 92 Q40 84 90 90 T180 90 T256 88 V110 H0 Z" fill="url(#xsSnow)" />
    </svg>
  );
}

/** Two snowmen, drawn like a Lucide icon (24px grid, 1.75 stroke, currentColor); replaces the two-people "Users" icon. */
export function TwoSnowmen({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6.5" cy="17.5" r="4" /><circle cx="6.5" cy="10.2" r="2.6" />
      <path d="M4.3 7.6h4.4M5.3 7.6V5.6h2.4v2" />
      <circle cx="17.5" cy="18.6" r="3.2" /><circle cx="17.5" cy="12.6" r="2.2" />
      <path d="M15.8 10.6h3.4M16.5 10.6V9h2v1.6" />
      <path d="M10.6 15.2 12.4 14M13.8 16.6l1-0.6" />
    </svg>
  );
}
