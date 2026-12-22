/** The two printers of the Bills page (DECISIONS C255, C258), drawn as on the approved boards. Decoration only. */

/** The dot-matrix printer the unpaid invoice drops out of (computer). */
export function DotMatrixPrinter({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative z-10 w-[110%] max-w-[484px] -scale-y-100 ${className}`}>
      <svg aria-hidden viewBox="0 0 484 117" className="block h-auto w-full overflow-visible">
<path d="M10 16H474L483 46H1Z" fill="#1D1D1F" stroke="rgba(255,255,255,.22)" />
<path d="M34 24H450L456 40H28Z" fill="#0C0C0D" stroke="rgba(255,255,255,.10)" />
<path d="M44 27H203" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
<rect x="1" y="46" width="482" height="58" fill="#141415" stroke="rgba(255,255,255,.22)" />
<rect x="1" y="46" width="482" height="3" fill="#262628" />
<path d="M1 96H483V104Q483 112 473 112H11Q1 112 1 104Z" fill="#0E0E0F" stroke="rgba(255,255,255,.22)" />
<rect x="20" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="27" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="34" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="41" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="48" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="55" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="62" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="69" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="76" y="62" width="3" height="24" rx="1.5" fill="#000" />
<rect x="356" y="60" width="108" height="30" rx="7" fill="#0C0C0D" stroke="rgba(255,255,255,.10)" />
<rect x="390" y="68" width="18" height="14" rx="3" fill="#2A2A2C" stroke="rgba(255,255,255,.22)" />
<rect x="414" y="68" width="18" height="14" rx="3" fill="#2A2A2C" stroke="rgba(255,255,255,.22)" />
<rect x="438" y="68" width="18" height="14" rx="3" fill="#2A2A2C" stroke="rgba(255,255,255,.22)" />
<circle cx="366" cy="70" r="3" fill="#4388F5" />
<circle cx="378" cy="70" r="3" fill="#7CD68A" />
<rect x="10" y="112" width="26" height="5" rx="2" fill="#050505" />
<rect x="448" y="112" width="26" height="5" rx="2" fill="#050505" />
<rect x="20.0" y="2" width="24" height="22" rx="4" fill="#232325" stroke="rgba(255,255,255,.22)" />
<circle cx="32.0" cy="7" r="2.3" fill="#B9BBBD" />
<circle cx="32.0" cy="14" r="2.3" fill="#B9BBBD" />
<circle cx="32.0" cy="21" r="2.3" fill="#B9BBBD" />
<rect x="440.0" y="2" width="24" height="22" rx="4" fill="#232325" stroke="rgba(255,255,255,.22)" />
<circle cx="452.0" cy="7" r="2.3" fill="#B9BBBD" />
<circle cx="452.0" cy="14" r="2.3" fill="#B9BBBD" />
<circle cx="452.0" cy="21" r="2.3" fill="#B9BBBD" />
<rect x="8.0" y="24" width="468" height="4" rx="2" fill="#8E9092" />
<rect x="8.0" y="28" width="468" height="2" fill="#3A3B3D" />
</svg>
      {/* The print head runs along its rail while the paper comes out, then rests (C248). */}
      <svg aria-hidden viewBox="0 0 52 38" className="absolute -top-0.5 left-[9%] w-[11%] motion-safe:animate-[hub-print-head_1.4s_ease-in-out]">
        <rect x="1" y="8" width="50" height="26" rx="5" fill="#2B2B2E" stroke="rgba(255,255,255,.34)" />
        <rect x="9" y="2" width="34" height="12" rx="3" fill="#18181A" stroke="rgba(255,255,255,.22)" />
        <rect x="20" width="12" height="6" rx="2" fill="#77797B" />
        <rect x="12" y="22" width="28" height="3" rx="1" fill="#000" />
        <circle cx="44" cy="28" r="2" fill="#4388F5" />
      </svg>
    </div>
  );
}

/** The receipt printer: above the paper on a phone, below the paid roll on a computer (`flipped`). */
export function ReceiptPrinter({ className = "", flipped = false }: { className?: string; flipped?: boolean }) {
  return (
    <div aria-hidden className={`relative z-10 w-full ${flipped ? "-scale-y-100" : ""} ${className}`}>
      <svg aria-hidden viewBox="0 0 304 102" className="block h-auto w-full overflow-visible">
<path d="M14 1H290Q303 1 303 20V84Q303 96 292 96H12Q1 96 1 84V20Q1 1 14 1Z" fill="#19191B" stroke="rgba(255,255,255,.22)" />
<path d="M12 8H292" stroke="rgba(255,255,255,.16)" strokeWidth="2" strokeLinecap="round" />
<path d="M1 38H303" stroke="#000" strokeWidth="3" />
<path d="M1 40.5H303" stroke="rgba(255,255,255,.12)" />
<rect x="128.0" y="33" width="48" height="11" rx="4" fill="#2C2C2F" stroke="rgba(255,255,255,.22)" />
<circle cx="22" cy="62" r="3.5" fill="#7CD68A" />
<circle cx="34" cy="62" r="3.5" fill="#4388F5" />
<circle cx="276" cy="62" r="11" fill="#242427" stroke="rgba(255,255,255,.22)" />
<path d="M276 57V67M272 63L276 67L280 63" stroke="#A1A4A5" strokeWidth="1.6" fill="none" />
<rect x="10.0" y="78" width="284" height="14" rx="4" fill="#050505" stroke="rgba(255,255,255,.14)" />
<path d="M18.0 88H286.0V95H18.0Z" fill="#8E9092" />
<path d="M18.0 95L22 101L26 95L30 101L34 95L38 101L42 95L46 101L50 95L54 101L58 95L62 101L66 95L70 101L74 95L78 101L82 95L86 101L90 95L94 101L98 95L102 101L106 95L110 101L114 95L118 101L122 95L126 101L130 95L134 101L138 95L142 101L146 95L150 101L154 95L158 101L162 95L166 101L170 95L174 101L178 95L182 101L186 95L190 101L194 95L198 101L202 95L206 101L210 95L214 101L218 95L222 101L226 95L230 101L234 95L238 101L242 95L246 101L250 95L254 101L258 95L262 101L266 95L270 101L274 95L278 101L282 95V95Z" fill="#8E9092" />
</svg>
    </div>
  );
}
