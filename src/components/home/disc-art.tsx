import type { ReactNode } from "react";
import { ChequeLeaf } from "@/components/cheques/leaf";
import { getIcon } from "@/components/shell/icons";
import { BikeRender } from "@/components/vehicles/bike-render";
import { CarRender } from "@/components/vehicles/car-render";
import type { Period } from "@/features/electricity/periods";
import type { DiscArt, DiscThing, DiscVehicle } from "@/features/home/disc";
import type { UpTone } from "@/features/home/home";
import { vehicleLook } from "@/features/vehicles/vehicle-look";
import { daysBetween } from "@/lib/dates";

/**
 * The things on Home's turntable (C470), each drawn the way its own page draws it. Every drawing carries its size, where
 * its foot is and how wide it stands at the front, in hundredths of the disc's width; nothing on it is made up: a
 * figure the hub does not know is left out.
 */
export type Drawn = { w: number; h: number; foot: number; wide: number; /** The dark vehicles need more light than paper. */ lift?: number; node: ReactNode };

const MONO = "var(--font-mono), ui-monospace, monospace";
const PAPER = "#1B1D22";
const FAINT = "#6A6D66";
/** The colour of a date: late, due soon, later. */
export const TONE: Record<UpTone, string> = { late: "var(--destructive)", soon: "var(--status-soon)", later: "var(--foreground)" };
/** The same two on paper, which is light. */
const PAPER_TONE: Record<UpTone, string> = { late: "#C62F3A", soon: "#B4571A", later: FAINT };
const AREA_ICON: Record<DiscThing["area"], string> = { bills: "receipt", vehicles: "car", cheques: "cheque", warranties: "shield", electricity: "zap", usage: "zap" };

const fit = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

function Print({ x, y, size, children, ink = PAPER, bold = false, end = false }: { x: number; y: number; size: number; children: ReactNode; ink?: string; bold?: boolean; end?: boolean }) {
  return (
    <text x={x} y={y} fontFamily={MONO} fontSize={size} fontWeight={bold ? 700 : 500} fill={ink} textAnchor={end ? "end" : undefined}>
      {children}
    </text>
  );
}

function Steel({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
      {[["0", "#3C4046"], [".2", "#A9AEB6"], [".5", "#6A6F77"], [".78", "#C3C8CF"], ["1", "#3C4046"]].map(([at, colour]) => (
        <stop key={at} offset={at} stopColor={colour} />
      ))}
    </linearGradient>
  );
}

/** The little steel clip that holds a paper upright. */
function Clip({ x, y, steel }: { x: number; y: number; steel: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="9" rx="34" ry="5" opacity=".55" />
      <path d="M-26 9l5-9h42l5 9q-26 5-52 0z" fill={steel} />
      <path d="M-21 0h42" stroke="#D9DDE3" />
      <rect x="-14" y="-13" width="28" height="15" rx="2.5" fill={steel} stroke="#0B0D10" strokeWidth=".6" />
      <path d="M-11 -10.5h22" stroke="#fff" strokeOpacity=".45" />
      <circle cy="-5" r="2.2" fill="#2A2E34" />
    </g>
  );
}

const PERFORATED = `M0 3${"l3 -3l3 3".repeat(30)}V226Q90 233 0 226z`;
const HOLES = Array.from({ length: 17 }, (_, i) => 12 + i * 13);

/** The stripes at a bill's foot: only a pattern, the same each time for the same bill. */
function stripes(seed: string): { x: number; w: number }[] {
  let n = [...seed].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
  const bars: { x: number; w: number }[] = [];
  for (let x = 28; x < 150; ) {
    n = (n * 73 + 41) % 9973;
    const w = 1 + (n % 3);
    bars.push({ x, w });
    x += w + 1 + (n % 2);
  }
  return bars;
}

