import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as X from "../../kit/explain.mjs";
import { kitScript, explainScript } from "../../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

const WIDTH = 600;
const HEIGHT = 560;

// The model. One world unit is one millimetre.
const LAYER = 0.2; // mm per layer
const PART_H = 30; // mm, height of the printed block
const LAYERS = Math.round(PART_H / LAYER); // 150
const PER_LAP = 5; // layers one visible lap of the nozzle stands for
const LAPS = LAYERS / PER_LAP; // 30
const LAP_MM = LAYER * PER_LAP; // 1 mm of height per lap
const LAP_S = 1.15; // seconds per visible lap
const PT = (value, digits) => (digits === undefined ? String(value) : value.toFixed(digits)).replace(".", ",");
const NOZZLE_C = 210;
const BED_C = 60;

const PLATE = { x: -104, y: -92, w: 208, d: 200, r: 8 };
const PLATE_H = 10;
const FOOT_H = 5;
const NOZ_Y = 16; // the nozzle only moves along x; this is its fixed y
const BED = { x: -60, y: NOZ_Y - 60, w: 120, d: 120, r: 4 };
const BED_TOP = 17;
const PART = { x: -20, y: NOZ_Y - 20, w: 40, d: 40, r: 4 };
const WALL = 1.2; // perimeter inset
const POST_H = 150;
const POSTS = [-84, 84];
const ROD_Y = 4;
const ROD_TOP = 144;
const NUT_TOP = 55;
const EYELET = [43, -1.5, 156.4];
const INLET_Z = 60.5;
const SPOOL = { o: [0, -10, 190], r: 28, wind: 21 };

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [-90, -14, POST_H + 8], [90, -14, POST_H + 8], [0, -8, SPOOL.o[2] + SPOOL.r + 1], [-28, 12, SPOOL.o[2] + 10]],
  WIDTH,
  HEIGHT,
  { pad: 34, azimuth: 56 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const piece = (id, svg, by = [0, 0, 0]) => X.exPiece(id, svg, { lift: k.axisVector(P, by) });
const APART = { gantry: 20, cooling: 32, extruder: 48, spool: 26, control: 16, drive: 34 };
const seams = (plan, zs, steps) => zs.map((z) => k.sideSeam(plan, z, P, steps)).join("");

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 20))) {
    out.push(S(k.cylinder(x, y, 8, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -PLATE_H + 3, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // The belt that pulls the bed, then the Y motor at the back with its pulley.
  const motor = { x: -9, y: -88, w: 18, d: 17, r: 1.6 };
  const drive = [];
  drive.push(S(k.slabOf(motor, 0, 13, P, 3, 0.6), { tone: "mid", inner: L(seams(motor, [3, 10], 3), { tone: "faint" }) }));
  drive.push(D(k.corners(motor, 2.6).map(([x, y]) => at([x, y, 13])), { size: 0.42 }));
  drive.push(S(k.cylinder(0, -79.5, 3.4, 13, 2.6, P, 20), { tone: "mid" }));
  drive.push(L(k.knurl(0, -79.5, 3.4, 13, 15.6, 14, P), { tone: "lo" }));
  out.push(X.exJoin(L(k.lineOnTop([-2.2, -71], [-2.2, 97], 0.1, P) + k.lineOnTop([2.2, -71], [2.2, 97], 0.1, P), { tone: "lo" })));
  // Two rails the bed rides on, with end stops.
  for (const x of [-38, 32]) {
    const rail = { x, y: -66, w: 6, d: 166, r: 1 };
    out.push(S(k.slabOf(rail, 0, 4, P, 3, 0.4), { tone: "mid" }));
    out.push(D([-58, -20, 20, 60, 92].map((y) => at([x + 3, y, 4])), { size: 0.4, tone: "lo" }));
  }
  for (const x of [-38, 32]) out.push(S(k.slabOf({ x: x - 1, y: -70, w: 8, d: 4, r: 1 }, 0, 7, P, 3, 0.4), { tone: "mid" }));
  return piece("base", out) + piece("ymotor", drive, [0, -8, 20]);
}

function post(x) {
  const out = [];
  const plan = { x: x - 6, y: -14, w: 12, d: 10, r: 1 };
  out.push(S(k.slabOf({ x: x - 9, y: -17, w: 18, d: 16, r: 1.5 }, 0, 3, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf(plan, 3, POST_H - 3, P, 3, 0.4), { tone: "mid", crease: "none" }));
  out.push(L(k.rise([x, -4], 3, POST_H, P), { tone: "faint" }));
  const frame = out.splice(0);
  // Z motor, coupler and lead screw.
  const motor = { x: x - 8, y: -4, w: 16, d: 16, r: 1.6 };
  out.push(S(k.slabOf(motor, 0, 13, P, 3, 0.6), { tone: "mid", inner: L(seams(motor, [3, 10], 3), { tone: "faint" }) }));
  out.push(D(k.corners(motor, 2.4).map(([px, py]) => at([px, py, 13])), { size: 0.42 }));
  out.push(S(k.cylinder(x, ROD_Y, 2.8, 13, 6, P, 20), { tone: "mid" }));
  out.push(L(k.sideArc(x, ROD_Y, 2.8, 16, P, 12), { tone: "lo" }));
  out.push(rod(x));
  return piece("frame", frame) + piece("zdrive", out, [Math.sign(x) * APART.drive, 0, 0]);
}

const rod = (x) => S(k.cylinder(x, ROD_Y, 1.3, 19, ROD_TOP - 19, P, 14), { tone: "mid", crease: "none" });

function bed() {
  const out = [];
  const carriage = { x: -44, y: NOZ_Y - 48, w: 88, d: 96, r: 3 };
  out.push(S(k.slabOf(carriage, 4.4, 3.6, P, 4, 0.4), { tone: "lo" }));
  for (const [x, y] of byDepth(k.corners(BED, 9))) {
    out.push(S(k.cylinder(x, y, 4.2, 8, 5, P, 20), { tone: "mid" }));
    out.push(L(k.knurl(x, y, 4.2, 8, 13, 16, P), { tone: "lo" }));
  }
  out.push(S(k.slabOf(BED, 13, 3, P, 6, 0.8), { tone: "mid" }));
  const sheet = k.insetPlan(BED, 1.6);
  out.push(S(k.slabOf(sheet, 16, BED_TOP - 16, P, 6), { tone: "mid", crease: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(BED, 7), BED_TOP, P, 5), { tone: "faint" }));
  const screws = k.corners(BED, 9);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2, BED_TOP, P, 14)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, BED_TOP])), { size: 0.45 }));
  // Grip tab of the build sheet, on the front edge.
  out.push(S(k.slabOf({ x: -9, y: BED.y + BED.d - 0.6, w: 18, d: 5, r: 1.6 }, 16, 1, P, 4), { tone: "mid", crease: "lo" }));
  return piece("bed", out);
}

