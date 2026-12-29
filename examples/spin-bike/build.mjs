import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as X from "../../kit/explain.mjs";
import { kitScript, explainScript } from "../../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const PT = (value, digits = 0) => value.toFixed(digits).replace(".", ",");

const WIDTH = 600;
const HEIGHT = 520;

// The model. One world unit is about 5.5 mm.
const BIG = 15; // crank pulley radius
const SMALL = 5; // flywheel pulley radius
const RATIO = BIG / SMALL; // 3 turns of the flywheel per turn of the pedals
const LOADS = 8;
const cadenceAt = (load) => 110 - 8 * (load - 1); // rpm, for a rider who keeps the same effort
const CRANK = 28;

const FLY = [-57, 38]; // flywheel axle (x, z)
const FLY_R = 30;
const BB = [40, 38]; // crank axle
const HEAD = [-48, 92];
const SEAT = [66, 104];
const KNOB_X = -30;

const P = k.fitProjection(
  [[-90, -46, 0], [104, 46, 0], [104, -46, 0], [-90, 46, 0], [-80, -30, 150], [-80, 30, 150], [96, 0, 136], [-88, 0, 70]],
  WIDTH,
  HEIGHT,
  { pad: 40, azimuth: 66, elevation: 26 },
);
const F = G.frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]); // polygons in (x, z), extruded along y
const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const piece = (id, svg, by = [0, 0, 0], material) => X.exPiece(id, svg, { lift: k.axisVector(P, by), material });
const M = X.exMat;
const bar = ([x0, z0], [x1, z1], width) => {
  const length = Math.hypot(x1 - x0, z1 - z0);
  const nx = (-(z1 - z0) / length) * (width / 2);
  const nz = ((x1 - x0) / length) * (width / 2);
  return [[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]];
};
const prism = (polygon, y0, y1, style = { tone: "mid" }) => S(G.prismOf(F, polygon, y0, y1, P), style);
const axle = (x, z) => G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: -84, y: -40, w: 186, d: 80, r: 10 }, 0, 1, P)}"/>`];
  const rail = { x: -70, y: -5, w: 166, d: 10, r: 1 };
  for (const x of [-76, 89]) {
    const plan = { x, y: -45, w: 12, d: 90, r: 2 };
    for (const y of [-45, 38]) out.push(M("rubber", S(k.slabOf({ x: x - 1, y, w: 14, d: 7, r: 2.4 }, 0, 6.6, P, 4), { tone: "lo" })));
    out.push(S(k.slabOf(k.insetPlan(plan, 0.6), 0.6, 5.4, P, 4, 0.5), { tone: "mid" }));
    out.push(D([-30, 30].map((y) => at([x + 6, y, 6])), { size: 0.5 }));
    if (x < 0) {
      out.push(S(k.slabOf(rail, 2, 6, P, 3, 0.4), { tone: "mid" }));
      // Transport wheels at the front, to tip the bike and roll it.
      for (const y of [-40, 37]) out.push(M("rubber", S(G.disc(y, y + 3, 4.2, G.frameOf([-80, 0, 4.4], [0, 1, 0], [1, 0, 0], [0, 0, 1]), P), { tone: "lo" })));
    }
  }
  return out.join("");
}

const fork = (side) => {
  const y = side < 0 ? [-13, -9] : [9, 13];
  const out = [prism(bar([-62, 5], HEAD, 8), y[0], y[1])];
  if (side > 0) {
    const A = axle(FLY[0] - 0.2, FLY[1]);
    out.push(S(G.disc(13, 15, 3.2, A, P), { tone: "mid" }));
    out.push(D([at([FLY[0] - 0.2, 15, FLY[1]])], { size: 0.5 }));
  }
  return out.join("");
};

