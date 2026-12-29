// Explain mode: named pieces, their materials, a parts list, "how it works" steps, hover to
// identify, labels on the drawing, close-up views and a simple take-apart. See references/explain.md.
//
// This file is inlined into pages by scripts/inline-kit.mjs (explainScript), next to the
// kit, so every top-level name starts with ex / EX_ and nothing here imports anything.

const exEsc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const exNum = (value) => Math.round(value * 100) / 100;
const exJoinSvg = (svg) => (Array.isArray(svg) ? svg.join("") : svg);

export const EX_WORDS = { apart: "Take apart", together: "Put together", names: "Part names", parts: "Parts", steps: "How it works", materials: "Materials", material: "material", views: "Close-ups" };

export const EX_CSS = `
.iso-stage{position:relative}
[data-piece]{transition:opacity .25s var(--anatomy-ease)}
.ex-focus [data-piece]:not([data-ex-hot]){opacity:.32}
[data-ex-hot] .iso-solid>.iso-edge{stroke:var(--anatomy-lit);stroke-width:.9px}
[data-ex-hot]:not([data-material]) .iso-solid>.iso-top{fill:var(--anatomy-lit-top)}
[data-ex-hot]:not([data-material]) .iso-solid>.iso-shade{fill:var(--anatomy-lit-shade)}
[data-ex-hot]:not([data-material]) .iso-solid>.iso-fill{fill:var(--anatomy-face)}
[data-material] .iso-solid>.iso-fill{fill:color-mix(in srgb,var(--ex-hue) var(--ex-m0),var(--anatomy-paper))}
[data-material] .iso-solid>.iso-top{fill:color-mix(in srgb,var(--ex-hue) var(--ex-m1),var(--anatomy-top))}
[data-material] .iso-solid>.iso-shade[data-shade="3"]{fill:color-mix(in srgb,var(--ex-hue) var(--ex-m2),var(--anatomy-shade-3))}
[data-material] .iso-solid>.iso-shade[data-shade="2"]{fill:color-mix(in srgb,var(--ex-hue) var(--ex-m3),var(--anatomy-shade-2))}
[data-material] .iso-solid>.iso-shade[data-shade="1"]{fill:color-mix(in srgb,var(--ex-hue) var(--ex-m4),var(--anatomy-shade-1))}
[data-material] .iso-solid>.iso-shade[data-shade="0"]{fill:color-mix(in srgb,var(--ex-hue) var(--ex-m5),var(--anatomy-shade-0))}
[data-material] .iso-solid>.iso-edge{stroke:color-mix(in srgb,var(--ex-hue) var(--ex-edge),var(--anatomy-mid))}
.ex-mat .iso-solid,.ex-mat .iso-line,.ex-mat .iso-dot{opacity:.22;transition:opacity .25s var(--anatomy-ease)}
.ex-labels{pointer-events:none}
.ex-label{opacity:0;transition:opacity .25s var(--anatomy-ease)}
.ex-names .ex-label,.ex-label[data-ex-hot]{opacity:1}
.ex-focus.ex-names .ex-label:not([data-ex-hot]){opacity:.35}
.ex-label rect{fill:var(--anatomy-card);stroke:var(--anatomy-mid);stroke-width:.6px}
.ex-label[data-ex-hot] rect{stroke:var(--anatomy-lit)}
.ex-label text{fill:var(--anatomy-strong);font:8.5px var(--anatomy-mono);letter-spacing:.02em}
.ex-tip{position:absolute;left:0;top:0;max-width:min(280px,74%);padding:6px 9px;border-radius:6px;background:var(--anatomy-strong);color:var(--anatomy-card);font:12px/1.4 var(--anatomy-mono);pointer-events:none;opacity:0;transition:opacity .15s;z-index:2}
.ex-tip[data-on]{opacity:1}
.ex-tip b{font-weight:600}
.ex-tip i{display:block;font-style:normal;opacity:.82;margin-top:3px}
.ex-panel{margin-top:18px;font:13px/1.5 var(--anatomy-mono);color:var(--anatomy-text)}
.ex-bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.ex-bar button{font:inherit;color:var(--anatomy-strong);background:var(--anatomy-card);border:1px solid var(--anatomy-mid);border-radius:999px;padding:6px 14px;cursor:pointer}
.ex-bar button[aria-pressed="true"]{background:var(--anatomy-strong);color:var(--anatomy-card);border-color:var(--anatomy-strong)}
.ex-cols{display:grid;grid-template-columns:1fr 1fr;gap:22px}
@media (max-width:560px){.ex-cols{grid-template-columns:1fr}}
.ex-panel h3{margin:0 0 6px;font:inherit;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--anatomy-muted)}
.ex-panel ol{list-style:none;margin:0;padding:0;counter-reset:ex}
.ex-panel li{counter-increment:ex}
.ex-panel li button{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;border-left:2px solid transparent;padding:5px 8px;cursor:pointer}
.ex-panel ol li button::before{content:counter(ex) " ";color:var(--anatomy-muted)}
.ex-panel li button b{font-weight:600;color:var(--anatomy-strong)}
.ex-panel li button span{display:block;padding-left:1.4em}
.ex-panel li button em{display:block;padding-left:1.4em;font-style:normal;font-size:11.5px;color:var(--anatomy-muted)}
.ex-panel li button:hover,.ex-panel li button:focus-visible,.ex-panel li button[aria-pressed="true"]{border-left-color:var(--anatomy-strong);background:var(--anatomy-card);outline:none}
.ex-mats{margin-top:22px}
.ex-mats ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:4px 22px}
@media (max-width:560px){.ex-mats ul{grid-template-columns:1fr}}
.ex-mats li button{display:grid;grid-template-columns:14px 1fr;gap:2px 8px;align-items:baseline}
.ex-mats li button i{width:12px;height:12px;border-radius:3px;border:1px solid var(--anatomy-lo);align-self:center}
.ex-mats li button span,.ex-mats li button em{grid-column:2;padding-left:0}
.ex-mats p{font-size:11.5px;margin:10px 0 0;color:var(--anatomy-muted)}
.ex-strip{display:grid;grid-template-columns:repeat(var(--ex-n),1fr);gap:5px;margin:44px 22px 0}
.ex-strip button{position:relative;overflow:hidden;text-align:left;font:10.5px/1.25 var(--anatomy-mono);color:var(--anatomy-muted);background:var(--anatomy-card);border:1px solid var(--anatomy-faint);border-radius:6px;padding:6px 7px 8px;cursor:pointer;min-height:52px}
.ex-strip button b{display:block;font-weight:600}
.ex-strip button u{position:absolute;left:0;bottom:0;height:3px;width:0;background:var(--anatomy-strong)}
.ex-strip button[data-done]{color:var(--anatomy-text);border-color:var(--anatomy-lo)}
.ex-strip button[data-done] u{width:100%;opacity:.4}
.ex-strip button[data-on]{color:var(--anatomy-strong);border-color:var(--anatomy-strong)}
.ex-now{margin:9px 22px 0;font:13px/1.4 var(--anatomy-mono);color:var(--anatomy-strong);min-height:3.2em}
.ex-now b{font-weight:600}
.ex-choices{display:flex;flex-wrap:wrap;gap:6px;margin:4px 22px 0}
.ex-choices button{font:12px var(--anatomy-mono);color:var(--anatomy-strong);background:var(--anatomy-card);border:1px solid var(--anatomy-mid);border-radius:999px;padding:5px 12px;cursor:pointer}
.ex-choices button[aria-pressed="true"]{background:var(--anatomy-strong);color:var(--anatomy-card);border-color:var(--anatomy-strong)}
@media (max-width:560px){.ex-strip{margin:44px 12px 0;gap:3px}.ex-strip button{min-height:0;padding:5px 2px 7px;text-align:center}.ex-strip button span{display:none}.ex-now{margin:8px 12px 0;font-size:12px}.ex-choices{margin:4px 12px 0}}
.ex-insets{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:18px}
.ex-inset{margin:0;border:1px solid var(--anatomy-lo);border-radius:10px;overflow:hidden;background:var(--anatomy-paper)}
.ex-inset svg{display:block;width:100%;height:auto;pointer-events:none}
.ex-inset figcaption{font:11.5px/1.4 var(--anatomy-mono);color:var(--anatomy-text);padding:6px 9px;border-top:1px solid var(--anatomy-faint)}
.ex-inset figcaption b{color:var(--anatomy-strong);font-weight:600}
`;