/** A printed bill. Without `bill` it is only the paper, for the picture in Settings. */
function BillPaper({ id, bill, day, words, tone }: { id: string; bill: Extract<DiscArt, { is: "bill" }> | null; day: string; words: string; tone: UpTone }) {
  const name = bill ? fit(bill.name.toUpperCase(), 19) : "";
  const amount = bill?.amount ?? null;
  return (
    <svg viewBox="0 0 180 240" className="block size-full overflow-visible">
      <defs>
        <Steel id={`${id}steel`} />
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2=".25">
          <stop offset="0" stopColor="#F4F2EA" />
          <stop offset=".55" stopColor="#ECEAE0" />
          <stop offset="1" stopColor="#CFCDC1" />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopOpacity=".22" />
          <stop offset=".08" stopOpacity="0" />
          <stop offset=".8" stopOpacity="0" />
          <stop offset="1" stopOpacity=".3" />
        </linearGradient>
      </defs>
      <path d={PERFORATED} fill={`url(#${id}p)`} />
      <path d="M18 98h144v17H18zM18 132h144v17H18z" fill="#DDE6DA" />
      <g fill="#090909">
        {HOLES.flatMap((y) => [9, 171].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.7" />))}
      </g>
      <path d="M18 4V228M162 4V228" stroke="#B9B7AB" strokeWidth=".7" strokeDasharray="1.5 2" />
      {bill ? (
        <>
          <rect x="25" y="15" width="19" height="19" rx="4" fill={PAPER} />
          {bill.electricity ? (
            <path d="M36.5 18l-7 8h4.5l-1.5 6 7-8h-4.5z" fill="#F4F2EA" />
          ) : (
            <text x="34.5" y="29.2" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#F4F2EA" textAnchor="middle">
              {[...bill.name.trim()][0]?.toUpperCase()}
            </text>
          )}
          <Print x={50} y={24} size={name.length > 15 ? 9 : 11} bold>{name}</Print>
          <Print x={50} y={33} size={6.5} ink={FAINT}>{bill.what}</Print>
          <path d="M25 42H155" stroke={PAPER} strokeWidth="1.2" />
          <Print x={25} y={54} size={7} ink={FAINT}>TO PAY</Print>
          {amount ? (
            <>
              <Print x={25} y={82} size={8} ink={FAINT}>LKR</Print>
              <Print x={155} y={82} size={amount.length > 7 ? 20 : 27} bold end>{amount}</Print>
            </>
          ) : (
            <Print x={155} y={80} size={11} ink={FAINT} end>amount not entered</Print>
          )}
          <path d="M25 90H155" stroke={PAPER} strokeWidth=".8" />
          <Print x={25} y={109} size={7.5} ink={PAPER_TONE[tone]} bold>{`DUE ${day.toUpperCase()}`}</Print>
          <Print x={155} y={109} size={7.5} ink={PAPER_TONE[tone]} bold end>{words.toUpperCase()}</Print>
          {bill.row ? (
            <>
              <Print x={25} y={143} size={7.5}>{bill.row[0]}</Print>
              <Print x={155} y={143} size={7.5} end>{bill.row[1]}</Print>
            </>
          ) : null}
        </>
      ) : (
        <path d="M25 24H110M25 60H90M25 82H155" stroke="#B9B7AB" strokeWidth="9" strokeLinecap="round" />
      )}
      <path d="M4 177H176" stroke="#8D8B80" strokeWidth=".8" strokeDasharray="4 3" />
      <g fill={PAPER} opacity={bill ? 1 : 0.35}>
        {stripes(bill?.name ?? "hub").map((b) => (
          <rect key={b.x} x={b.x} y="186" width={b.w} height="24" />
        ))}
      </g>
      {tone === "late" && bill ? (
        <g transform="translate(2 100) rotate(-12 96 62)" opacity=".86" fill="none" stroke="#C62F3A">
          <rect x="52" y="44" width="88" height="31" rx="4" strokeWidth="2.6" />
          <rect x="55.5" y="47.5" width="81" height="24" rx="2.5" strokeWidth=".9" />
          <text x="97" y="66" fontFamily={MONO} fontSize="19" fontWeight="700" letterSpacing="2" fill="#C62F3A" stroke="none" textAnchor="middle">
            LATE
          </text>
        </g>
      ) : null}
      <path d={PERFORATED} fill={`url(#${id}c)`} />
      <Clip x={90} y={229} steel={`url(#${id}steel)`} />
    </svg>
  );
}

function ChequeStand({ id, cheque }: { id: string; cheque: Extract<DiscArt, { is: "cheque" }>["cheque"] | null }) {
  return (
    <>
      <ChequeLeaf cheque={{ kind: "regular", fromParty: null, bank: null, amount: null, chequeDate: null, ...cheque, note: null }} className={cheque?.kind === "blank" ? undefined : "home-cheque"} />
      <svg viewBox="0 0 440 206" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <Steel id={`${id}steel`} />
        </defs>
        <Clip x={48} y={192} steel={`url(#${id}steel)`} />
        <Clip x={392} y={192} steel={`url(#${id}steel)`} />
      </svg>
    </>
  );
}

function vehicleArt(id: string, vehicle: DiscVehicle): Drawn | null {
  const look = vehicleLook(vehicle);
  if (look.family === "icon") return null;
  const idPrefix = `${id}ride`;
  return {
    w: 360, h: 170, foot: 152, lift: 1.55, wide: look.family === "car" ? 28.7 : 26.3,
    node: look.family === "car" ? <CarRender idPrefix={idPrefix} className="block size-full overflow-visible" /> : <BikeRender idPrefix={idPrefix} kind={look.family === "scooter" ? "scooter" : look.kind} paint={look.paint} className="block size-full overflow-visible" />,
  };
}

export type ItemDrawing = { draw: string; ground: string; face: number[] };

/** Something under warranty in its blue film, the corner lifting further the less time is left. */
function Item({ id, art, share }: { id: string; art: ItemDrawing; share: number }) {
  const [x, y, w, h] = art.face;
  const q = Math.min(w, h) * (0.35 + 0.4 * (1 - share));
  const film = `M${x + 2} ${y}H${x + w - q}L${x + w} ${y + q}V${y + h - 2}q0 2-2 2H${x + 2}q-2 0-2-2V${y + 2}q0-2 2-2z`;
  return (
    <svg viewBox="0 0 200 150" className="block size-full overflow-visible">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8DB7FF" stopOpacity=".62" />
          <stop offset=".45" stopColor="#3C74D8" stopOpacity=".5" />
          <stop offset="1" stopColor="#6C9DF5" stopOpacity=".6" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C9DDFF" />
          <stop offset=".5" stopColor="#5E8FE8" />
          <stop offset="1" stopColor="#2C5DB8" />
        </linearGradient>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: art.ground + art.draw }} />
      <path d={film} fill={`url(#${id}f)`} stroke="#BCD4FF" strokeOpacity=".5" strokeWidth=".5" />
      <path d={`M${x + w * 0.16} ${y + h}L${x + w * 0.45} ${y}h${w * 0.1}L${x + w * 0.3} ${y + h}z`} fill="#fff" opacity=".13" />
      <path d={`M${x + w - q} ${y}L${x + w} ${y + q}Q${x + w - q * 0.55} ${y + q * 0.95} ${x + w - q * 1.05} ${y + q * 1.12}Q${x + w - q * 0.85} ${y + q * 0.5} ${x + w - q} ${y}z`} fill={`url(#${id}b)`} stroke="#E3EDFF" strokeWidth=".4" />
    </svg>
  );
}