function frame() {
  const out = [];
  const foot = [94, 7];
  const down0 = [-44, 88];
  out.push(prism(bar(down0, foot, 11), -5, 5));
  out.push(prism(bar(BB, SEAT, 11), -5, 5));
  const top0 = along(down0, foot, 44 / 138);
  out.push(prism(bar([top0[0], 62], [50, 62], 8), -4, 4));
  out.push(prism(bar([HEAD[0], 82], [HEAD[0], 116], 11), -5.5, 5.5));
  // Crank shell, clamp collars and their knobs.
  out.push(S(G.disc(-7, 7, 6.5, axle(BB[0], BB[1]), P), { tone: "mid" }));
  const collar = (x, z, tilt) => {
    out.push(prism(bar([x - tilt * 3, z - 3], [x + tilt * 3, z + 3], 13.5), -6.6, 6.6));
    const A = G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
    out.push(S(G.disc(6.6, 9, 1.6, A, P), { tone: "mid" }));
    out.push(`<g data-material="abs">` + S(G.disc(9, 13, 4, A, P), { tone: "mid", inner: L(G.ribsOf(A, 9, 13, 4, 16, P).map?.((rib) => rib.d ?? rib).join("") ?? G.ribsOf(A, 9, 13, 4, 16, P), { tone: "lo" }) }) + `</g>`);
  };
  collar(HEAD[0], 112, 0);
  collar(along(BB, SEAT, 0.9)[0], along(BB, SEAT, 0.9)[1], 0.36);
  return out.join("");
}

function flywheel() {
  const A = axle(FLY[0], FLY[1]);
  const out = [];
  out.push(S(G.disc(-4, 4, FLY_R, A, P), { tone: "hi", inner: L(G.arcOf(A, -1.5, FLY_R, P) + G.arcOf(A, 1.5, FLY_R, P), { tone: "faint" }) }));
  out.push(L(G.circleOf(A, 4, FLY_R - 3.2, P, 96) + G.circleOf(A, 4, 9, P, 48), { tone: "lo" }));
  out.push(`<g data-part="spin"></g>`);
  out.push(S(G.disc(4, 5, 6.5, A, P), { tone: "mid" }));
  return out.join("");
}

function drive() {
  const out = [];
  const A = axle(FLY[0], FLY[1]);
  const B = axle(BB[0], BB[1]);
  out.push(S(G.disc(5, 8, SMALL, A, P), { tone: "mid" }));
  // Belt: two tangent runs between the pulleys, and the wraps round them.
  const y = 6.5;
  const tilt = Math.asin((BIG - SMALL) / (BB[0] - FLY[0]));
  const runs = [1, -1].map((side) => {
    const n = [-Math.sin(tilt), side * Math.cos(tilt)];
    return k.segment([FLY[0] + n[0] * SMALL, y, FLY[1] + n[1] * SMALL], [BB[0] + n[0] * BIG, y, BB[1] + n[1] * BIG], P);
  });
  out.push(S(G.disc(5, 8, BIG, B, P), { tone: "mid" }));
  out.push(L(G.circleOf(B, 8, BIG - 2.6, P, 64) + G.circleOf(B, 8, 5, P, 32), { tone: "lo" }));
  out.push(D(G.dotsOf(B, 8, 9, 5, P, { all: true }), { size: 0.6, tone: "lo" }));
  out.push(L(runs.join(""), { tone: "mid" }) + L(runs.join(""), { tone: "hi", flow: true }));
  return out.join("");
}

function brake() {
  const out = [];
  const rim = FLY[1] + Math.sqrt(FLY_R ** 2 - (KNOB_X - FLY[0]) ** 2);
  const tube = 88 - ((KNOB_X + 44) / 138) * 81;
  out.push(M("felt", prism(bar([KNOB_X - 5, rim + 2.4], [KNOB_X + 5, rim - 2.6], 5), -4, 4, { tone: "hi" })));
  out.push(S(k.cylinder(KNOB_X, 0, 1.5, rim + 2, tube - rim - 6, P, 12), { tone: "mid", crease: "none" }));
  return { low: out.join(""), tube };
}

function brakeTop(tube) {
  const out = [];
  out.push(S(k.cylinder(KNOB_X, 0, 2.6, tube + 5, 3, P, 14), { tone: "mid" }));
  out.push(S(k.cylinder(KNOB_X, 0, 1.5, tube + 8, 9, P, 12), { tone: "mid", crease: "none" }));
  out.push(`<g data-material="abs" style="--ex-hue:#c8372f;--ex-m0:74%;--ex-m1:66%;--ex-m2:70%;--ex-m3:78%;--ex-m4:84%;--ex-m5:90%">` + S(k.cylinder(KNOB_X, 0, 5.2, tube + 17, 5.5, P, 28, 0.5), { tone: "hi" }) + `</g>`);
  out.push(L(k.knurl(KNOB_X, 0, 5.2, tube + 17, tube + 22.5, 26, P), { tone: "lo" }));
  out.push(`<path data-part="pointer" class="iso-line" data-tone="lit" data-free="start" d="" style="stroke-width:1.1"/>`);
  return out.join("");
}