// Build time: the look of each material, as CSS. materials: [{ id, hue, depth = 40, contrast = 1 }].
// `hue` is the colour of the material itself; `depth` (0 to 90) is how far faces move from paper
// toward it; `contrast` widens the gap between lit and shaded faces (metals about 1.3, matt rubber 0.6).
export function exMaterialCss(materials = []) {
  return materials
    .map((m) => {
      const depth = m.depth ?? 40;
      const k = m.contrast ?? 1;
      const at = (step) => Math.max(0, Math.min(96, Math.round(depth + step * k))) + "%";
      const on = `.ex-mat[data-ex-mat="${m.id}"] [data-material="${m.id}"]`;
      const off = `${on} [data-material]:not([data-material="${m.id}"])`;
      const kinds = [" .iso-solid", " .iso-line", " .iso-dot"];
      return `[data-material="${m.id}"]{--ex-hue:${m.hue};--ex-m0:${at(0)};--ex-m1:${at(-10)};--ex-m2:${at(-4)};--ex-m3:${at(4)};--ex-m4:${at(12)};--ex-m5:${at(20)};--ex-edge:${Math.min(92, depth + 36)}%}
${kinds.map((kind) => on + kind).join(",")}{opacity:1}
${kinds.map((kind) => off + kind).join(",")}{opacity:.22}`;
    })
    .join("\n");
}

