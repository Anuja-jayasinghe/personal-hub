// Generated from the approved Warranties board (C279, C288): drawings, gradients and the film shader. Do not edit by hand.
export const DEFS = "<linearGradient id=\"steel\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#3C4046\"></stop><stop offset=\"0.06\" stop-color=\"#8B9098\"></stop><stop offset=\"0.14\" stop-color=\"#5E636B\"></stop><stop offset=\"0.42\" stop-color=\"#777C84\"></stop><stop offset=\"0.58\" stop-color=\"#A4A9B1\"></stop><stop offset=\"0.66\" stop-color=\"#6D727A\"></stop><stop offset=\"0.92\" stop-color=\"#50545B\"></stop><stop offset=\"0.97\" stop-color=\"#7D828A\"></stop><stop offset=\"1\" stop-color=\"#2E3136\"></stop></linearGradient><linearGradient id=\"enamel\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\".25\"><stop offset=\"0\" stop-color=\"#7E838B\"></stop><stop offset=\"0.12\" stop-color=\"#C3C7CE\"></stop><stop offset=\"0.55\" stop-color=\"#A6AAB2\"></stop><stop offset=\"0.85\" stop-color=\"#8D9199\"></stop><stop offset=\"1\" stop-color=\"#5A5E66\"></stop></linearGradient><linearGradient id=\"alu\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#B9BDC4\"></stop><stop offset=\"0.45\" stop-color=\"#7A7F87\"></stop><stop offset=\"1\" stop-color=\"#3A3E45\"></stop></linearGradient><linearGradient id=\"black\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#30343B\"></stop><stop offset=\"0.5\" stop-color=\"#14161A\"></stop><stop offset=\"1\" stop-color=\"#22252B\"></stop></linearGradient><linearGradient id=\"screen\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#222B3D\"></stop><stop offset=\"0.45\" stop-color=\"#0A0E17\"></stop><stop offset=\"0.46\" stop-color=\"#05070C\"></stop><stop offset=\"1\" stop-color=\"#111827\"></stop></linearGradient><linearGradient id=\"chrome\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#F4F6F9\"></stop><stop offset=\"0.45\" stop-color=\"#8C929B\"></stop><stop offset=\"0.55\" stop-color=\"#565B63\"></stop><stop offset=\"1\" stop-color=\"#B7BCC4\"></stop></linearGradient><radialGradient id=\"drum\" cx=\".4\" cy=\".35\" r=\".75\"><stop offset=\"0\" stop-color=\"#3A4050\"></stop><stop offset=\"0.55\" stop-color=\"#0D1017\"></stop><stop offset=\"1\" stop-color=\"#05060A\"></stop></radialGradient><radialGradient id=\"floor\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"rgba(0,0,0,.9)\"></stop><stop offset=\"0.6\" stop-color=\"rgba(0,0,0,.55)\"></stop><stop offset=\"1\" stop-color=\"rgba(0,0,0,0)\"></stop></radialGradient><radialGradient id=\"pool\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"rgba(150,170,205,.20)\"></stop><stop offset=\"1\" stop-color=\"rgba(150,170,205,0)\"></stop></radialGradient>";

