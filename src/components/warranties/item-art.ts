import { ART as BOARD_ART, DEFS as BOARD_DEFS } from "@/components/warranties/film-art";
import type { Kind } from "@/features/warranties/kinds";

/**
 * Every item's drawing (C278, C460): the approved board's six and the ones added since, drawn the same way on 200 by
 * 150, standing on a floor at about 140. `face` is where the film lies: x, y, width, height, corner, and the direction it
 * peels in degrees. It only has to be a rounded box that stays on the thing.
 */
export type ItemArt = { draw: string; ground: string; face: number[] };

const rect = (x: number, y: number, w: number, h: number, r: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"></rect>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"></path>`;
const line = (d: string, stroke: string, w: number) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"></path>`;
const disc = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"></circle>`;
const ring = (x: number, y: number, r: number, stroke: string, w: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}"></circle>`;
const turned = (deg: number, x: number, y: number, inner: string) => `<g transform="rotate(${deg} ${x} ${y})">${inner}</g>`;
/** The light and the shadow it stands on; `half` is half its width. */
const floor = (half: number, y = 143) => `<ellipse cx="100" cy="138" rx="${half * 1.05}" ry="12" fill="url(#pool)"></ellipse><ellipse cx="100" cy="${y}" rx="${half * 0.62}" ry="4.5" fill="url(#floor)"></ellipse>`;
/** For what hangs on a wall: only light under it. */
const wall = `<ellipse cx="100" cy="128" rx="92" ry="12" fill="url(#pool)"></ellipse>`;

const [steel, enamel, alu, black, screen, chrome, dark, card, cloth, lens, cone, shade] = ["steel", "enamel", "alu", "black", "screen", "chrome", "item-dark", "item-card", "item-cloth", "item-lens", "item-cone", "item-shade"].map((id) => `url(#${id})`);
const EDGE = "rgba(255,255,255,.45)";
const SOFT = "rgba(255,255,255,.2)";
const GAP = "rgba(0,0,0,.4)";
const PIT = "#0B0E14";
const RUBBER = "#2A2E35";
const BLUE = "#6FA8FF";
const feet = (a: number, b: number, y: number) => rect(a, y, 10, 4, 1, "#202328") + rect(b, y, 10, 4, 1, "#202328");

const stops = (...s: [number, string][]) => s.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"></stop>`).join("");
export const DEFS =
  BOARD_DEFS +
  `<linearGradient id="item-dark" x1="0" y1="0" x2="1" y2="1">${stops([0, "#6A7079"], [0.35, "#3B4048"], [1, "#1E2126"])}</linearGradient>` +
  `<linearGradient id="item-card" x1="0" y1="0" x2="1" y2="1">${stops([0, "#C49A6C"], [1, "#8A6540"])}</linearGradient>` +
  `<linearGradient id="item-cloth" x1="0" y1="0" x2="1" y2="1">${stops([0, "#7C8592"], [0.5, "#565E6A"], [1, "#363C45"])}</linearGradient>` +
  `<linearGradient id="item-shade" x1="0" y1="0" x2="0" y2="1">${stops([0, "#D9D2C2"], [1, "#F6EBCF"])}</linearGradient>` +
  `<radialGradient id="item-lens" cx=".38" cy=".32" r=".8">${stops([0, "#5B78B8"], [0.4, "#1B2438"], [1, "#050609"])}</radialGradient>` +
  `<radialGradient id="item-cone" cx=".5" cy=".45" r=".6">${stops([0, "#4A4F58"], [0.5, "#1B1E23"], [1, "#0B0C0F"])}</radialGradient>`;

const key = (x: number, y: number, w: number) => rect(x, y, w, 9.6, 1.8, "#1C1F25") + rect(x + 0.8, y + 0.6, w - 1.6, 1, 0.5, "rgba(255,255,255,.18)");
const keys =
  Array.from({ length: 60 }, (_, i) => key(20 + (i % 15) * 10.8, 66 + Math.floor(i / 15) * 11.4, 9.2)).join("") +
  ([[20, 14.6], [36.2, 9.2], [47, 14.6], [63.2, 63], [127.8, 14.6], [144, 9.2], [154.8, 9.2], [165.6, 14.6]] as const).map(([x, w]) => key(x, 111.6, w)).join("");
const spokes = (x: number, y: number, r: number, n: number, color: string, w: number) => Array.from({ length: n }, (_, i) => turned((i * 360) / n, x, y, line(`M${x} ${y - 6}V${y - r}`, color, w))).join("");
const wheel = (x: number) => ring(x, 106, 30, "#2A2E35", 5) + ring(x, 106, 27, "rgba(210,214,220,.7)", 1.2) + spokes(x, 106, 27, 14, "rgba(210,214,220,.4)", 0.6) + disc(x, 106, 4, chrome);

const ADDED: Record<Exclude<Kind, "fridge" | "washer" | "tv" | "laptop" | "phone" | "pump">, ItemArt> = {
  // Kitchen
  cooker: {
    face: [56, 34, 88, 104, 6, -45],
    ground: floor(68),
    draw: line("M64 31h30M106 31h30M72 28v5M86 28v5M114 28v5M128 28v5", "#4A4F58", 2.4) + rect(56, 34, 88, 104, 6, enamel) + rect(60, 34, 80, 1.5, 0.7, "rgba(255,255,255,.65)") + [68, 84, 100, 116, 132].map((x) => disc(x, 46, 4.6, chrome) + line(`M${x} 42.6v2.6`, "#22252B", 1.2)).join("") + rect(64, 64, 72, 52, 4, black) + rect(69, 69, 62, 42, 2.5, screen) + rect(66, 57, 68, 3.6, 1.8, chrome) + line("M58 124H142", GAP, 1.1) + feet(62, 128, 138),
  },
  microwave: {
    face: [22, 48, 156, 84, 7, -42],
    ground: floor(100, 137),
    draw: rect(22, 48, 156, 84, 7, steel) + rect(22, 48, 156, 1.6, 0.8, EDGE) + rect(30, 57, 104, 66, 4, "#0B0C0F") + rect(36, 63, 92, 54, 3, screen) + rect(125, 62, 4.5, 56, 2.2, chrome) + rect(141, 58, 30, 11, 2, PIT) + line("M146 63.5h9", BLUE, 1.4) + Array.from({ length: 9 }, (_, i) => rect(142 + (i % 3) * 10, 76 + Math.floor(i / 3) * 9, 7.4, 6, 1.6, RUBBER)).join("") + disc(156, 113, 7, chrome) + feet(32, 158, 132),
  },
  ricecooker: {
    face: [46, 50, 108, 84, 24, -48],
    ground: floor(76),
    draw: shape("M54 60Q58 32 100 32T146 60Z", enamel) + rect(86, 24, 28, 10, 5, dark) + rect(36, 72, 12, 16, 5, dark) + rect(152, 72, 12, 16, 5, dark) + rect(46, 50, 108, 84, 24, enamel) + line("M48 64H152", GAP, 1.4) + line("M48 65.6H152", "rgba(255,255,255,.55)", 0.7) + rect(80, 82, 40, 32, 8, black) + rect(85, 87, 30, 10, 2, PIT) + line("M89 92h9", "#FF9138", 1.4) + disc(100, 105, 4, chrome) + feet(62, 128, 134),
  },
  kettle: {
    face: [66, 42, 62, 86, 17, -50],
    ground: floor(56),
    draw: line("M126 54q26-2 25 30t-25 30", RUBBER, 9) + line("M127 50.5q28-2 27 32", SOFT, 1.2) + shape("M70 50L48 54L67 76Z", steel) + rect(66, 42, 62, 86, 17, steel) + rect(74, 34, 46, 11, 5, dark) + rect(91, 28, 12, 8, 4, dark) + rect(74, 62, 8, 46, 4, PIT) + rect(76, 82, 4, 24, 2, "#4388F5") + rect(60, 128, 74, 10, 4, dark) + rect(66, 128, 62, 1.2, 0.6, EDGE),
  },
  blender: {
    face: [78, 18, 46, 62, 4, -50],
    ground: floor(50),
    draw: line("M126 26h15v40h-19", RUBBER, 6.5) + shape("M74 14H128L121 84H81Z", "rgba(150,178,214,.28)") + line("M74 14L81 84M128 14L121 84", "rgba(230,240,255,.5)", 1.2) + line("M84 30h9M85 42h9M86 54h9M87 66h9", "rgba(255,255,255,.4)", 1) + line("M92 82l9-6l9 6", "#C9CDD3", 2) + rect(72, 7, 58, 9, 4, dark) + rect(80, 83, 42, 8, 3, chrome) + shape("M78 91H124L134 138H68Z", dark) + disc(101, 114, 10, chrome) + line("M101 106v5", "#22252B", 1.8) + disc(120, 128, 1.6, "#7CD68A"),
  },
  toaster: {
    face: [34, 60, 132, 72, 20, -45],
    ground: floor(84),
    draw: [58, 106].map((x) => rect(x, 38, 36, 34, 7, "#B98A54") + rect(x + 3.5, 41.5, 29, 30, 5, "#DDB27A")).join("") + rect(166, 84, 9, 16, 3, chrome) + rect(34, 60, 132, 72, 20, steel) + rect(52, 60, 96, 1.6, 0.8, EDGE) + line("M46 72H154", GAP, 1.2) + disc(144, 112, 7, chrome) + line("M144 107v3.4", "#22252B", 1.6) + rect(52, 108, 26, 8, 4, PIT) + disc(58, 112, 1.6, "#FF9138") + feet(48, 142, 132),
  },
  airfryer: {
    face: [58, 20, 84, 118, 26, -54],
    ground: floor(60),
    draw: rect(58, 20, 84, 118, 26, dark) + line("M66 40a22 22 0 0 1 16-17", EDGE, 1.5) + rect(76, 34, 48, 16, 8, PIT) + line("M84 42h12", BLUE, 1.6) + disc(114, 42, 2, "#7CD68A") + rect(64, 62, 72, 66, 14, "#15171B") + line("M66 62H134", SOFT, 0.9) + rect(91, 78, 18, 40, 8, chrome) + rect(95, 82, 10, 32, 5, "#3A3F47"),
  },
  dispenser: {
    face: [68, 8, 64, 132, 8, -62],
    ground: floor(52),
    draw: rect(68, 8, 64, 132, 8, enamel) + rect(72, 8, 56, 1.6, 0.8, "rgba(255,255,255,.65)") + rect(84, 18, 32, 10, 3, PIT) + line("M89 23h7", BLUE, 1.4) + rect(75, 42, 50, 44, 5, "#17191E") + rect(85, 42, 7, 13, 2, "#4388F5") + rect(108, 42, 7, 13, 2, "#E5484D") + rect(80, 80, 40, 3, 1.5, "#3A3F47") + line("M69 98H131", GAP, 1.1) + line("M69 99.4H131", "rgba(255,255,255,.5)", 0.6) + rect(120, 108, 3.6, 18, 1.8, chrome) + feet(74, 116, 140),
  },
  // Home
  iron: {
    face: [82, 70, 84, 42, 7, -42],
    ground: floor(84, 128),
    draw: line("M164 74q20 2 16 34", "#22252B", 3.4) + line("M86 78Q88 42 118 42H146Q160 42 160 70", RUBBER, 13) + line("M84 70Q90 37 118 37H144", SOFT, 1.2) + shape("M46 112Q52 68 118 68H158Q168 68 168 78V112Z", dark) + shape("M24 124Q34 110 62 110H170V120Q170 124 166 124Z", chrome) + disc(130, 90, 10, chrome) + line("M130 83v4", "#22252B", 1.8) + rect(88, 80, 26, 9, 4.5, "rgba(111,168,255,.45)") + disc(154, 80, 1.8, "#FF9138"),
  },
  vacuum: {
    face: [76, 72, 88, 58, 26, -45],
    ground: floor(88),
    draw: line("M92 82Q58 40 40 22", "#3A3F47", 8) + line("M92 82Q58 40 40 22", "rgba(255,255,255,.14)", 2) + line("M40 22L25 122", chrome, 5) + rect(8, 122, 42, 14, 5, dark) + rect(76, 72, 88, 58, 26, dark) + line("M88 84a18 18 0 0 1 14-9H138", EDGE, 1.3) + rect(98, 84, 30, 14, 7, PIT) + disc(106, 91, 2, "#7CD68A") + disc(142, 116, 20, "#121418") + disc(142, 116, 12, dark) + disc(142, 116, 4, chrome) + disc(92, 130, 7, "#121418"),
  },
  fan: {
    face: [58, 13, 84, 84, 42, -50],
    ground: floor(56),
    draw: rect(96, 92, 8, 42, 2, chrome) + rect(66, 132, 68, 8, 4, dark) + disc(100, 55, 42, "#101216") + [0, 72, 144, 216, 288].map((a) => turned(a, 100, 55, `<g opacity=".75">${shape("M100 55C88 48 84 28 98 21C108 24 110 42 100 55Z", alu)}</g>`)).join("") + [14, 22, 30, 38].map((r) => ring(100, 55, r, "rgba(210,214,220,.42)", 0.8)).join("") + spokes(100, 55, 41, 24, "rgba(210,214,220,.34)", 0.6) + ring(100, 55, 42, chrome, 2.6) + disc(100, 55, 8, chrome),
  },
  ceilingfan: {
    face: [72, 48, 56, 36, 14, -45],
    ground: wall,
    draw: shape("M82 8H118L112 20H88Z", enamel) + rect(97, 18, 6, 34, 2, chrome) + shape("M80 58L12 66Q6 72 12 79L80 74Z", alu) + shape("M120 58L188 66Q194 72 188 79L120 74Z", alu) + line("M78 59L14 66.6M122 59L186 66.6", EDGE, 1.1) + shape("M84 78H116L126 106Q100 114 74 106Z", alu) + line("M75 106Q100 113.4 125 106", GAP, 1.4) + rect(72, 48, 56, 36, 14, enamel) + line("M82 49.4H118", "rgba(255,255,255,.65)", 1.3) + line("M73 68H127", GAP, 1.1) + disc(100, 76, 3.4, chrome),
  },
  ac: {
    face: [14, 42, 172, 56, 10, -42],
    ground: wall,
    draw: rect(14, 42, 172, 56, 10, enamel) + rect(20, 42, 160, 1.8, 0.9, "rgba(255,255,255,.65)") + line("M16 78H184", GAP, 1.2) + line("M16 79.4H184", "rgba(255,255,255,.5)", 0.6) + rect(26, 84, 148, 8, 3, "#17191E") + line("M32 88H168", "rgba(255,255,255,.22)", 1) + rect(148, 62, 24, 9, 2, PIT) + line("M152 66.5h7", BLUE, 1.4),
  },
  heater: {
    face: [22, 34, 156, 74, 36, -42],
    ground: wall,
    draw: rect(62, 104, 6, 26, 2, chrome) + rect(132, 104, 6, 26, 2, chrome) + rect(60, 120, 10, 6, 1.5, "#4388F5") + rect(130, 120, 10, 6, 1.5, "#E5484D") + rect(22, 34, 156, 74, 36, enamel) + line("M52 35.5V106.5M148 35.5V106.5", GAP, 1.1) + line("M53.4 35.5V106.5M149.4 35.5V106.5", "rgba(255,255,255,.5)", 0.6) + line("M58 42H142", "rgba(255,255,255,.6)", 2) + disc(100, 86, 10, chrome) + line("M100 79v4", "#22252B", 1.8) + rect(84, 58, 32, 11, 3, PIT) + line("M89 63.5h9", "#FF9138", 1.4),
  },
  lamp: {
    face: [73, 14, 54, 62, 2, -52],
    ground: floor(52),
    draw: rect(96, 74, 8, 54, 3, chrome) + rect(68, 126, 64, 13, 6, dark) + rect(74, 126, 52, 1.2, 0.6, EDGE) + shape("M72 10H128L146 78H54Z", shade) + line("M72 10H128", "rgba(255,255,255,.7)", 1.2) + line("M54.5 78H145.5", "rgba(90,72,40,.55)", 1.4) + line("M118 78V96", "#8D9199", 1) + disc(118, 98, 2, chrome),
  },
  sewing: {
    face: [122, 36, 40, 74, 8, -55],
    ground: floor(86, 139),
    draw: rect(110, 20, 12, 18, 2, "#4388F5") + rect(107, 18, 18, 3, 1.5, chrome) + rect(160, 48, 10, 26, 4, chrome) + shape("M58 36H154Q162 36 162 44V112H122V70H78V90H50V44Q50 36 58 36Z", enamel) + line("M58 37H154", "rgba(255,255,255,.65)", 1.4) + rect(60, 90, 8, 8, 1.5, chrome) + line("M64 98V110", "#C9CDD3", 1.6) + rect(30, 110, 142, 27, 7, enamel) + line("M34 111H168", "rgba(255,255,255,.6)", 1.2) + rect(48, 110, 34, 3, 1, "#5A5E66") + disc(142, 56, 9, chrome) + line("M142 50v3.6", "#22252B", 1.6) + disc(142, 84, 6, chrome) + line("M86 50H112M86 56H104", GAP, 1.4),
  },
  hairdryer: {
    face: [54, 28, 92, 48, 22, -45],
    ground: floor(58),
    draw: line("M118 134q4 8 22 6", "#22252B", 3.4) + shape("M96 70H122L130 132Q120 139 110 133Z", dark) + shape("M58 34L30 30V74L58 70Z", RUBBER) + line("M31 31V73", SOFT, 1) + rect(54, 28, 92, 48, 22, dark) + line("M64 38a20 20 0 0 1 14-8H122", EDGE, 1.3) + disc(128, 52, 15, "#0E1013") + [4, 8, 12].map((r) => ring(128, 52, r, "rgba(210,214,220,.35)", 1)).join("") + rect(108, 88, 7, 16, 3.5, chrome) + rect(110, 109, 7, 9, 3.5, "#4388F5"),
  },
  shaver: {
    face: [78, 40, 44, 98, 17, -58],
    ground: floor(40),
    draw: rect(74, 12, 52, 26, 9, chrome) + rect(79, 16, 19, 15, 4, "#5A5E66") + rect(102, 16, 19, 15, 4, "#5A5E66") + line("M82 20h13M82 23.5h13M82 27h13M105 20h13M105 23.5h13M105 27h13", "rgba(255,255,255,.35)", 0.8) + rect(82, 35, 36, 8, 3, "#17191E") + rect(78, 40, 44, 98, 17, dark) + line("M84 56a14 14 0 0 1 11-13", EDGE, 1.3) + disc(100, 72, 9, chrome) + ring(100, 72, 5, "#4388F5", 1.4) + line("M94 96h12M94 102h12M94 108h12", SOFT, 1.6) + disc(100, 125, 1.7, "#7CD68A"),
  },
  // Computers and screens
  monitor: {
    face: [26, 14, 148, 90, 4, -50],
    ground: floor(76, 137),
    draw: shape("M92 100H108L111 130H89Z", alu) + rect(66, 129, 68, 6, 3, chrome) + rect(26, 14, 148, 90, 4, black) + rect(26, 14, 148, 1.4, 0.7, EDGE) + rect(29, 17, 142, 80, 1.5, screen) + disc(100, 100.6, 1, "#4388F5"),
  },
  pc: {
    face: [64, 8, 72, 131, 6, -60],
    ground: floor(58),
    draw: rect(64, 8, 72, 131, 6, dark) + rect(68, 8, 64, 1.5, 0.7, EDGE) + rect(71, 24, 58, 104, 4, "#0C0E12") + [54, 98].map((y) => disc(100, y, 21, "#14171C") + [0, 60, 120, 180, 240, 300].map((a) => turned(a, 100, y, shape(`M100 ${y}q-9-7-3-17q9 3 3 17Z`, "#3A3F47"))).join("") + ring(100, y, 21, "#4388F5", 1.6) + disc(100, y, 4, chrome)).join("") + disc(78, 16, 2.6, chrome) + rect(112, 14.5, 7, 3, 1, PIT) + rect(121, 14.5, 7, 3, 1, PIT) + feet(70, 120, 139),
  },
  tablet: {
    face: [50, 10, 100, 130, 9, -56],
    ground: floor(74),
    draw: rect(50, 10, 100, 130, 9, chrome) + rect(52, 12, 96, 126, 7.5, "#040506") + rect(56, 17, 88, 116, 3, screen) + disc(100, 14.6, 1, "#3A4256"),
  },
  mouse: {
    face: [68, 16, 64, 120, 32, -58],
    ground: floor(56),
    draw: rect(68, 16, 64, 120, 32, dark) + line("M74 40a28 28 0 0 1 26-21", EDGE, 1.6) + line("M100 17V62", "#121418", 1.6) + line("M69 66Q100 58 131 66", "#121418", 1.6) + line("M70 68Q100 60 130 68", "rgba(255,255,255,.18)", 0.8) + rect(95.5, 30, 9, 22, 4.5, "#0B0C0F") + rect(97, 32, 6, 18, 3, chrome) + line("M97.4 36h5M97.4 40h5M97.4 44h5", GAP, 1) + disc(100, 118, 2, "#4388F5"),
  },
  keyboard: {
    face: [14, 60, 172, 66, 7, -40],
    ground: floor(100, 128),
    draw: rect(14, 60, 172, 66, 7, alu) + rect(14, 60, 172, 1.4, 0.7, EDGE) + rect(17, 63, 166, 60, 4, "#0C0E12") + keys + disc(178, 61.8, 0.9, "#4388F5"),
  },
  printer: {
    face: [30, 56, 140, 66, 9, -45],
    ground: floor(90, 133),
    draw: shape("M60 18H140V60H60Z", "#E9E9E4") + line("M70 30h50M70 38h60M70 46h38", "#A9ACB2", 1.8) + rect(30, 56, 140, 66, 9, enamel) + rect(36, 56, 128, 1.6, 0.8, "rgba(255,255,255,.6)") + rect(44, 66, 112, 7, 2, "#17191E") + rect(50, 96, 100, 22, 2, "#17191E") + shape("M56 104H144L152 131H48Z", "#F2F2EE") + line("M66 113h56M64 120h64", "#B4B7BD", 1.8) + rect(140, 80, 18, 9, 2, PIT) + line("M143.5 84.5h7", BLUE, 1.2),
  },
  router: {
    face: [32, 92, 136, 34, 9, -40],
    ground: floor(86, 131),
    draw: [46, 78, 116, 148].map((x) => rect(x, 26, 7, 72, 3.5, dark) + line(`M${x + 1.6} 30V90`, SOFT, 0.9)).join("") + rect(32, 92, 136, 34, 9, dark) + rect(38, 92, 124, 1.3, 0.6, EDGE) + [58, 70, 82, 94, 106].map((x) => disc(x, 112, 1.7, x === 94 ? "#FF9138" : "#7CD68A")).join("") + line("M130 112h22", "rgba(255,255,255,.28)", 1.6) + feet(44, 146, 126),
  },
  drive: {
    face: [62, 22, 76, 100, 10, -55],
    ground: floor(56),
    draw: line("M100 120v10q0 9 10 9h52", "#22252B", 4) + rect(94, 118, 12, 9, 2, chrome) + rect(62, 22, 76, 100, 10, alu) + rect(70, 22, 60, 1.4, 0.7, EDGE) + rect(68, 28, 64, 88, 6, "rgba(0,0,0,.16)") + line("M78 40h28M78 47h18", "rgba(255,255,255,.55)", 2) + disc(124, 108, 2, "#4388F5"),
  },
  projector: {
    face: [28, 54, 144, 66, 11, -44],
    ground: floor(90, 131),
    draw: rect(92, 47, 40, 9, 3, dark) + rect(28, 54, 144, 66, 11, enamel) + rect(36, 54, 128, 1.6, 0.8, "rgba(255,255,255,.65)") + disc(68, 87, 26, chrome) + disc(68, 87, 22, "#0B0C0F") + disc(68, 87, 17, lens) + line("M57 81a13 13 0 0 1 10-8", "rgba(255,255,255,.6)", 2) + [72, 79, 86, 93, 100].map((y) => line(`M116 ${y}H160`, GAP, 2)).join("") + disc(160, 111, 1.8, "#7CD68A") + feet(40, 150, 120),
  },
  // Phones, sound and pictures
  headphones: {
    face: [128, 66, 30, 62, 14, -50],
    ground: floor(70),
    draw: line("M50 84V72a50 50 0 0 1 100 0V84", "#22252B", 13) + line("M46 84V72a54 54 0 0 1 108 0V84", "rgba(255,255,255,.3)", 1.2) + rect(66, 70, 10, 54, 5, "#0E1013") + rect(124, 70, 10, 54, 5, "#0E1013") + rect(42, 66, 30, 62, 14, dark) + rect(128, 66, 30, 62, 14, dark) + line("M47 82a10 10 0 0 1 8-12M133 82a10 10 0 0 1 8-12", EDGE, 1.4),
  },
  earbuds: {
    face: [56, 72, 88, 60, 24, -48],
    ground: floor(62),
    draw: rect(60, 26, 80, 62, 22, enamel) + rect(66, 32, 68, 50, 17, "#8D9199") + [82, 118].map((x) => disc(x, 60, 10.5, enamel) + disc(x + (x < 100 ? 3 : -3), 57, 4, "#3A3F47") + rect(x - 4, 64, 8, 18, 4, enamel)).join("") + rect(56, 72, 88, 60, 24, enamel) + line("M76 73.4H124", "rgba(255,255,255,.7)", 1.4) + disc(100, 102, 2, "#7CD68A"),
  },
  soundbar: {
    face: [12, 78, 176, 36, 10, -36],
    ground: floor(100, 119),
    draw: rect(12, 78, 176, 36, 10, dark) + line("M22 79.4H178", EDGE, 1.3) + rect(20, 85, 160, 22, 6, "#15171B") + [90, 96, 102].map((y) => `<path d="M26 ${y}H174" stroke="rgba(210,214,220,.28)" stroke-width="1.6" stroke-dasharray="1.6 3.2"></path>`).join("") + rect(88, 91, 24, 10, 3, PIT) + line("M94 96h12", BLUE, 1.5) + feet(30, 160, 114),
  },
  speaker: {
    face: [62, 10, 76, 130, 12, -58],
    ground: floor(60),
    draw: rect(62, 10, 76, 130, 12, dark) + rect(70, 10, 60, 1.5, 0.7, EDGE) + disc(100, 42, 18, chrome) + disc(100, 42, 15.5, cone) + disc(100, 42, 5, dark) + disc(100, 95, 31, chrome) + disc(100, 95, 28, cone) + disc(100, 95, 10, dark) + disc(100, 133, 1.4, "#4388F5"),
  },
  watch: {
    face: [66, 44, 68, 68, 19, -50],
    ground: floor(48),
    draw: shape("M78 50L83 8H117L122 50Z", dark) + shape("M78 106L83 146H117L122 106Z", dark) + rect(134, 68, 4.5, 14, 2, chrome) + rect(66, 44, 68, 68, 19, chrome) + rect(70, 48, 60, 60, 16, "#040506") + rect(73, 51, 54, 54, 13, screen) + line("M100 62V79L111 86", "#F0F0F0", 2.6),
  },
  camera: {
    face: [34, 46, 132, 84, 11, -48],
    ground: floor(84, 135),
    draw: shape("M76 48L83 30H117L124 48Z", dark) + rect(44, 38, 22, 12, 3, chrome) + rect(34, 46, 132, 84, 11, dark) + rect(40, 46, 120, 1.5, 0.7, EDGE) + rect(34, 64, 132, 46, 0, "#15171B") + disc(100, 88, 34, chrome) + disc(100, 88, 30, "#0B0C0F") + disc(100, 88, 23, lens) + line("M85 80a17 17 0 0 1 13-10", "rgba(255,255,255,.6)", 2.2) + disc(150, 55, 2.4, "#FF4D55") + rect(88, 35, 24, 6, 2, PIT),
  },
  cctv: {
    face: [30, 44, 112, 48, 23, -42],
    ground: wall,
    draw: rect(162, 40, 12, 66, 4, enamel) + line("M164 74H138", "#8D9199", 9) + rect(30, 44, 112, 48, 23, enamel) + line("M52 46H122", "rgba(255,255,255,.65)", 1.8) + disc(56, 68, 22, "#121418") + disc(56, 68, 12, lens) + Array.from({ length: 10 }, (_, i) => turned(i * 36, 56, 68, disc(56, 51.5, 1.7, "#5B2A33"))).join("") + line("M50 63a8 8 0 0 1 6-4", "rgba(255,255,255,.6)", 1.5) + disc(128, 68, 2, "#FF4D55"),
  },
  gamepad: {
    face: [52, 44, 96, 54, 15, -42],
    ground: floor(80, 134),
    draw: shape("M64 42H136Q160 42 170 92Q176 128 156 128Q144 128 132 104H68Q56 128 44 128Q24 128 30 92Q40 42 64 42Z", dark) + line("M46 56Q54 43 66 43H134", EDGE, 1.4) + rect(56, 57, 6, 18, 1.5, "#0E1013") + rect(50, 63, 18, 6, 1.5, "#0E1013") + disc(141, 57, 3.6, "#E3C04D") + disc(141, 75, 3.6, "#5FB36A") + disc(132, 66, 3.6, "#4388F5") + disc(150, 66, 3.6, "#E5484D") + [80, 120].map((x) => disc(x, 86, 12, "#0E1013") + disc(x, 85, 8.5, "#33383F")).join("") + rect(91, 54, 18, 11, 3, "#0E1013") + disc(100, 59.5, 2, "#F0F0F0"),
  },
  powerbank: {
    face: [64, 14, 72, 124, 15, -58],
    ground: floor(54),
    draw: rect(84, 10, 12, 6, 1.5, chrome) + rect(104, 10, 12, 6, 1.5, chrome) + rect(64, 14, 72, 124, 15, dark) + line("M69 32a16 16 0 0 1 12-16", EDGE, 1.4) + shape("M106 50L88 80H99L94 102L114 70H102Z", "rgba(240,240,240,.85)") + [88, 96, 104, 112].map((x) => disc(x, 122, 1.8, x < 110 ? "#7CD68A" : "#3A3F47")).join(""),
  },
  // Power and tools
  ups: {
    face: [54, 26, 92, 112, 7, -52],
    ground: floor(70),
    draw: rect(54, 26, 92, 112, 7, dark) + rect(60, 26, 80, 1.5, 0.7, EDGE) + rect(66, 38, 68, 30, 4, PIT) + rect(72, 47, 26, 12, 2, "none") + `<rect x="72" y="46" width="28" height="14" rx="2.5" fill="none" stroke="#7CD68A" stroke-width="1.6"></rect>` + rect(74.5, 48.5, 15, 9, 1, "#7CD68A") + rect(101, 50, 2.4, 6, 1, "#7CD68A") + line("M112 53h14", BLUE, 1.8) + disc(100, 84, 7, chrome) + ring(100, 84, 3.4, "#22252B", 1.2) + [102, 109, 116, 123].map((y) => line(`M70 ${y}H130`, GAP, 2.2)).join("") + feet(60, 130, 138),
  },
  drill: {
    face: [56, 30, 88, 42, 11, -42],
    ground: floor(66),
    draw: line("M36 51H10", "#C9CDD3", 3.4) + shape("M58 34L34 43V59L58 68Z", chrome) + shape("M102 68H132L140 118H108Z", RUBBER) + rect(97, 74, 8, 16, 3, "#FF9138") + rect(94, 114, 58, 25, 6, black) + rect(98, 114, 50, 1.2, 0.6, EDGE) + rect(56, 30, 88, 42, 11, dark) + line("M66 32H134", EDGE, 1.3) + rect(74, 40, 34, 8, 4, "#FF9138") + line("M120 42v18M127 42v18M134 42v18", GAP, 2.2) + disc(138, 128, 1.8, "#7CD68A"),
  },
  // Furniture and the rest
  chair: {
    face: [70, 8, 60, 62, 13, -50],
    ground: floor(58),
    draw: rect(96, 66, 8, 20, 2, "#3A3F47") + line("M66 58v20h10M134 58v20h-10", "#2A2E35", 5) + rect(70, 8, 60, 62, 13, cloth) + line("M80 24h40M80 36h40M80 48h40", "rgba(0,0,0,.22)", 1.6) + rect(62, 78, 76, 16, 8, cloth) + rect(68, 79, 64, 1.4, 0.7, "rgba(255,255,255,.3)") + rect(96, 94, 8, 24, 2, chrome) + line("M100 118L66 132M100 118L134 132M100 118V136", "#3A3F47", 5.5) + disc(65, 136, 4.5, "#17191E") + disc(135, 136, 4.5, "#17191E") + disc(100, 139, 4.5, "#17191E"),
  },
  sofa: {
    face: [50, 40, 100, 45, 10, -40],
    ground: floor(100, 137),
    draw: rect(38, 126, 6, 11, 2, "#6E4C33") + rect(156, 126, 6, 11, 2, "#6E4C33") + rect(36, 40, 128, 62, 13, cloth) + line("M100 44V88", "rgba(0,0,0,.28)", 1.4) + line("M48 41.4H152", "rgba(255,255,255,.35)", 1.4) + rect(42, 86, 58, 26, 8, cloth) + rect(100, 86, 58, 26, 8, cloth) + rect(36, 106, 128, 21, 5, cloth) + rect(18, 66, 30, 61, 12, cloth) + rect(152, 66, 30, 61, 12, cloth) + line("M27 67.4H39M161 67.4H173", "rgba(255,255,255,.4)", 1.4),
  },
  mattress: {
    face: [20, 88, 128, 34, 7, -32],
    ground: floor(98, 129),
    draw: shape("M22 92L58 52H184L148 92Z", "#D3D6DB") + line("M34 80H160M46 67H172M58 91L94 53M94 91L130 53M126 91L162 53", "rgba(60,66,76,.3)", 1.2) + shape("M146 92L184 52V80Q184 84 181 87L148 121Z", "#7E838B") + rect(20, 88, 128, 34, 7, enamel) + line("M22 98H146M22 112H146", "rgba(60,66,76,.35)", 1.4) + rect(34, 101, 20, 8, 1.5, "#4388F5"),
  },
  bicycle: {
    face: [19, 73, 66, 66, 33, -50],
    ground: `<ellipse cx="100" cy="138" rx="98" ry="10" fill="url(#pool)"></ellipse>`,
    draw: wheel(52) + wheel(148) + line("M52 106L78 60L128 56L98 106Z", "#8D9199", 5) + line("M52 106H98M78 60L98 106M148 106L124 40", "#8D9199", 5) + line("M52 105L78 59L128 55", "rgba(255,255,255,.4)", 1.2) + line("M78 60L74 46", "#C9CDD3", 3.4) + rect(60, 41, 28, 6.5, 3, "#22252B") + line("M124 40l-3-8h15q7 2 5 9", "#C9CDD3", 3.4) + disc(98, 106, 8, chrome) + line("M98 106l9 13h7", "#C9CDD3", 3),
  },
  clock: {
    face: [42, 12, 116, 116, 58, -50],
    ground: wall,
    draw: disc(100, 70, 58, chrome) + disc(100, 70, 52, "#EDEDE8") + Array.from({ length: 12 }, (_, i) => turned(i * 30, 100, 70, line(`M100 23v${i % 3 ? 5 : 9}`, "#22252B", i % 3 ? 1.6 : 3))).join("") + line("M100 70L78 52", "#17191E", 5) + line("M100 70L124 40", "#17191E", 3.4) + line("M100 78V34", "#E5484D", 1.3) + disc(100, 70, 4, "#17191E"),
  },
  /** Nothing fits, or nothing is known yet. */
  other: {
    face: [46, 44, 108, 94, 3, -50],
    ground: floor(78),
    draw: shape("M46 46L60 24H140L154 46Z", "#A67C52") + shape("M92 24H108L110 46H90Z", "#D9C39C") + rect(46, 44, 108, 94, 3, card) + rect(90, 44, 20, 26, 0, "#D9C39C") + rect(46, 44, 108, 1.4, 0, "rgba(255,255,255,.35)") + line("M124 122v-12m-4 4l4-4 4 4M138 122v-12m-4 4l4-4 4 4M119 126h24", "rgba(60,38,18,.7)", 1.8),
  },
};

const { fridge, washer, tv, laptop, phone, pump } = BOARD_ART;
export const ART: Record<Kind, ItemArt> = { fridge, washer, tv, laptop, phone, pump, ...ADDED };