function handlebar() {
  const out = [];
  out.push(prism(bar([HEAD[0], 112], [HEAD[0], 138], 7), -3.5, 3.5));
  for (const y of [-28, 23]) out.push(S(k.slabOf({ x: -84, y, w: 40, d: 5, r: 2.4 }, 138.4, 4.2, P, 5, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf({ x: -53, y: -28, w: 9, d: 56, r: 2.4 }, 138, 5, P, 5, 0.5), { tone: "mid" }));
  for (const y of [-28.6, 22.4]) {
    const grip = { x: -86, y, w: 22, d: 6.2, r: 3 };
    out.push(M("rubber", S(k.slabOf(grip, 138, 5, P, 5), { tone: "lo", inner: L([140, 141.4].map((z) => k.sideSeam(grip, z, P, 5)).join(""), { tone: "faint" }) })));
  }
  return out.join("");
}

function consoleBox() {
  const out = [];
  const box = { x: -62, y: -11, w: 13, d: 22, r: 1.6 };
  out.push(S(k.cylinder(-51, 0, 1.6, 143, 4, P, 10), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf(box, 147, 4, P, 4, 0.5), { tone: "mid" }));
  out.push(L(k.planOutline({ x: -60, y: -8.5, w: 7, d: 17, r: 0.8 }, 151, P, 3), { tone: "lo" }));
  out.push(L(k.lineOnTop([-58.4, -6], [-58.4, 3], 151, P) + k.lineOnTop([-56, -6], [-56, 0], 151, P), { tone: "lo", free: true }));
  out.push(D([[-51.2, -6], [-51.2, 0], [-51.2, 6]].map(([x, y]) => at([x, y, 151])), { size: 0.55 }));
  return out.join("");
}

function saddle() {
  const out = [];
  const top = along(BB, SEAT, 1.3);
  out.push(prism(bar(along(BB, SEAT, 0.9), top, 7), -3.5, 3.5));
  out.push(S(k.slabOf({ x: top[0] - 12, y: -4.5, w: 26, d: 9, r: 1.2 }, top[1] - 1, 4, P, 3, 0.4), { tone: "mid" }));
  out.push(D([at([top[0] - 8, 0, top[1] + 3]), at([top[0] + 10, 0, top[1] + 3])], { size: 0.5 }));
  const cx = top[0] + 2;
  const ring = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const c = Math.cos(t);
    const wide = c > 0 ? 11 : 11 - 7 * Math.min(1, -c) ** 0.8;
    ring.push([cx + (c > 0 ? 13 : 22) * c, wide * Math.sin(t)]);
  }
  out.push(M("pu", S(k.extrude(ring, top[1] + 3, 5.5, P, { bevel: 1.2 }), { tone: "hi", inner: L(k.ringSeam(ring, top[1] + 5, P), { tone: "faint" }) })));
  out.push(L(k.onTop([[cx - 16, 0], [cx + 6, 0]], top[1] + 8.5, P), { tone: "faint", free: true }));
  return out.join("");
}

