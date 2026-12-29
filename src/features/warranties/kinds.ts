/**
 * What a thing is, which picks its drawing (C278, C285, C460): each kind with its label and the words in a name that mean
 * it. Its drawing is in components/warranties/item-art.ts. Pure, so it is testable.
 */
const GROUPS = {
  Kitchen: {
    fridge: ["Fridge", "fridge", "refrigerator", "freezer", "deep freezer"],
    cooker: ["Cooker", "cooker", "stove", "oven"],
    microwave: ["Microwave", "microwave", "microwave oven"],
    ricecooker: ["Rice cooker", "rice cooker", "pressure cooker", "multi cooker", "slow cooker"],
    kettle: ["Kettle", "kettle"],
    blender: ["Blender", "blender", "grinder", "mixer", "juicer", "food processor"],
    toaster: ["Toaster", "toaster"],
    airfryer: ["Air fryer", "air fryer", "airfryer"],
    dispenser: ["Water filter", "water filter", "water dispenser", "water purifier"],
  },
  Home: {
    washer: ["Washer", "washer", "washing machine", "clothes dryer", "dryer"],
    ac: ["AC", "ac", "a c", "aircon", "air con", "air conditioner", "air conditioning"],
    fan: ["Fan", "fan"],
    ceilingfan: ["Ceiling fan", "ceiling fan"],
    iron: ["Iron", "iron"],
    vacuum: ["Vacuum", "vacuum", "vacuum cleaner", "hoover"],
    sewing: ["Sewing machine", "sewing machine"],
    heater: ["Water heater", "water heater", "geyser"],
    pump: ["Pump", "pump", "water motor"],
    lamp: ["Lamp", "lamp"],
    hairdryer: ["Hair dryer", "hair dryer", "hairdryer"],
    shaver: ["Shaver", "shaver", "trimmer", "clipper", "razor"],
  },
  "Computers and screens": {
    tv: ["TV", "tv", "television", "smart tv"],
    monitor: ["Monitor", "monitor", "display"],
    projector: ["Projector", "projector"],
    laptop: ["Laptop", "laptop", "notebook", "macbook", "thinkpad", "chromebook"],
    pc: ["Desktop PC", "pc", "desktop", "computer", "cpu"],
    tablet: ["Tablet", "tablet", "ipad", "tab", "kindle"],
    mouse: ["Mouse", "mouse"],
    keyboard: ["Keyboard", "keyboard"],
    printer: ["Printer", "printer"],
    router: ["Router", "router", "modem", "wifi", "wi fi"],
    drive: ["Drive", "drive", "hard drive", "hard disk", "hdd", "ssd", "disk"],
  },
  "Phones, sound and cameras": {
    phone: ["Phone", "phone", "iphone", "smartphone", "mobile"],
    watch: ["Watch", "watch", "smartwatch", "smart band"],
    headphones: ["Headphones", "headphone", "headset"],
    earbuds: ["Earbuds", "earbud", "airpod", "earphone", "buds"],
    speaker: ["Speaker", "speaker", "subwoofer"],
    soundbar: ["Soundbar", "soundbar", "sound bar"],
    camera: ["Camera", "camera"],
    cctv: ["CCTV", "cctv", "cctv camera", "security camera", "ip camera", "wifi camera"],
    gamepad: ["Game console", "gamepad", "game controller", "controller", "joystick", "playstation", "ps4", "ps5", "xbox", "nintendo", "console"],
    powerbank: ["Power bank", "power bank", "powerbank"],
  },
  "Power and tools": {
    ups: ["UPS or battery", "ups", "battery", "batteries", "inverter", "stabilizer", "stabiliser"],
    drill: ["Drill", "drill"],
  },
  "Furniture and other": {
    chair: ["Chair", "chair"],
    sofa: ["Sofa", "sofa", "couch", "settee"],
    mattress: ["Mattress", "mattress"],
    bicycle: ["Bicycle", "bicycle", "mountain bike", "push bike"],
    clock: ["Clock", "clock"],
    /** Its words are things a drawing above would get wrong: what goes with a thing, or only sounds like one. */
    other: ["Something else", "charger", "adapter", "adaptor", "cable", "case", "cover", "bag", "stand", "holder", "bracket", "mat", "pad", "remote", "angle grinder", "hair iron", "exhaust fan", "room heater"],
  },
} as const satisfies Record<string, Record<string, readonly [string, ...string[]]>>;

type Groups = typeof GROUPS;
export type Kind = { [G in keyof Groups]: keyof Groups[G] }[keyof Groups] & string;
/** What is saved: a kind, or `plain` for someone who wants no drawing although the name suggests one. */
export type SavedKind = Kind | "plain";

const entries = Object.values(GROUPS).flatMap((group) => Object.entries(group) as [Kind, readonly string[]][]);
export const KINDS: readonly Kind[] = entries.map(([kind]) => kind);
export const KIND_LABEL = Object.fromEntries(entries.map(([kind, [label]]) => [kind, label])) as Record<Kind, string>;
export const KIND_GROUPS = Object.entries(GROUPS).map(([label, group]) => ({ label, kinds: Object.keys(group) as Kind[] }));

const WORDS = entries.flatMap(([kind, [, ...words]]) => words.map((word) => ({ kind, word: ` ${word}` })));

/**
 * The kind a name speaks of, or null. The last word that says something wins, as it names the thing: a "laptop charger" is a
 * charger. Of two that end together the longer one wins: a "rice cooker" is not a cooker.
 */
export function kindFromName(name: string): Kind | null {
  const text = ` ${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  let best: { kind: Kind; end: number; length: number } | null = null;
  for (const { kind, word } of WORDS) {
    const at = Math.max(text.lastIndexOf(`${word} `), text.lastIndexOf(`${word}s `));
    if (at < 0) continue;
    const end = at + word.length;
    if (!best || end > best.end || (end === best.end && word.length > best.length)) best = { kind, end, length: word.length };
  }
  return best?.kind ?? null;
}

const isKind = (value: string | null | undefined): value is Kind => (KINDS as readonly (string | null | undefined)[]).includes(value);
export const isSavedKind = (value: string | null | undefined): value is SavedKind => value === "plain" || isKind(value);

/** What to save when a drawing is picked: "other" while it is the one the name gives, so it goes on following the name. */
export const savedKind = (picked: Kind, name: string): SavedKind => (picked === (kindFromName(name) ?? "other") ? "other" : picked === "other" ? "plain" : picked);

const COMMON: readonly Kind[] = ["fridge", "washer", "tv", "laptop", "phone", "fan"];

/** The few drawings offered at once: `first`, then its nearest in the list, filled up with the commonest things. */
export function kindsLike(first: Kind, count: number): Kind[] {
  const group = first === "other" ? [] : (KIND_GROUPS.find((g) => g.kinds.includes(first))?.kinds ?? []);
  const away = (k: Kind) => Math.abs(group.indexOf(k) - group.indexOf(first));
  const near = group.filter((k) => k !== "other").sort((a, b) => away(a) - away(b));
  return [...new Set([first, ...near, ...COMMON])].slice(0, count);
}

/** Which drawing stands for an item. One saved as "other", or before there were kinds, goes by its name. */
export function pictureOf(saved: string | null | undefined, name: string): Kind {
  if (saved === "plain") return "other";
  return isKind(saved) && saved !== "other" ? saved : (kindFromName(name) ?? "other");
}