function rightSide() {
  const out = [];
  // Control box: a screen, a knob.
  const box = { x: 66, y: 62, w: 30, d: 36, r: 2 };
  out.push(S(k.slabOf(box, 0, 10, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(box, 7.4, P, 4), { tone: "faint" }) }));
  const screen = { x: 70, y: 66, w: 22, d: 15, r: 1 };
  out.push(L(k.planOutline(screen, 10, P, 3), { tone: "lo" }));
  out.push(L([69.5, 73, 76.5].map((y, index) => k.lineOnTop([72.5, y], [[86, 82, 88][index], y], 10, P)).join(""), { tone: "lo", free: true }));
  out.push(S(k.cylinder(81, 89, 4.4, 10, 3.4, P, 24), { tone: "mid" }));
  out.push(L(k.knurl(81, 89, 4.4, 10, 13.4, 22, P), { tone: "lo" }));
  out.push(L(k.lineOnTop([81, 89], [81, 84.6], 13.4, P), { tone: "hi" }));
  out.push(D([at([81, 89, 13.4])], { size: 0.5, tone: "hi" }));
  const control = out.splice(0);
  // Front idler of the bed belt.
  out.push(S(k.slabOf({ x: -6, y: 95.5, w: 12, d: 7, r: 1.2 }, 0, 6.5, P, 3, 0.4), { tone: "mid" }));
  out.push(D([at([0, 99, 6.5])], { size: 0.45 }));
  // Ruler strip along the front edge.
  const strip = { x: -60, y: PLATE.y + PLATE.d - 14, w: 120, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  return post(POSTS[1]) + piece("base", out) + piece("control", control, [0, 0, APART.control]);
}