// Build time: add EX_CSS, and the materials' looks, to a page made by pageHtml.
export const exStyle = (html, { materials } = {}) => html.replace("</style>", EX_CSS + exMaterialCss(materials) + "</style>");

// Build time: wrap one drawn item (or a run of items) as a piece. Pieces never nest. One id
// may be used for several runs of markup, since painter's order often interleaves pieces.
// `lift` is the screen offset the run moves by when the figure is apart: k.axisVector(P, [dx, dy, dz]).
// `material` is the id of what the run is mostly made of.
export function exPiece(id, svg, { lift = [0, 0], material } = {}) {
  return `<g data-piece="${exEsc(id)}" data-lift="${exNum(lift[0])} ${exNum(lift[1])}"${material ? ` data-material="${exEsc(material)}"` : ""}>${exJoinSvg(svg)}</g>`;
}

// Build time: inside a piece, mark the parts made of a different material (rubber feet on a steel bar).
export function exMat(material, svg) {
  return `<g data-material="${exEsc(material)}">${exJoinSvg(svg)}</g>`;
}

// Build time: wrap something that joins two pieces (a cable, a filament, a drive belt drawn
// across both). It fades out while the figure is apart instead of stretching or floating.
export function exJoin(svg) {
  return `<g data-ex-fade>${exJoinSvg(svg)}</g>`;
}

// Build time: wrap the whole drawing so close-up views can show it again. Put it round the figure's body.
export function exFigure(svg, id = "ex-figure") {
  return `<g id="${exEsc(id)}">${exJoinSvg(svg)}</g>`;
}

// Build time: live close-ups under the card. views: [{ title, text, box: [x, y, w, h] }] in the figure's own units.
export function exInsets(views, { id = "ex-figure" } = {}) {
  return `<div class="ex-insets">${views
    .map((view) => `<figure class="ex-inset"><svg viewBox="${view.box.map(exNum).join(" ")}" role="img" aria-label="${exEsc(view.title)}"><use href="#${exEsc(id)}"/></svg><figcaption><b>${exEsc(view.title)}</b>${view.text ? " · " + exEsc(view.text) : ""}</figcaption></figure>`)
    .join("")}</div>`;
}

