import "./empty-page.css";

/** The outline of what belongs on a page: the edge the light runs along, and the quiet lines inside it. */
const OUTLINES = {
  vehicles: {
    edge: "M34 122H52A20 20 0 0 1 92 122H214A20 20 0 0 1 254 122H286V98Q284 87 262 83L232 79L206 51Q200 45 190 45H128Q118 45 111 52L82 79L50 85Q36 88 34 100Z",
    inside: "M58 122a14 14 0 1 0 28 0a14 14 0 1 0-28 0M220 122a14 14 0 1 0 28 0a14 14 0 1 0-28 0M104 77L122 58Q125 55 130 55H152V77ZM160 55H188Q193 55 197 59L214 77H160Z",
    // The number plate it does not have yet.
    dashed: "M123 146H197a5 5 0 0 1 5 5V166a5 5 0 0 1-5 5H123a5 5 0 0 1-5-5V151a5 5 0 0 1 5-5Z",
  },
  bills: {
    edge: "M104 18H196L220 42V168L206 157L191 168L177 157L162 168L148 157L133 168L119 157L104 168Z",
    inside: "M196 18V42H220M124 68H200M124 90H200M124 112H166",
  },
  cheques: {
    edge: "M44 44H250L278 72V152H44Z",
    inside: "M64 84H172M64 112H146M192 78H258V100H192ZM190 134c8-16 16-14 20-4s10 10 18-6 12-6 18 4",
  },
  warranties: {
    edge: "M120 16H200V138L170 174H120Z",
    inside: "M200 138H170V174M120 72H200M134 38V56M134 90V114",
  },
} satisfies Record<string, { edge: string; inside: string; dashed?: string }>;

/**
 * A page with nothing on it yet (boards Em, C348, C349): the outline of what belongs there with a light running along it,
 * one sentence and one button. Someone who can only look gets no button (`action` left out) and is told why it is empty.
 */
export function EmptyPage({ kind, title, hint, action }: { kind: keyof typeof OUTLINES; title: string; hint: string; action?: React.ReactNode }) {
  const art: { edge: string; inside: string; dashed?: string } = OUTLINES[kind];
  return (
    <section aria-labelledby="empty-title" className="m-auto flex w-full max-w-md flex-col items-center px-3 py-8 text-center">
      <svg viewBox="0 0 320 190" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mb-5.5 h-auto w-[16.875rem] overflow-visible md:w-[20.625rem]">
        {/* A blur inside the SVG: Safari does not take a CSS one on a path. */}
        <filter id="empty-blur" filterUnits="userSpaceOnUse" x={-20} y={-20} width={360} height={230}>
          <feGaussianBlur stdDeviation={4} />
        </filter>
        <g stroke="rgb(200 208 222 / 0.3)" strokeWidth={1.6}>
          <path d={art.edge} />
          <path d={art.inside} />
          {art.dashed ? <path d={art.dashed} strokeDasharray="4 5" /> : null}
        </g>
        <g filter="url(#empty-blur)">
          <path pathLength={1} d={art.edge} strokeWidth={6} className="empty-light stroke-brand" />
        </g>
        <path pathLength={1} d={art.edge} strokeWidth={2} stroke="#fff" className="empty-light" />
      </svg>
      <h2 id="empty-title" className="text-[1.625rem] leading-tight font-semibold tracking-tight md:text-3xl">
        {title}
      </h2>
      <p className="mt-2.5 max-w-[20.4rem] text-base leading-normal text-muted-foreground">{action ? hint : "When something is added and shared with you, it shows up here."}</p>
      {action ? <div className="mt-5.5">{action}</div> : null}
    </section>
  );
}