function head() {
  const out = [];
  const plate = { x: -15, y: 8, w: 30, d: 3, r: 1 };
  out.push(S(k.slabOf(plate, 35, 22, P, 3, 0.4), { tone: "mid" }));
  const carriage = out.splice(0);
  out.push(S(k.cylinder(0, NOZ_Y, 0.9, 18, 2.2, P, 12), { tone: "hi", lit: true, crease: "none" }));
  out.push(S(k.cylinder(0, NOZ_Y, 2.2, 20.2, 1.8, P, 14), { tone: "hi", lit: true }));
  const block = { x: -6, y: NOZ_Y - 4.5, w: 12, d: 9, r: 0.8 };
  out.push(S(k.slabOf(block, 22, 5.4, P, 3, 0.4), { tone: "hi" }));
  out.push(D([at([6, NOZ_Y + 1.5, 24.7])], { size: 0.5, tone: "hi" }));
  out.push(S(k.cylinder(0, NOZ_Y, 1.5, 27.4, 2.6, P, 12), { tone: "mid", crease: "none" }));
  const hotend = out.splice(0);
  const sink = { x: -7, y: 11, w: 14, d: 12, r: 1.2 };
  out.push(S(k.slabOf(sink, 30, 14, P, 3, 0.4), { tone: "mid", inner: L(seams(sink, [32, 34, 36, 38, 40, 42], 3), { tone: "lo" }) }));
  const fan = { x: -7.5, y: 23, w: 15, d: 4, r: 1.2 };
  out.push(S(k.slabOf(fan, 29.5, 15, P, 3, 0.4), { tone: "mid" }));
  out.push(L(k.sideRing([0, 27, 37], 5.6, "y", P, 28) + k.sideRing([0, 27, 37], 1.6, "y", P, 12), { tone: "lo" }));
  out.push(D([[-5.6, 31.4], [5.6, 31.4], [-5.6, 42.6], [5.6, 42.6]].map(([x, z]) => at([x, 27, z])), { size: 0.4, tone: "lo" }));
  const cooling = out.splice(0);
  const body = { x: -9.5, y: 10.6, w: 19, d: 14, r: 1.6 };
  out.push(S(k.slabOf(body, 44, 14, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(body, 51, P, 4), { tone: "faint" }) }));
  out.push(S(k.cylinder(0, NOZ_Y, 2.1, 58, INLET_Z - 58, P, 14), { tone: "mid" }));
  out.push(S(k.cylinder(5.4, 21, 2.7, 58, 3, P, 16), { tone: "mid" }));
  out.push(L(k.knurl(5.4, 21, 2.7, 58, 61, 14, P), { tone: "lo" }));
  out.push(D([at([-6.5, 13, 58]), at([-6.5, 22, 58])], { size: 0.42 }));
  return piece("carriage", carriage, [0, 0, APART.gantry]) + piece("hotend", hotend, [0, 0, APART.gantry]) + piece("cooling", cooling, [0, 0, APART.cooling]) + piece("extruder", out, [0, 0, APART.extruder]);
}