const MATERIALS = [
  { id: "steel", name: "Aço carbono", hue: "#7c8793", depth: 46, contrast: 1.25, why: "barato, soldável e rígido: aguenta o peso do ciclista em pé nos pedais sem flexionar", facts: ["densidade ≈ 7,85 g/cm³"] },
  { id: "cast-iron", name: "Ferro fundido", hue: "#40454d", depth: 64, contrast: 1.1, why: "denso e fácil de fundir em disco: concentra massa no aro, que é o que dá inércia", facts: ["densidade ≈ 7,2 g/cm³ (6,6 a 7,4 conforme a liga)"] },
  { id: "aluminium", name: "Alumínio", hue: "#c6d0da", depth: 58, contrast: 1.4, why: "leve nas peças que giram e não enferruja com suor", facts: ["densidade ≈ 2,70 g/cm³, cerca de um terço da do aço"] },
  { id: "abs", name: "Plástico ABS", hue: "#2d3138", depth: 80, contrast: 0.6, why: "moldável, isolante e agradável ao toque: serve para caixas e manípulos", facts: ["densidade ≈ 1,04 g/cm³ (1,02 a 1,21 conforme o tipo)"] },
  { id: "rubber", name: "Borracha", hue: "#24282e", depth: 84, contrast: 0.5, why: "aderente e elástica: não escorrega no piso nem nas mãos, e transmite força sem patinar na correia" },
  { id: "felt", name: "Feltro de lã", hue: "#bca988", depth: 66, contrast: 0.8, why: "atrito suave e constante contra o metal, sem riscar o aro; gasta e é trocado" },
  { id: "pu", name: "Espuma de poliuretano com capa vinílica", hue: "#1f2226", depth: 86, contrast: 0.5, why: "amortece o apoio e a capa se limpa com um pano" },
];
const MATERIAL_NOTE = "Materiais típicos deste tipo de bicicleta; o fabricante da sua pode usar outros. Densidades tiradas de tabelas de referência de engenharia (AIMS Industrial, MachineMfg, SpecialChem). Onde não há número é porque o valor varia demais com o composto para citar um só.";
const PIECES = [
  { id: "pedals", name: "Pedais e pedivelas", role: "recebem a força das pernas e fazem girar o eixo central", material: "steel", why: "pedivelas de aço forjado; o corpo do pedal é de alumínio" },
  { id: "drive", name: "Polias e correia", role: `levam o giro do eixo central ao volante, multiplicando por ${RATIO}`, material: "aluminium", why: "polias de alumínio; a correia é de borracha reforçada" },
  { id: "flywheel", name: "Volante de inércia", role: "disco pesado que guarda o embalo e deixa a pedalada contínua", material: "cast-iron", why: "quanto mais massa no aro, mais embalo" },
  { id: "brake", name: "Manopla de carga e sapata", role: "girar a manopla aperta a sapata contra o volante; quanto mais aperto, mais pesado fica pedalar", material: "steel", why: "haste de aço, manopla de ABS e sapata de feltro" },
  { id: "console", name: "Monitor", role: "conta as voltas e mostra cadência, tempo e distância", material: "abs", why: "caixa leve que protege a eletrônica do suor" },
  { id: "handlebar", name: "Guidão", role: "apoio das mãos; sobe e desce para ajustar a postura", material: "steel", why: "tubo de aço com manoplas de borracha" },
  { id: "saddle", name: "Selim e canote", role: "sustentam o ciclista; a altura se ajusta ao tamanho da perna", material: "steel", why: "canote de aço; o assento é de espuma com capa vinílica" },
  { id: "frame", name: "Quadro", role: "estrutura que une todas as peças e aguenta o peso", material: "steel", why: "tubos soldados e pintados" },
  { id: "base", name: "Base", role: "dois estabilizadores com pés de borracha mantêm a bicicleta firme; as rodinhas da frente servem para transportar", material: "steel", why: "barras de aço com pés e rodinhas de borracha" },
];
const STEPS = [
  { title: "Você empurra os pedais", text: "As pedivelas funcionam como alavancas: a força das pernas vira giro no eixo central.", pieces: ["pedals"] },
  { title: "A correia multiplica o giro", text: `A polia do eixo central é ${RATIO} vezes maior que a do volante. A cada volta dos pedais, o volante dá ${RATIO}.`, pieces: ["drive"] },
  { title: "O volante guarda o embalo", text: "Pesado e girando rápido, ele continua rodando entre uma pedalada e outra. Por isso o movimento é liso, sem trancos.", pieces: ["flywheel"] },
  { title: "A sapata cria a carga", text: "Apertada pela manopla, a sapata esfrega no aro do volante e transforma o seu esforço em calor. Apertar até o fim trava o volante: é o freio de emergência.", pieces: ["brake", "flywheel"] },
  { title: "O monitor faz as contas", text: "Um sensor conta as voltas; daí saem a cadência, a distância e o tempo que aparecem na tela.", pieces: ["console"] },
  { title: "Tudo se ajusta ao corpo", text: "Selim e guidão sobem e descem em canotes presos por manípulos, para a bicicleta servir a pessoas de alturas diferentes.", pieces: ["saddle", "handlebar"] },
];