export type Usage = {
  period: Period | null;
  today: string;
  cycleDays: number;
  /** The two limits, in hundredths. */
  limits: [number, number];
  /** The live meter first, solid and in its colour; the others dotted. */
  meters: { id: string; name: string; units: number | null; colour: string; solid: boolean }[];
};

/** This cycle's usage on a small desk display. Without `usage` its screen only glows, for the picture in Settings. */
function Display({ id, usage }: { id: string; usage: Usage | null }) {
  const open = usage?.period?.open ?? null;
  const span = usage && open ? Math.max(daysBetween(open, usage.today), 1) : 1;
  const lines = usage && open ? usage.meters.map((m) => ({ ...m, points: usage.period!.points[m.id] ?? [] })).filter((m) => m.points.length > 1) : [];
  const top = usage ? Math.max(usage.limits[1] / 0.9, ...lines.flatMap((l) => l.points.map((p) => p.used))) : 1;
  const x = (date: string) => Math.round((26 + (daysBetween(open!, date) / span) * 186) * 10) / 10;
  const y = (used: number) => Math.round((142 - (used / top) * 88) * 10) / 10;
  const way = (points: { date: string; used: number }[]) => points.map((p, i) => `${i ? "L" : "M"}${x(p.date)} ${y(p.used)}`).join("");
  const solid = lines.find((l) => l.solid);
  const end = solid?.points.at(-1);
  // The end of the bright line sits at the reading, which may be a few days ago.
  return (
    <svg viewBox="0 0 270 200" className="block size-full overflow-visible">
      <defs>
        <Steel id={`${id}steel`} />
        <linearGradient id={`${id}body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A4E55" />
          <stop offset=".05" stopColor="#24272C" />
          <stop offset=".9" stopColor="#15171A" />
          <stop offset="1" stopColor="#2C2F34" />
        </linearGradient>
        <linearGradient id={`${id}glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".34" stopColor="#fff" stopOpacity=".045" />
          <stop offset=".35" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={solid?.colour ?? "#F0F0F0"} stopOpacity=".42" />
          <stop offset="1" stopColor={solid?.colour ?? "#F0F0F0"} stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <ellipse cx="135" cy="193" rx="86" ry="7" opacity=".6" />
      <path d="M112 166h46l9 22h-64zM74 187h122q8 0 8 4t-8 4H74q-8 0-8-4t8-4z" fill={`url(#${id}steel)`} />
      <path d="M74 188h122" stroke="#fff" strokeOpacity=".5" />
      <rect x="1" y="1" width="268" height="168" rx="13" fill={`url(#${id}body)`} stroke="#5A5E65" />
      <rect x="11" y="11" width="248" height="142" rx="6" fill="#070707" stroke="#000" strokeWidth="2" />
      <circle cx="135" cy="161" r="2" fill="#4FBF6A" />
      <path d="M226 161h20" stroke="#4A4E55" strokeWidth="3" strokeLinecap="round" />
      {usage ? (
        <>
          {usage.meters.slice(0, 3).map((m, i) => (
            <g key={m.id}>
              <Print x={24 + i * 72} y={30} size={9} ink="#A1A4A5">{fit(m.name.toUpperCase(), 12)}</Print>
              <Print x={24 + i * 72} y={45} size={15} ink={m.colour} bold>{m.units === null ? "—" : String(m.units).padStart(3, "0")}</Print>
            </g>
          ))}
          {usage.meters.length < 3 ? <Print x={248} y={30} size={9} ink="#A1A4A5" end>kWh</Print> : null}
          {lines.length > 0 ? (
            <>
              {usage.limits.map((limit) => (
                <g key={limit}>
                  <path d={`M26 ${y(limit)}H222`} stroke="#4A4D50" strokeDasharray="3 4" />
                  <Print x={248} y={y(limit) + 3} size={9} ink="#A1A4A5" end>{Math.round(limit / 100)}</Print>
                </g>
              ))}
              {solid && end ? (
                <>
                  <path className="home-lit" d={`${way(solid.points)}V142H${x(solid.points[0].date)}z`} fill={`url(#${id}fill)`} />
                  <path className="home-lit" d={way(solid.points)} fill="none" stroke={solid.colour} strokeWidth="5" opacity=".5" filter={`url(#${id}soft)`} />
                </>
              ) : null}
              {lines.map((l) =>
                l.solid ? (
                  <path key={l.id} className="home-draw" pathLength={1} d={way(l.points)} fill="none" stroke={l.colour} strokeWidth="2.2" strokeLinejoin="round" />
                ) : (
                  <path key={l.id} className="home-wipe" d={way(l.points)} fill="none" stroke="#B5B8BA" strokeWidth="1.8" strokeDasharray="3 4" />
                ),
              )}
              <path d="M26 142H222" stroke="#4A4D50" />
              {solid && end ? (
                <>
                  <circle className="home-pulse" cx={x(end.date)} cy={y(end.used)} r="5" fill={solid.colour} />
                  <circle cx={x(end.date)} cy={y(end.used)} r="4" fill={solid.colour} />
                </>
              ) : null}
            </>
          ) : (
            <text x="135" y="104" fontFamily={MONO} fontSize="10" fill="#A1A4A5" textAnchor="middle">
              waiting for a bill
            </text>
          )}
        </>
      ) : (
        <path d="M30 132C80 120 100 90 140 80S200 52 238 44" fill="none" stroke="#F0F0F0" strokeWidth="4" strokeLinecap="round" />
      )}
      <path d="M11 17a6 6 0 0 1 6-6h236a6 6 0 0 1 6 6v130a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6z" fill={`url(#${id}glass)`} />
    </svg>
  );
}

/** A small pin with the section's icon: a part that is switched off, or something with no drawing of its own. */
export function pin(id: string, area: DiscThing["area"], tone: UpTone): Drawn {
  const Icon = getIcon(AREA_ICON[area]);
  return {
    w: 60, h: 84, foot: 82, wide: 6.7,
    node: (
      <>
        <svg viewBox="0 0 60 84" className="block size-full overflow-visible">
          <defs>
            <linearGradient id={`${id}k`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3A3D42" />
              <stop offset="1" stopColor="#0E0F11" />
            </linearGradient>
          </defs>
          <ellipse cx="30" cy="80" rx="13" ry="3" opacity=".6" />
          <path d="M30 48V80" stroke="#9AA0A8" strokeWidth="2.4" />
          <circle cx="30" cy="27" r="24" fill={`url(#${id}k)`} stroke={TONE[tone]} strokeWidth="1.8" />
        </svg>
        <span className="absolute top-[16.5%] left-[28%] w-[44%]" style={{ color: TONE[tone] }}>
          <Icon className="block h-auto w-full" />
        </span>
      </>
    ),
  };
}

/** The parts of Home as plain things without any figures, for the picture in Settings. */
export function sampleArt(area: "usage" | "bills" | "vehicles" | "cheques", id: string): Drawn {
  if (area === "usage") return { w: 270, h: 200, foot: 194, wide: 20.4, node: <Display id={id} usage={null} /> };
  if (area === "bills") return { w: 180, h: 240, foot: 238, wide: 10.8, node: <BillPaper id={id} bill={null} day="" words="" tone="later" /> };
  if (area === "cheques") return { w: 440, h: 206, foot: 203, wide: 22.6, node: <ChequeStand id={id} cheque={null} /> };
  return vehicleArt(id, { id, nickname: "", registrationNumber: null, vehicleType: "car", make: null, model: null })!;
}

/** The drawing of one thing. `id` must be Home's own: a page left behind stays in the document, hidden, with its gradients. */
export function drawThing({ thing, id, words, usage, items }: { thing: DiscThing; id: string; words: string; usage: Usage; items: (kind: string) => ItemDrawing }): Drawn {
  const { art } = thing;
  switch (art.is) {
    case "usage":
      return { ...sampleArt("usage", id), node: <Display id={id} usage={usage} /> };
    case "bill":
      return { ...sampleArt("bills", id), node: <BillPaper id={id} bill={art} day={thing.day} words={words} tone={thing.tone} /> };
    case "cheque":
      return { ...sampleArt("cheques", id), node: <ChequeStand id={id} cheque={art.cheque} /> };
    case "vehicle":
      return vehicleArt(id, art.vehicle) ?? pin(id, thing.area, thing.tone);
    case "item":
      return { w: 200, h: 150, foot: 142, wide: 22.6, node: <Item id={id} art={items(art.item)} share={art.share} /> };
    case "pin":
      return pin(id, thing.area, thing.tone);
  }
}