function gantry() {
  const out = [];
  for (const x of POSTS) {
    const plate = { x: x - 9, y: -4, w: 18, d: 4, r: 1 };
    out.push(S(k.slabOf(plate, 33, 26, P, 3, 0.4), { tone: "mid" }));
  }
  const beam = { x: -93, y: 0, w: 186, d: 8, r: 1 };
  out.push(S(k.slabOf(beam, 40, 12, P, 3, 0.5), { tone: "mid", inner: L(seams(beam, [43, 49], 3), { tone: "faint" }) }));
  for (const x of POSTS) {
    out.push(S(k.cylinder(x, ROD_Y, 3.3, 52, NUT_TOP - 52, P, 18), { tone: "mid" }));
    out.push(L(k.ring(x, ROD_Y, 1.7, NUT_TOP, P, 12), { tone: "lo" }));
  }
  // The belt that pulls the head: two runs on the beam's front face.
  out.push(X.exJoin(L(k.segment([-66, 8.1, 44.6], [68, 8.1, 44.6], P) + k.segment([-66, 8.1, 47.6], [68, 8.1, 47.6], P), { tone: "lo" })));
  const beam0 = out.splice(0);
  const motor = { x: -78, y: 8, w: 16, d: 15, r: 1.6 };
  out.push(S(k.slabOf(motor, 38, 16, P, 3, 0.6), { tone: "mid", inner: L(seams(motor, [41, 51], 3), { tone: "faint" }) }));
  out.push(D(k.corners(motor, 2.4).map(([x, y]) => at([x, y, 54])), { size: 0.42 }));
  out.push(L(k.sideRing([-62, 15.5, 46], 3.2, "x", P, 18) + k.sideRing([-62, 15.5, 46], 1, "x", P, 10), { tone: "lo" }));
  const xmotor = out.splice(0);
  const idler = { x: 64, y: 8, w: 9, d: 7, r: 1.2 };
  out.push(S(k.slabOf(idler, 41, 10, P, 3, 0.4), { tone: "mid" }));
  out.push(D([at([68.5, 11.5, 51])], { size: 0.45 }));
  const up = [0, 0, APART.gantry];
  return piece("gantry", beam0, up) + piece("xmotor", xmotor, [-22, 0, APART.gantry]) + piece("gantry", out, up) + `<g data-part="head" transform="${k.translateAlong(P, [0, 0, 0])}">${head()}</g>`;
}

function top() {
  const out = [];
  for (const x of POSTS) {
    out.push(S(k.slabOf({ x: x - 5.5, y: -4, w: 11, d: 12, r: 1.2 }, ROD_TOP - 1, 7, P, 3, 0.4), { tone: "mid" }));
    out.push(D([at([x, ROD_Y, ROD_TOP + 6])], { size: 0.5 }));
  }
  const bar = { x: -90, y: -14, w: 180, d: 10, r: 1 };
  out.push(S(k.slabOf(bar, POST_H, 8, P, 3, 0.5), { tone: "mid", inner: L(k.sideSeam(bar, POST_H + 4, P, 3), { tone: "faint" }) }));
  out.push(D([-84, 84].flatMap((x) => [at([x - 3, -9, POST_H + 8]), at([x + 3, -9, POST_H + 8])]), { size: 0.45 }));
  // Filament guide on the bar's front face.
  out.push(S(k.slabOf({ x: 40, y: -4, w: 6, d: 5, r: 1.2 }, 152.4, 4, P, 3, 0.3), { tone: "mid" }));
  // Spool on its bracket.
  out.push(S(k.slabOf({ x: -5, y: -14, w: 10, d: 4, r: 1 }, POST_H + 8, 40, P, 3, 0.4), { tone: "mid" }));
  const frame = out.splice(0);
  const F = G.frameAlong(SPOOL.o, [0, 1, 0]);
  const flange = (s0, s1) => S(G.disc(s0, s1, SPOOL.r, F, P), { tone: "mid" });
  out.push(flange(1, 3));
  const wind = [5, 7, 9, 11, 13, 15, 17, 19].map((s) => G.arcOf(F, s, SPOOL.wind, P)).join("");
  out.push(S(G.disc(3, 21, SPOOL.wind, F, P), { tone: "hi", inner: L(wind, { tone: "faint" }) }));
  // The filament leaves the winding on a tangent and runs to the guide.
  const [ex, , ez] = EYELET;
  const dx = ex - SPOOL.o[0];
  const dz = ez - SPOOL.o[2];
  const reach = Math.hypot(dx, dz);
  const turn = Math.atan2(dz, dx) + Math.acos(SPOOL.wind / reach);
  const leave = [SPOOL.o[0] + SPOOL.wind * Math.cos(turn), 3, SPOOL.o[2] + SPOOL.wind * Math.sin(turn)];
  out.push(X.exJoin(L(k.segment(leave, EYELET, P), { tone: "hi" })));
  out.push(flange(21, 23));
  out.push(L(G.circleOf(F, 23, 19, P, 72) + G.circleOf(F, 23, 9, P, 48), { tone: "lo" }));
  out.push(D(G.dotsOf(F, 23, 14, 6, P, { all: true }), { size: 0.7, tone: "lo" }));
  out.push(S(G.disc(23, 26.5, 3.6, F, P), { tone: "mid" }));
  return piece("frame", frame) + piece("spool", out, [0, 0, APART.spool]) + piece("frame", D([at(EYELET)], { size: 1.1, tone: "hi" }));
}

