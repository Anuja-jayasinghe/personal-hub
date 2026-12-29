/** The two printers of the Bills page (DECISIONS C255, C258), drawn as on the approved boards. Decoration only. */

/** The dot-matrix printer the unpaid invoice drops out of (computer). */
export function DotMatrixPrinter({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative z-10 w-full max-w-[30.25rem] -scale-y-100 ${className}`}>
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
      {/* The paper-feed knob. */}
      <span aria-hidden className="absolute top-[34%] -right-2 h-[34%] w-[0.6875rem] rounded border border-white/20 bg-[repeating-linear-gradient(#333_0_0.1875rem,#0c0c0c_0.1875rem_0.375rem)]" />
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

/** The slimmer receipt printer the one receipt comes out of on a phone (board Bl-receipt-phone). */
export function PhonePrinter() {
  return (
    <div aria-hidden className="relative z-10 h-[3.875rem] rounded-[0.875rem_0.875rem_1.25rem_1.25rem] border border-white/28 bg-[#19191B]">
      <span className="absolute inset-x-3 top-1.5 h-0.5 rounded-full bg-white/16" />
      <span className="absolute inset-x-0 top-[1.375rem] h-1 border-b border-white/12 bg-black" />
      <span className="absolute top-[1.0625rem] left-1/2 h-[0.6875rem] w-11 -translate-x-1/2 rounded border border-white/28 bg-[#2C2C2F]" />
      <span className="absolute top-[2.0625rem] left-4 size-[0.4375rem] rounded-full bg-[#7CD68A]" />
      <span className="absolute top-[2.0625rem] left-[1.8125rem] size-[0.4375rem] rounded-full bg-[#4388F5]" />
      <span className="absolute inset-x-2 bottom-[0.3125rem] h-3 rounded border border-white/14 bg-[#050505]" />
      {/* The tear bar. */}
      <span className="absolute inset-x-3 bottom-0.5 h-[0.3125rem] bg-[#8E9092]" />
      <span className="absolute inset-x-3 -bottom-[0.1875rem] h-[0.3125rem] bg-[linear-gradient(135deg,#8E9092_50%,transparent_50%),linear-gradient(225deg,#8E9092_50%,transparent_50%)] bg-[length:0.5rem_0.5rem]" />
    </div>
  );
}

/** The receipt printer below the paid roll (computer). */
export function ReceiptPrinter({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative z-10 w-full -scale-y-100 ${className}`}>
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

/** The punched edges of the dot-matrix paper (computer); the paper around them is `relative`. */
export function TractorHoles() {
  return (
    <>
      <span aria-hidden className="absolute inset-y-0 left-0 hidden w-[1.375rem] border-r border-dashed border-black/35 bg-[radial-gradient(circle_at_50%_0.5625rem,#000_0_0.25rem,transparent_0.28125rem)] bg-[length:1.375rem_1.125rem] lg:block" />
      <span aria-hidden className="absolute inset-y-0 right-0 hidden w-[1.375rem] border-l border-dashed border-black/35 bg-[radial-gradient(circle_at_50%_0.5625rem,#000_0_0.25rem,transparent_0.28125rem)] bg-[length:1.375rem_1.125rem] lg:block" />
    </>
  );
}