// Build time: a strip of named stages above the drawing, with a line that says what is happening now.
// Put it inside the plate body, before the stage. `choices` adds a row of toggle buttons: [{ id, label }].
export function exStrip(names, { label = "Stages", choices = [] } = {}) {
  return `<div class="ex-strip" style="--ex-n:${names.length}" role="group" aria-label="${exEsc(label)}">${names.map((name, i) => `<button type="button" data-ex-stage="${i}"><b>${i + 1}</b><span>${exEsc(name)}</span><u></u></button>`).join("")}</div><p class="ex-now" data-ex-now aria-live="polite"></p>${choices.length ? `<div class="ex-choices">${choices.map((c) => `<button type="button" data-ex-choice="${exEsc(c.id)}" aria-pressed="false">${exEsc(c.label)}</button>`).join("")}</div>` : ""}`;
}

// Page: show stage `index`, `share` (0 to 1) of the way through it. `names` may change with the scenario.
export function exStripSet(index, share, names, detail = "", root = document) {
  root.querySelectorAll("[data-ex-stage]").forEach((button, i) => {
    button.toggleAttribute("data-on", i === index);
    button.toggleAttribute("data-done", i < index);
    button.lastChild.style.width = i === index ? (share * 100).toFixed(1) + "%" : "";
    if (names && button.children[1].textContent !== names[i]) button.children[1].textContent = names[i];
  });
  const now = root.querySelector("[data-ex-now]");
  const say = "<b>" + (index + 1) + " · " + exEsc(names ? names[index] : "") + "</b>" + (detail ? "<br>" + exEsc(detail) : "");
  if (now && now.innerHTML !== say) now.innerHTML = say;
}

// Build time: the panel under the card.
// pieces: [{ id, name, role, material?, why? }], steps: [{ title, text, pieces: [ids] }],
// materials: [{ id, name, hue, why, facts?: ["density 7.85 g/cm³"], }], note: where the numbers come from.
export function exPanel({ pieces, steps = [], materials = [], note = "", words = {} }) {
  const w = { ...EX_WORDS, ...words };
  const nameOf = new Map(materials.map((m) => [m.id, m.name]));
  const item = (attr, title, text, extra = "") => `<li><button type="button" ${attr} aria-pressed="false"><b>${exEsc(title)}</b><span>${exEsc(text)}</span>${extra}</button></li>`;
  const partRow = (piece) => item(`data-ex-part="${exEsc(piece.id)}"`, piece.name, piece.role, piece.material && nameOf.has(piece.material) ? `<em>${exEsc(w.material)}: ${exEsc(nameOf.get(piece.material))}${piece.why ? " · " + exEsc(piece.why) : ""}</em>` : "");
  const matRow = (m) => `<li><button type="button" data-ex-material="${exEsc(m.id)}" aria-pressed="false"><i style="background:${exEsc(m.hue)}"></i><b>${exEsc(m.name)}</b><span>${exEsc(m.why || "")}</span>${m.facts && m.facts.length ? `<em>${m.facts.map(exEsc).join(" · ")}</em>` : ""}</button></li>`;
  return `<section class="ex-panel" data-ex-panel><div class="ex-bar"><button type="button" data-ex-apart aria-pressed="false" data-on="${exEsc(w.together)}" data-off="${exEsc(w.apart)}">${exEsc(w.apart)}</button><button type="button" data-ex-names aria-pressed="false">${exEsc(w.names)}</button></div><div class="ex-cols"><div><h3>${exEsc(w.parts)}</h3><ol class="ex-parts">${pieces.map(partRow).join("")}</ol></div>${steps.length ? `<div><h3>${exEsc(w.steps)}</h3><ol class="ex-steps">${steps.map((step, index) => item(`data-ex-step="${index}"`, step.title, step.text)).join("")}</ol></div>` : ""}</div>${materials.length ? `<div class="ex-mats"><h3>${exEsc(w.materials)}</h3><ul>${materials.map(matRow).join("")}</ul>${note ? `<p>${exEsc(note)}</p>` : ""}</div>` : ""}</section>`;
}