const clipRod = (x, index) => `<clipPath id="rod-${index}"><rect data-part="rod-clip" data-x="${x}" x="0" y="0" width="${WIDTH}" height="${at([x, ROD_Y, NUT_TOP])[1].toFixed(1)}"/></clipPath><g clip-path="url(#rod-${index})">${piece("zdrive", rod(x), [Math.sign(x) * APART.drive, 0, 0])}</g>`;

const PIECES = [
  { id: "spool", name: "Carretel", role: "guarda o filamento de plástico (PLA de 1,75 mm), a matéria-prima da peça" },
  { id: "extruder", name: "Extrusora", role: "engrenagens puxam o filamento do carretel e o empurram para baixo, na medida certa" },
  { id: "cooling", name: "Dissipador e ventoinha", role: "mantêm frio o trecho de cima, para o plástico só derreter no bico" },
  { id: "hotend", name: "Bloco aquecedor e bico", role: `derrete o plástico a cerca de ${NOZZLE_C} °C e o deposita por um furo de 0,4 mm` },
  { id: "carriage", name: "Carro", role: "desliza na viga levando o cabeçote para os lados" },
  { id: "xmotor", name: "Motor do eixo X", role: "puxa o carro para a esquerda e a direita por uma correia" },
  { id: "gantry", name: "Viga do eixo X", role: `sustenta o cabeçote e sobe ${PT(LAYER)} mm a cada camada` },
  { id: "zdrive", name: "Motores e fusos do eixo Z", role: "giram os fusos roscados que erguem a viga, um de cada lado" },
  { id: "bed", name: "Mesa aquecida", role: `fica a ${BED_C} °C para a primeira camada grudar, e anda para a frente e para trás` },
  { id: "ymotor", name: "Motor do eixo Y", role: "puxa a mesa para a frente e para trás por uma correia" },
  { id: "part", name: "Peça", role: `cresce de baixo para cima: ${LAYERS} camadas de ${PT(LAYER)} mm somam ${PART_H} mm` },
  { id: "control", name: "Painel de controle", role: "lê o arquivo fatiado (G-code) e comanda motores e temperaturas" },
  { id: "frame", name: "Pórtico", role: "colunas e travessa que mantêm tudo alinhado e seguram o carretel" },
  { id: "base", name: "Base e trilhos", role: "apoia a máquina; os trilhos guiam a mesa" },
];
const STEPS = [
  { title: "O filamento entra", text: "A extrusora puxa o fio de plástico do carretel e o empurra para dentro do cabeçote.", pieces: ["spool", "extruder"] },
  { title: "O plástico derrete", text: `O bloco aquecedor leva o plástico a cerca de ${NOZZLE_C} °C. O dissipador e a ventoinha mantêm frio o trecho de cima, para ele só amolecer junto ao bico.`, pieces: ["hotend", "cooling"] },
  { title: "O bico desenha a camada", text: "O cabeçote só anda para os lados (eixo X) e a mesa só anda para a frente e para trás (eixo Y). Juntos, os dois movimentos traçam o contorno e o miolo da camada.", pieces: ["carriage", "xmotor", "bed", "ymotor"] },
  { title: "A camada gruda", text: `A mesa a ${BED_C} °C segura a primeira camada; cada cordão novo se funde ao de baixo enquanto ainda está quente.`, pieces: ["bed", "part"] },
  { title: "A viga sobe um degrau", text: `Os fusos giram e erguem a viga ${PT(LAYER)} mm. O ciclo se repete ${LAYERS} vezes até a peça chegar a ${PART_H} mm.`, pieces: ["zdrive", "gantry", "part"] },
  { title: "Quem manda em tudo", text: "O painel lê o G-code, a lista de movimentos gerada pelo fatiador a partir do modelo 3D, e comanda motores e temperaturas.", pieces: ["control"] },
];

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Uma impressora 3D de filamento sobre uma base. O carretel no alto alimenta o filamento até o cabeçote, que derrete o plástico e o deposita por um bico. O cabeçote corre para os lados numa viga, a mesa aquecida corre para a frente e para trás, e a viga sobe um pouco a cada camada, de modo que a peça cresce de baixo para cima.",
  body: [
    base(),
    post(POSTS[0]),
    `<g data-part="bed" transform="${k.translateAlong(P, [0, 0, 0])}">${bed()}${piece("part", `<g data-part="part"></g><path data-part="bead" class="iso-line" data-tone="lit" d="" style="stroke-width:1.2"/>`)}</g>`,
    rightSide(),
    `<g data-part="gantry" transform="${k.translateAlong(P, [0, 0, 0])}">${gantry()}</g>`,
    POSTS.map(clipRod).join(""),
    top(),
    `<g data-part="feed" data-ex-fade></g>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const PART = ${JSON.stringify(PART)}, BED_TOP = ${BED_TOP}, NOZ_Y = ${NOZ_Y}, WALL = ${WALL};
const LAPS = ${LAPS}, PER_LAP = ${PER_LAP}, LAYER = ${LAYER}, LAYERS = ${LAYERS}, LAP_MM = ${LAP_MM}, LAP_S = ${LAP_S};
const EYELET = ${JSON.stringify(EYELET)}, INLET_Z = ${INLET_Z}, ROD_Y = ${ROD_Y}, NUT_TOP = ${NUT_TOP};
const PIECES = ${JSON.stringify(PIECES)}, STEPS = ${JSON.stringify(STEPS)};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const part = (name) => svg.querySelector('[data-part="' + name + '"]');
const bedEl = part("bed"), partEl = part("part"), beadEl = part("bead"), gantryEl = part("gantry"), headEl = part("head"), feedEl = part("feed");
const clips = [...svg.querySelectorAll('[data-part="rod-clip"]')];
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
// The nozzle's path over the part: the outer wall, as a closed loop.
const WALL_PLAN = insetPlan(PART, WALL);
const loop = ringOf(WALL_PLAN, 6);
loop.push(loop[0]);
const along = [0];
for (let i = 1; i < loop.length; i++) along.push(along[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
const TOTAL = along[along.length - 1];
function walk(share) {
  const want = clamp(share, 0, 1) * TOTAL;
  let i = 1;
  while (i < along.length - 1 && along[i] < want) i++;
  const t = (want - along[i - 1]) / (along[i] - along[i - 1] || 1);
  const tip = [loop[i - 1][0] + (loop[i][0] - loop[i - 1][0]) * t, loop[i - 1][1] + (loop[i][1] - loop[i - 1][1]) * t];
  return { tip, laid: [...loop.slice(0, i), tip] };
}
const HOME = loop[0];
let done = 0, lap = 0, height = 0, lift = 0, x = 0, y = 0, drawn = -1;
let touring = true, visible = false, frame = 0, last = 0, rest = 0, idleTimer = 0, wanted = 0;
const EX = exMount({ pieces: PIECES, steps: STEPS, onFrame: () => { if (!frame) draw(); } });
x = HOME[0];
function drawPart() {
  const key = Math.round(height * 20);
  if (key === drawn) return;
  drawn = key;
  if (height < 0.05) { partEl.innerHTML = lineSvg(planOutline(WALL_PLAN, BED_TOP, P, 6), { tone: "faint" }); return; }
  const zs = [];
  for (let z = 5; z < height - 0.4; z += 5) zs.push(BED_TOP + z);
  const inner = lineSvg(zs.map((z) => sideSeam(PART, z, P, 6)).join(""), { tone: "faint" });
  partEl.innerHTML = solidSvg(slabOf(PART, BED_TOP, height, P, 6, 0.5), { tone: "hi", crease: "lo", inner }) + lineSvg(planOutline(WALL_PLAN, BED_TOP + height, P, 6), { tone: "lo" });
}
function draw() {
  const finished = done >= LAPS;
  const path = walk(finished ? 0 : lap);
  drawPart();
  bedEl.setAttribute("transform", translateAlong(P, [0, y, 0]));
  gantryEl.setAttribute("transform", translateAlong(P, [0, 0, height + lift]));
  headEl.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  beadEl.setAttribute("d", finished || path.laid.length < 2 ? "" : onTop(path.laid.map(([px, py]) => [px, py]), BED_TOP + height + 0.4, P));
  const apart = EX.offsetOf("gantry")[1];
  for (const clip of clips) clip.setAttribute("height", (iso([Number(clip.dataset.x), ROD_Y, NUT_TOP + height + lift], P)[1] + apart).toFixed(1));
  feedEl.innerHTML = wireSvg(iso(EYELET, P), iso([x, NOZ_Y, INLET_Z + height + lift], P), { tone: "hi", ends: "to", size: 1 });
  const layer = finished ? LAYERS : Math.min(LAYERS, done * PER_LAP + Math.floor(lap * PER_LAP) + 1);
  const text = finished ? "pronta · " + LAYERS + " camadas · " + (LAYERS * LAYER).toFixed(1).replace(".", ",") + " mm" : "camada " + layer + " de " + LAYERS + " · z " + (layer * LAYER).toFixed(1).replace(".", ",") + " mm";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(layer));
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (!touring) {
    const to = Math.round(wanted);
    if (to !== done) { done = to; lap = 0; }
  }
  const finished = done >= LAPS;
  if (!finished && !calm) {
    lap += dt / LAP_S;
    if (lap >= 1) { if (touring) { done += 1; lap = done >= LAPS ? 0 : lap - 1; } else lap -= 1; }
  }
  if (finished && touring) { rest += dt; if (rest > 3.2) { rest = 0; done = 0; lap = 0; } } else rest = 0;
  const ease = (value, target, seconds) => (calm ? target : value + (target - value) * (1 - Math.exp(-dt / seconds)));
  const now2 = done >= LAPS;
  const spot = walk(now2 ? 0 : lap).tip;
  height = ease(height, Math.min(done, LAPS) * LAP_MM, 0.09);
  lift = ease(lift, now2 ? 9 : 0, 0.25);
  x = ease(x, now2 ? -19 : spot[0], now2 ? 0.3 : 0.045);
  y = ease(y, now2 ? 19 : -(spot[1] - NOZ_Y), now2 ? 0.3 : 0.045);
  draw();
  frame = visible && !calm ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (laps) => {
  touring = false;
  wanted = clamp(laps, 0, LAPS);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; run(); }, 3600);
  run();
};
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) { touring = false; done = wanted = LAPS / 2; lap = 0.62; }
stage.addEventListener("keydown", (event) => {
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = done + 1;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = done - 1;
  if (event.key === "Home") to = 0;
  if (event.key === "End") to = LAPS;
  if (to === null) return;
  event.preventDefault();
  steer(to);
});
if (still.matches) { height = done * LAP_MM; const spot = walk(lap).tip; x = spot[0]; y = -(spot[1] - NOZ_Y); }
draw();
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Impressora 3D de filamento",
  hint: "Passe o mouse sobre uma peça",
  readout: `camada 1 de ${LAYERS} · z ${PT(LAYER, 1)} mm`,
  keys: [
    { mark: "lit", label: "Bico e o cordão de plástico recém-depositado" },
    { mark: "raised", label: `A peça: ${PART.w} × ${PART.d} × ${PART_H} mm, ${LAYERS} camadas de ${PT(LAYER)} mm` },
  ],
  caption: `Uma impressora 3D de filamento (FDM). O filamento desce do carretel até o cabeçote, que o derrete a cerca de ${NOZZLE_C} °C e o deposita pelo bico sobre a mesa aquecida a ${BED_C} °C. O cabeçote só anda para os lados, a mesa só anda para a frente e para trás, e a viga sobe ${PT(LAYER)} mm a cada camada. A animação é acelerada: cada volta do bico vale ${PER_LAP} camadas.`,
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Impressora 3D: as setas avançam e recuam a impressão" aria-valuemin="1" aria-valuemax="${LAYERS}" aria-valuenow="1">${svg}</div>`,
});

const panel = X.exPanel({ pieces: PIECES, steps: STEPS, words: { apart: "Desmontar", together: "Montar", names: "Nomes das peças", parts: "Peças", steps: "Como funciona" } });
const name = theme === "light" ? "printer-3d-light.html" : "printer-3d.html";
writeFileSync(join(HERE, name), X.exStyle(k.pageHtml({ title: "Impressora 3D de filamento", theme, body: body + panel, script: kitScript() + explainScript() + live })));
console.log("wrote", name);