const B = brake();
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Uma bicicleta ergométrica de spinning vista de lado. Os pedais giram uma polia grande; uma correia leva o giro a uma polia pequena no volante de inércia, que roda três vezes mais rápido. Uma sapata apertada por uma manopla esfrega no volante e cria a carga.",
  body: X.exFigure([
    piece("base", base(), [0, 0, 0], "steel"),
    piece("pedals", `<g data-part="crank-far"></g>`, [0, -34, 0], "steel"),
    piece("frame", fork(-1), [0, 0, 0], "steel"),
    piece("flywheel", flywheel(), [-34, 0, 0], "cast-iron"),
    piece("brake", `<g data-part="press-low">${B.low}</g>`, [0, 0, 24], "steel"),
    piece("frame", frame(), [0, 0, 0], "steel"),
    piece("brake", `<g data-part="press-top">${brakeTop(B.tube)}</g>`, [0, 0, 24], "steel"),
    piece("drive", drive(), [0, 0, 0], "aluminium"),
    piece("frame", fork(1), [0, 0, 0], "steel"),
    piece("pedals", `<g data-part="crank-near"></g>`, [0, 34, 0], "steel"),
    piece("saddle", saddle(), [0, 0, 24], "steel"),
    piece("handlebar", handlebar(), [0, 0, 22], "steel"),
    piece("console", consoleBox(), [0, 0, 40], "abs"),
  ]),
});
const rimZ = FLY[1] + Math.sqrt(FLY_R ** 2 - (KNOB_X - FLY[0]) ** 2);
const boxAt = (point, w, h) => { const [x, y] = at(point); return [x - w / 2, y - h / 2, w, h]; };
const insets = X.exInsets([
  { title: "Sapata no volante", text: "o feltro encosta no aro; a haste desce quando a manopla gira", box: boxAt([KNOB_X, 0, rimZ + 12], 120, 90) },
  { title: "Transmissão", text: `polia grande no eixo dos pedais, polia pequena no volante: ${RATIO} para 1`, box: boxAt([(FLY[0] + BB[0]) / 2, 8, FLY[1]], 300, 160) },
  { title: "Pedal e pedivela", text: "a alavanca que transforma a força da perna em giro", box: boxAt([BB[0], 14, BB[1]], 170, 150) },
]);