// Page: wire it up. Returns { share(), offsetOf(id), apart(on), names(on), focus(ids), material(id) }.
export function exMount({ pieces, steps = [], materials = [], words = {}, root = document, seconds = 0.32, onFrame } = {}) {
  const w = { ...EX_WORDS, ...words };
  const stage = root.querySelector(".iso-stage");
  const svg = stage.querySelector("svg");
  const panel = root.querySelector("[data-ex-panel]");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const byId = new Map(pieces.map((piece) => [piece.id, piece]));
  const matName = new Map(materials.map((m) => [m.id, m.name]));
  const runs = [...svg.querySelectorAll("[data-piece]")].map((el) => ({ el, id: el.dataset.piece, lift: el.dataset.lift.split(" ").map(Number) }));
  const fades = [...svg.querySelectorAll("[data-ex-fade]")];
  const NS = "http://www.w3.org/2000/svg";
  const view = svg.viewBox.baseVal;
  const layer = document.createElementNS(NS, "g");
  layer.setAttribute("class", "ex-labels");
  svg.appendChild(layer);
  const labels = pieces.map((piece) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "ex-label");
    g.dataset.for = piece.id;
    g.innerHTML = `<rect rx="2" height="13"/><text x="5" y="9.4">${exEsc(piece.name)}</text>`;
    layer.appendChild(g);
    const width = g.lastChild.getComputedTextLength() + 10;
    g.firstChild.setAttribute("width", exNum(width));
    return { g, id: piece.id, width, x: 0, y: 0 };
  });
  const tip = document.createElement("div");
  tip.className = "ex-tip";
  tip.setAttribute("role", "status");
  stage.appendChild(tip);

  let share = 0, target = 0, named = false, hover = null, pinned = [], pinnedBy = null, mat = null, frame = 0, last = 0;

  const hot = () => (hover ? [hover] : pinned);
  function paint() {
    const ids = hot();
    svg.classList.toggle("ex-focus", ids.length > 0 && !mat);
    svg.classList.toggle("ex-names", named || target > 0);
    svg.classList.toggle("ex-mat", Boolean(mat));
    for (const run of runs) run.el.toggleAttribute("data-ex-hot", !mat && ids.includes(run.id));
    if (mat) svg.dataset.exMat = mat; else delete svg.dataset.exMat;
    for (const label of labels) label.g.toggleAttribute("data-ex-hot", ids.includes(label.id));
    if (panel) {
      for (const button of panel.querySelectorAll("[data-ex-part]")) button.setAttribute("aria-pressed", String(pinnedBy === "part:" + button.dataset.exPart));
      for (const button of panel.querySelectorAll("[data-ex-step]")) button.setAttribute("aria-pressed", String(pinnedBy === "step:" + button.dataset.exStep));
      for (const button of panel.querySelectorAll("[data-ex-material]")) button.setAttribute("aria-pressed", String(mat === button.dataset.exMaterial));
    }
    kick();
  }
  function place() {
    const box = svg.getBoundingClientRect();
    const scale = view.width / (box.width || view.width);
    for (const label of labels) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const run of runs) {
        if (run.id !== label.id) continue;
        const r = run.el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        x0 = Math.min(x0, (r.left - box.left) * scale); x1 = Math.max(x1, (r.right - box.left) * scale);
        y0 = Math.min(y0, (r.top - box.top) * scale); y1 = Math.max(y1, (r.bottom - box.top) * scale);
      }
      if (x0 === Infinity) { label.g.style.display = "none"; continue; }
      label.g.style.display = "";
      label.x = x1 + 5 + label.width > view.width - 4 ? Math.max(4, x0 - 5 - label.width) : x1 + 5;
      label.y = (y0 + y1) / 2 - 6.5;
    }
    const order = [...labels].filter((label) => label.g.style.display !== "none").sort((a, b) => a.y - b.y);
    for (let i = 1; i < order.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = order[j], b = order[i];
        if (b.x < a.x + a.width + 3 && a.x < b.x + b.width + 3 && b.y < a.y + 15) b.y = a.y + 15;
      }
    }
    for (const label of order) label.g.setAttribute("transform", `translate(${exNum(label.x)} ${exNum(label.y)})`);
  }
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    share = still.matches ? target : share + (target - share) * (1 - Math.exp(-dt / seconds));
    if (Math.abs(target - share) < 0.002) share = target;
    for (const run of runs) run.el.setAttribute("transform", share ? `translate(${exNum(run.lift[0] * share)} ${exNum(run.lift[1] * share)})` : "");
    for (const el of fades) el.style.opacity = String(Math.max(0, 1 - share * 3));
    const showing = named || target > 0 || hot().length > 0;
    if (showing) place();
    if (onFrame) onFrame(share);
    frame = share !== target || showing ? requestAnimationFrame(tick) : 0;
  }
  function kick() { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } }

  const describe = (id) => {
    const piece = byId.get(id);
    if (!piece) return "";
    const material = piece.material && matName.has(piece.material) ? `<i>${exEsc(w.material)}: ${exEsc(matName.get(piece.material))}${piece.why ? " · " + exEsc(piece.why) : ""}</i>` : "";
    return `<b>${exEsc(piece.name)}</b> · ${exEsc(piece.role)}${material}`;
  };
  svg.addEventListener("pointermove", (event) => {
    const found = event.target.closest && event.target.closest("[data-piece]");
    const id = found && byId.has(found.dataset.piece) ? found.dataset.piece : null;
    if (id !== hover) { hover = id; tip.innerHTML = id ? describe(id) : ""; tip.toggleAttribute("data-on", Boolean(id)); paint(); }
    if (id) {
      const box = stage.getBoundingClientRect();
      const x = Math.min(event.clientX - box.left + 14, box.width - tip.offsetWidth - 6);
      tip.style.transform = `translate(${Math.max(6, x)}px, ${Math.max(6, event.clientY - box.top - tip.offsetHeight - 10)}px)`;
    }
  });
  svg.addEventListener("pointerleave", () => { hover = null; tip.removeAttribute("data-on"); paint(); });
  const pin = (key, ids) => { mat = null; if (pinnedBy === key) { pinnedBy = null; pinned = []; } else { pinnedBy = key; pinned = ids; } paint(); };
  svg.addEventListener("click", (event) => {
    const found = event.target.closest && event.target.closest("[data-piece]");
    if (found && byId.has(found.dataset.piece)) pin("part:" + found.dataset.piece, [found.dataset.piece]);
  });
  const api = {
    share: () => share,
    offsetOf: (id) => { const run = runs.find((r) => r.id === id); return run ? [run.lift[0] * share, run.lift[1] * share] : [0, 0]; },
    apart: (on) => { target = on ? 1 : 0; const b = panel && panel.querySelector("[data-ex-apart]"); if (b) { b.setAttribute("aria-pressed", String(on)); b.textContent = on ? b.dataset.on : b.dataset.off; } paint(); },
    names: (on) => { named = on; const b = panel && panel.querySelector("[data-ex-names]"); if (b) b.setAttribute("aria-pressed", String(on)); paint(); },
    focus: (ids) => { mat = null; pinnedBy = ids.length ? "api" : null; pinned = ids; paint(); },
    material: (id) => { mat = id || null; pinnedBy = null; pinned = []; paint(); },
  };
  if (panel) {
    panel.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-ex-apart")) api.apart(target === 0);
      else if (button.hasAttribute("data-ex-names")) api.names(!named);
      else if (button.dataset.exPart) pin("part:" + button.dataset.exPart, [button.dataset.exPart]);
      else if (button.dataset.exStep) pin("step:" + button.dataset.exStep, steps[Number(button.dataset.exStep)].pieces || []);
      else if (button.dataset.exMaterial) api.material(mat === button.dataset.exMaterial ? null : button.dataset.exMaterial);
    });
    const peek = (event) => {
      const button = event.target.closest && event.target.closest("[data-ex-part]");
      const id = button ? button.dataset.exPart : null;
      if (id !== hover) { hover = id; paint(); }
    };
    panel.addEventListener("pointerover", peek);
    panel.addEventListener("pointerleave", () => { if (hover) { hover = null; paint(); } });
  }
  return api;
}