export const ART: Record<string, { draw: string; ground: string; face: number[] }> = {
 "fridge": {
  "draw": "<rect x=\"68\" y=\"8\" width=\"64\" height=\"132\" rx=\"7\" fill=\"url(#steel)\" ></rect><rect x=\"68\" y=\"8\" width=\"64\" height=\"2\" rx=\"1\" fill=\"rgba(255,255,255,.45)\" ></rect><path d=\"M68.5 56H131.5\" fill=\"none\" stroke=\"#1B1E22\" stroke-width=\"2.2\" stroke-linecap=\"round\" ></path><path d=\"M68.5 57.8H131.5\" fill=\"none\" stroke=\"rgba(255,255,255,.28)\" stroke-width=\"0.7\" stroke-linecap=\"round\" ></path><rect x=\"120\" y=\"22\" width=\"4.5\" height=\"26\" rx=\"2.2\" fill=\"url(#chrome)\" ></rect><rect x=\"120\" y=\"66\" width=\"4.5\" height=\"36\" rx=\"2.2\" fill=\"url(#chrome)\" ></rect><path d=\"M125.5 25V47M125.5 69V101\" fill=\"none\" stroke=\"rgba(0,0,0,.35)\" stroke-width=\"1.4\" stroke-linecap=\"round\" ></path><rect x=\"88\" y=\"17\" width=\"18\" height=\"6\" rx=\"1.5\" fill=\"#0B0E14\" ></rect><path d=\"M91 20h5\" fill=\"none\" stroke=\"#6FA8FF\" stroke-width=\"1\" stroke-linecap=\"round\" ></path><rect x=\"74\" y=\"140\" width=\"8\" height=\"4\" rx=\"1\" fill=\"#202328\" ></rect><rect x=\"118\" y=\"140\" width=\"8\" height=\"4\" rx=\"1\" fill=\"#202328\" ></rect>",
  "face": [
   68,
   8,
   64,
   132,
   7,
   -66
  ],
  "ground": "<ellipse cx=\"100\" cy=\"138\" rx=\"71\" ry=\"12\" fill=\"url(#pool)\"></ellipse><ellipse cx=\"100\" cy=\"143\" rx=\"42\" ry=\"4.5\" fill=\"url(#floor)\"></ellipse>"
 },
 "washer": {
  "draw": "<rect x=\"54\" y=\"14\" width=\"92\" height=\"124\" rx=\"8\" fill=\"url(#enamel)\" ></rect><rect x=\"54\" y=\"14\" width=\"92\" height=\"2\" rx=\"1\" fill=\"rgba(255,255,255,.6)\" ></rect><path d=\"M55 40H145\" fill=\"none\" stroke=\"rgba(0,0,0,.35)\" stroke-width=\"1.2\" stroke-linecap=\"round\" ></path><path d=\"M55 41.4H145\" fill=\"none\" stroke=\"rgba(255,255,255,.55)\" stroke-width=\"0.6\" stroke-linecap=\"round\" ></path><rect x=\"62\" y=\"21\" width=\"30\" height=\"12\" rx=\"2\" fill=\"url(#black)\" ></rect><circle cx=\"108\" cy=\"27\" r=\"7\" fill=\"url(#chrome)\" ></circle><path d=\"M108 22v4\" fill=\"none\" stroke=\"#22252B\" stroke-width=\"1.4\" stroke-linecap=\"round\" ></path><rect x=\"122\" y=\"22\" width=\"16\" height=\"9\" rx=\"1.5\" fill=\"#0B0E14\" ></rect><path d=\"M125 26.5h7\" fill=\"none\" stroke=\"#6FA8FF\" stroke-width=\"1.2\" stroke-linecap=\"round\" ></path><circle cx=\"100\" cy=\"88\" r=\"37\" fill=\"url(#chrome)\" ></circle><circle cx=\"100\" cy=\"88\" r=\"31\" fill=\"#2A2E36\" ></circle><circle cx=\"100\" cy=\"88\" r=\"26\" fill=\"url(#drum)\" ></circle><path d=\"M80 78a23 23 0 0 1 24-14\" fill=\"none\" stroke=\"rgba(255,255,255,.45)\" stroke-width=\"2.4\" stroke-linecap=\"round\" ></path><path d=\"M116 104a23 23 0 0 1-10 7\" fill=\"none\" stroke=\"rgba(255,255,255,.22)\" stroke-width=\"1.6\" stroke-linecap=\"round\" ></path><rect x=\"132\" y=\"82\" width=\"6\" height=\"13\" rx=\"2.5\" fill=\"url(#alu)\" ></rect><rect x=\"60\" y=\"138\" width=\"10\" height=\"4\" rx=\"1\" fill=\"#202328\" ></rect><rect x=\"130\" y=\"138\" width=\"10\" height=\"4\" rx=\"1\" fill=\"#202328\" ></rect>",
  "face": [
   54,
   14,
   92,
   124,
   8,
   -40
  ],
  "ground": "<ellipse cx=\"100\" cy=\"138\" rx=\"99\" ry=\"12\" fill=\"url(#pool)\"></ellipse><ellipse cx=\"100\" cy=\"143\" rx=\"58\" ry=\"4.5\" fill=\"url(#floor)\"></ellipse>"
 },
 "tv": {
  "draw": "<rect x=\"22\" y=\"20\" width=\"156\" height=\"96\" rx=\"3\" fill=\"url(#black)\" ></rect><rect x=\"22\" y=\"20\" width=\"156\" height=\"1.4\" rx=\"0.7\" fill=\"rgba(255,255,255,.4)\" ></rect><rect x=\"25\" y=\"23\" width=\"150\" height=\"87\" rx=\"1\" fill=\"url(#screen)\" ></rect><circle cx=\"100\" cy=\"113\" r=\"1\" fill=\"#4388F5\" ></circle><path d=\"M93 116H107L111 130H89Z\" fill=\"url(#alu)\"></path><rect x=\"68\" y=\"129\" width=\"64\" height=\"5\" rx=\"2.5\" fill=\"url(#chrome)\" ></rect>",
  "face": [
   22,
   20,
   156,
   96,
   3,
   -48
  ],
  "ground": "<ellipse cx=\"100\" cy=\"138\" rx=\"105\" ry=\"12\" fill=\"url(#pool)\"></ellipse><ellipse cx=\"100\" cy=\"134\" rx=\"62\" ry=\"4.5\" fill=\"url(#floor)\"></ellipse>"
 },
 "laptop": {
  "draw": "<rect x=\"46\" y=\"32\" width=\"108\" height=\"72\" rx=\"5\" fill=\"url(#alu)\" ></rect><rect x=\"48\" y=\"34\" width=\"104\" height=\"68\" rx=\"3.5\" fill=\"#07080A\" ></rect><rect x=\"51\" y=\"37\" width=\"98\" height=\"62\" rx=\"1.5\" fill=\"url(#screen)\" ></rect><circle cx=\"100\" cy=\"35.6\" r=\"0.8\" fill=\"#4A5160\" ></circle><path d=\"M34 104H166L177 117Q177 120 173 120H27Q23 120 23 117Z\" fill=\"url(#alu)\"></path><path d=\"M36 105H164\" fill=\"none\" stroke=\"rgba(0,0,0,.45)\" stroke-width=\"1.6\" stroke-linecap=\"round\" ></path><path d=\"M84 113H116L119 117H81Z\" fill=\"rgba(0,0,0,.28)\"></path><path d=\"M26 118.4H174\" fill=\"none\" stroke=\"rgba(255,255,255,.35)\" stroke-width=\"0.7\" stroke-linecap=\"round\" ></path>",
  "face": [
   48,
   34,
   104,
   68,
   3.5,
   -52
  ],
  "ground": "<ellipse cx=\"100\" cy=\"138\" rx=\"139\" ry=\"12\" fill=\"url(#pool)\"></ellipse><ellipse cx=\"100\" cy=\"121\" rx=\"82\" ry=\"4.5\" fill=\"url(#floor)\"></ellipse>"
 },
 "phone": {
  "draw": "<rect x=\"73\" y=\"10\" width=\"54\" height=\"132\" rx=\"13\" fill=\"url(#chrome)\" ></rect><rect x=\"75\" y=\"12\" width=\"50\" height=\"128\" rx=\"11.5\" fill=\"#040506\" ></rect><rect x=\"77.5\" y=\"14.5\" width=\"45\" height=\"123\" rx=\"9.5\" fill=\"url(#screen)\" ></rect><rect x=\"90\" y=\"18.5\" width=\"20\" height=\"6\" rx=\"3\" fill=\"#000\" ></rect><circle cx=\"106\" cy=\"21.5\" r=\"1.1\" fill=\"#1B2740\" ></circle><path d=\"M72.4 42v12M72.4 60v12M127.6 52v20\" fill=\"none\" stroke=\"#8C929B\" stroke-width=\"1.4\" stroke-linecap=\"round\" ></path>",
  "face": [
   73,
   10,
   54,
   132,
   13,
   -40
  ],
  "ground": "<ellipse cx=\"100\" cy=\"138\" rx=\"61\" ry=\"12\" fill=\"url(#pool)\"></ellipse><ellipse cx=\"100\" cy=\"143\" rx=\"36\" ry=\"4.5\" fill=\"url(#floor)\"></ellipse>"
 },
 "pump": {
  "draw": "<rect x=\"34\" y=\"118\" width=\"134\" height=\"12\" rx=\"3\" fill=\"url(#black)\" ></rect><rect x=\"34\" y=\"118\" width=\"134\" height=\"1.4\" rx=\"0.7\" fill=\"rgba(255,255,255,.3)\" ></rect><rect x=\"44\" y=\"60\" width=\"78\" height=\"58\" rx=\"12\" fill=\"url(#steel)\" ></rect><path d=\"M56 67V111\" fill=\"none\" stroke=\"rgba(0,0,0,.45)\" stroke-width=\"2.6\" stroke-linecap=\"round\" ></path><path d=\"M58.2 67V111\" fill=\"none\" stroke=\"rgba(255,255,255,.25)\" stroke-width=\"0.8\" stroke-linecap=\"round\" ></path><path d=\"M68 67V111\" fill=\"none\" stroke=\"rgba(0,0,0,.45)\" stroke-width=\"2.6\" stroke-linecap=\"round\" ></path><path d=\"M70.2 67V111\" fill=\"none\" stroke=\"rgba(255,255,255,.25)\" stroke-width=\"0.8\" stroke-linecap=\"round\" ></path><path d=\"M80 67V111\" fill=\"none\" stroke=\"rgba(0,0,0,.45)\" stroke-width=\"2.6\" stroke-linecap=\"round\" ></path><path d=\"M82.2 67V111\" fill=\"none\" stroke=\"rgba(255,255,255,.25)\" stroke-width=\"0.8\" stroke-linecap=\"round\" ></path><path d=\"M92 67V111\" fill=\"none\" stroke=\"rgba(0,0,0,.45)\" stroke-width=\"2.6\" stroke-linecap=\"round\" ></path><path d=\"M94.2 67V111\" fill=\"none\" stroke=\"rgba(255,255,255,.25)\" stroke-width=\"0.8\" stroke-linecap=\"round\" ></path><path d=\"M104 67V111\" fill=\"none\" stroke=\"rgba(0,0,0,.45)\" stroke-width=\"2.6\" stroke-linecap=\"round\" ></path><path d=\"M106.2 67V111\" fill=\"none\" stroke=\"rgba(255,255,255,.25)\" stroke-width=\"0.8\" stroke-linecap=\"round\" ></path><rect x=\"118\" y=\"68\" width=\"40\" height=\"46\" rx=\"9\" fill=\"url(#enamel)\" ></rect><circle cx=\"138\" cy=\"91\" r=\"15\" fill=\"url(#chrome)\" ></circle><circle cx=\"138\" cy=\"91\" r=\"10\" fill=\"#2A2E36\" ></circle><circle cx=\"138\" cy=\"91\" r=\"3.4\" fill=\"url(#chrome)\" ></circle><rect x=\"129\" y=\"38\" width=\"18\" height=\"32\" rx=\"3\" fill=\"url(#steel)\" ></rect><rect x=\"126\" y=\"36\" width=\"24\" height=\"6\" rx=\"2\" fill=\"url(#alu)\" ></rect><rect x=\"157\" y=\"80\" width=\"12\" height=\"22\" rx=\"2\" fill=\"url(#alu)\" ></rect>",
  "face": [
   44,
   60,
   78,
   58,
   12,
   -45
  ],
  "ground": "<ellipse cx=\"100\" cy=\"138\" rx=\"126\" ry=\"12\" fill=\"url(#pool)\"></ellipse><ellipse cx=\"100\" cy=\"130\" rx=\"74\" ry=\"4.5\" fill=\"url(#floor)\"></ellipse>"
 },
 "other": {
  "draw": "<rect x=\"52\" y=\"34\" width=\"96\" height=\"94\" rx=\"9\" fill=\"url(#enamel)\" ></rect><rect x=\"52\" y=\"34\" width=\"96\" height=\"2\" rx=\"1\" fill=\"rgba(255,255,255,.55)\" ></rect><path d=\"M53 56H147\" fill=\"none\" stroke=\"rgba(0,0,0,.35)\" stroke-width=\"1.2\" stroke-linecap=\"round\" ></path><circle cx=\"66\" cy=\"45\" r=\"3.4\" fill=\"url(#chrome)\" ></circle><rect x=\"120\" y=\"42\" width=\"18\" height=\"6\" rx=\"1.5\" fill=\"#0B0E14\" ></rect><rect x=\"62\" y=\"128\" width=\"10\" height=\"4\" rx=\"1\" fill=\"#202328\" ></rect><rect x=\"128\" y=\"128\" width=\"10\" height=\"4\" rx=\"1\" fill=\"#202328\" ></rect>",
  "face": [
   52,
   34,
   96,
   94,
   9,
   -40
  ],
  "ground": "<ellipse cx=\"100\" cy=\"138\" rx=\"102\" ry=\"12\" fill=\"url(#pool)\"></ellipse><ellipse cx=\"100\" cy=\"130\" rx=\"60\" ry=\"4.5\" fill=\"url(#floor)\"></ellipse>"
 }
};