const lathe = readFileSync(join(HERE, "../../kit/lathe.mjs"), "utf8").replace(/^import .*$/m, "").replace(/^export /gm, "");
const live = `
const G = (() => { ${lathe}
return { prismOf, frameOf, disc, spokesOf, circleOf }; })();
const P = ${JSON.stringify(P)};
const PIECES = ${JSON.stringify(PIECES)}, STEPS = ${JSON.stringify(STEPS)}, MATERIALS = ${JSON.stringify(MATERIALS.map(({ id, name }) => ({ id, name })))};
const FLY = ${JSON.stringify(FLY)}, FLY_R = ${FLY_R}, BB = ${JSON.stringify(BB)}, CRANK = ${CRANK}, RATIO = ${RATIO}, LOADS = ${LOADS}, KNOB_X = ${KNOB_X}, KNOB_Z = ${B.tube + 22.5};
const cadenceAt = ${cadenceAt.toString()};
const bar = ${bar.toString()};
const F = G.frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const part = (name) => svg.querySelector('[data-part="' + name + '"]');
const far = part("crank-far"), near = part("crank-near"), spin = part("spin"), pointer = part("pointer"), pressLow = part("press-low"), pressTop = part("press-top");
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const EX = exMount({ pieces: PIECES, steps: STEPS, materials: MATERIALS, words: { material: "material" } });
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const solid = (polygon, y0, y1, style) => solidSvg(G.prismOf(F, polygon, y0, y1, P), style);
function crank(angle, side) {
  const y = side > 0 ? [9.4, 12.4, 12.4, 21] : [-12.4, -9.4, -21, -12.4];
  const end = [BB[0] + CRANK * Math.cos(angle), BB[1] + CRANK * Math.sin(angle)];
  const hub = solidSvg(G.disc(Math.min(y[0], y[1]) - (side > 0 ? 1.4 : 0), Math.max(y[0], y[1]) + (side > 0 ? 0 : 1.4), 4.4, G.frameOf([BB[0], 0, BB[1]], [0, 1, 0], [1, 0, 0], [0, 0, 1]), P), { tone: "mid" });
  const arm = solid(bar(BB, end, 5), y[0], y[1], { tone: "mid" });
  const pedal = '<g data-material="aluminium">' + solid([[end[0] - 7, end[1] - 1.6], [end[0] + 7, end[1] - 1.6], [end[0] + 7, end[1] + 1.6], [end[0] - 7, end[1] + 1.6]], y[2], y[3], { tone: "hi" }) + "</g>";
  return side > 0 ? hub + arm + pedal : pedal + arm + hub;
}
let angle = 0.6, turn = 0, load = 3, shown = 3, cadence = cadenceAt(3), clock = 0, touring = true, visible = false, frame = 0, last = 0, idleTimer = 0;
function draw() {
  far.innerHTML = crank(angle + Math.PI, -1);
  near.innerHTML = crank(angle, 1);
  const A = G.frameOf([FLY[0], 0, FLY[1]], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const marks = [0, 1, 2].map((i) => {
    const t = turn + (i * Math.PI * 2) / 3;
    return sideRing([FLY[0] + 17 * Math.cos(t), 4, FLY[1] + 17 * Math.sin(t)], 4.2, "y", P, 20);
  });
  spin.innerHTML = lineSvg(marks.join(""), { tone: "mid" });
  const press = translateAlong(P, [0, 0, -(shown - 1) * 0.3]);
  pressLow.setAttribute("transform", press);
  pressTop.setAttribute("transform", press);
  const dial = -0.9 + (shown - 1) * 0.62;
  pointer.setAttribute("d", lineOnTop([KNOB_X, 0], [KNOB_X + 5 * Math.cos(dial), 5 * Math.sin(dial)], KNOB_Z, P));
  const text = "carga " + load + "/" + LOADS + " · pedais " + Math.round(cadence) + " · volante " + Math.round(cadence * RATIO) + " rpm";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(load));
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  if (touring) { clock += dt; const wave = Math.floor(clock / 3.4) % (2 * LOADS - 2); load = 1 + (wave < LOADS ? wave : 2 * LOADS - 2 - wave); }
  const ease = (value, target, seconds) => value + (target - value) * (1 - Math.exp(-dt / seconds));
  cadence = ease(cadence, cadenceAt(load), 0.7);
  shown = ease(shown, load, 0.3);
  const step = (cadence / 60) * Math.PI * 2 * dt;
  angle -= step;
  turn -= step * RATIO;
  draw();
  frame = visible && !still.matches ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => {
  touring = false;
  load = clamp(next, 1, LOADS);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = (load - 1) * 3.4; run(); }, 6000);
  if (still.matches) { shown = load; cadence = cadenceAt(load); draw(); } else run();
};
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
stage.addEventListener("keydown", (event) => {
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = load + 1;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = load - 1;
  if (event.key === "Home") to = 1;
  if (event.key === "End") to = LOADS;
  if (to === null) return;
  event.preventDefault();
  steer(to);
});
draw();
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Bicicleta de spinning",
  hint: "Passe o mouse sobre uma peça",
  readout: `carga 3/${LOADS} · pedais ${cadenceAt(3)} · volante ${cadenceAt(3) * RATIO} rpm`,
  keys: [],
  caption: `Uma bicicleta de spinning. Os pedais giram a polia grande; a correia leva o giro à polia pequena do volante, ${RATIO} vezes menor, então o volante roda ${RATIO} vezes mais rápido. A manopla aperta a sapata contra o aro e cria a carga; as setas do teclado mudam a carga de 1 a ${LOADS}. A figura supõe um ciclista que mantém o mesmo esforço: por isso a cadência cai de ${cadenceAt(1)} para ${cadenceAt(LOADS)} rpm quando a carga sobe de 1 para ${LOADS}.`,
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Bicicleta de spinning: as setas aumentam e diminuem a carga" aria-valuemin="1" aria-valuemax="${LOADS}" aria-valuenow="3">${svg}</div>`,
});
const panel = X.exPanel({ pieces: PIECES, steps: STEPS, materials: MATERIALS, note: MATERIAL_NOTE, words: { apart: "Desmontar", together: "Montar", names: "Nomes das peças", parts: "Peças", steps: "Como funciona", materials: "Materiais (clique para destacar)", material: "material" } });
const name = theme === "light" ? "spin-bike-light.html" : "spin-bike.html";
writeFileSync(join(HERE, name), X.exStyle(k.pageHtml({ title: "Bicicleta de spinning", theme, body: body + insets + panel, script: kitScript() + explainScript() + live }), { materials: MATERIALS }));
console.log("wrote", name);
