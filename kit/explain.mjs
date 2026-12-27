// Explain mode: named pieces, a parts list, "how it works" steps, hover to identify,
// labels on the drawing and a simple take-apart. See references/explain.md.
//
// This file is inlined into pages by scripts/inline-kit.mjs (explainScript), next to the
// kit, so every top-level name starts with ex / EX_ and nothing here imports anything.

const exEsc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const exNum = (value) => Math.round(value * 100) / 100;

export const EX_WORDS = { apart: "Take apart", together: "Put together", names: "Part names", parts: "Parts", steps: "How it works" };

export const EX_CSS = `
.iso-stage{position:relative}
[data-piece]{transition:opacity .25s var(--anatomy-ease)}
.ex-focus [data-piece]:not([data-ex-hot]){opacity:.32}
[data-ex-hot] .iso-solid>.iso-edge{stroke:var(--anatomy-lit);stroke-width:.9px}
[data-ex-hot] .iso-solid>.iso-top{fill:var(--anatomy-lit-top)}
[data-ex-hot] .iso-solid>.iso-shade{fill:var(--anatomy-lit-shade)}
[data-ex-hot] .iso-solid>.iso-fill{fill:var(--anatomy-face)}
.ex-labels{pointer-events:none}
.ex-label{opacity:0;transition:opacity .25s var(--anatomy-ease)}
.ex-names .ex-label,.ex-label[data-ex-hot]{opacity:1}
.ex-focus.ex-names .ex-label:not([data-ex-hot]){opacity:.35}
.ex-label rect{fill:var(--anatomy-card);stroke:var(--anatomy-mid);stroke-width:.6px}
.ex-label[data-ex-hot] rect{stroke:var(--anatomy-lit)}
.ex-label text{fill:var(--anatomy-strong);font:8.5px var(--anatomy-mono);letter-spacing:.02em}
.ex-tip{position:absolute;left:0;top:0;max-width:min(260px,70%);padding:6px 9px;border-radius:6px;background:var(--anatomy-strong);color:var(--anatomy-card);font:12px/1.4 var(--anatomy-mono);pointer-events:none;opacity:0;transition:opacity .15s;z-index:2}
.ex-tip[data-on]{opacity:1}
.ex-tip b{font-weight:600}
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
.ex-panel li button::before{content:counter(ex) " ";color:var(--anatomy-muted)}
.ex-panel li button b{font-weight:600;color:var(--anatomy-strong)}
.ex-panel li button span{display:block;padding-left:1.4em}
.ex-panel li button:hover,.ex-panel li button:focus-visible,.ex-panel li button[aria-pressed="true"]{border-left-color:var(--anatomy-strong);background:var(--anatomy-card);outline:none}
`;

// Build time: add EX_CSS to a page made by pageHtml.
export const exStyle = (html) => html.replace("</style>", EX_CSS + "</style>");

// Build time: wrap one drawn item (or a run of items) as a piece. Pieces never nest. One id
// may be used for several runs of markup, since painter's order often interleaves pieces.
// `lift` is the screen offset the run moves by when the figure is apart: k.axisVector(P, [dx, dy, dz]).
export function exPiece(id, svg, { lift = [0, 0] } = {}) {
  return `<g data-piece="${exEsc(id)}" data-lift="${exNum(lift[0])} ${exNum(lift[1])}">${Array.isArray(svg) ? svg.join("") : svg}</g>`;
}

// Build time: wrap something that joins two pieces (a cable, a filament, a drive belt drawn
// across both). It fades out while the figure is apart instead of stretching or floating.
export function exJoin(svg) {
  return `<g data-ex-fade>${Array.isArray(svg) ? svg.join("") : svg}</g>`;
}

// Build time: the panel under the card. pieces: [{ id, name, role }], steps: [{ title, text, pieces: [ids] }].
export function exPanel({ pieces, steps = [], words = {} }) {
  const w = { ...EX_WORDS, ...words };
  const item = (attr, title, text) => `<li><button type="button" ${attr} aria-pressed="false"><b>${exEsc(title)}</b><span>${exEsc(text)}</span></button></li>`;
  return `<section class="ex-panel" data-ex-panel><div class="ex-bar"><button type="button" data-ex-apart aria-pressed="false" data-on="${exEsc(w.together)}" data-off="${exEsc(w.apart)}">${exEsc(w.apart)}</button><button type="button" data-ex-names aria-pressed="false">${exEsc(w.names)}</button></div><div class="ex-cols"><div><h3>${exEsc(w.parts)}</h3><ol class="ex-parts">${pieces.map((piece) => item(`data-ex-part="${exEsc(piece.id)}"`, piece.name, piece.role)).join("")}</ol></div>${steps.length ? `<div><h3>${exEsc(w.steps)}</h3><ol class="ex-steps">${steps.map((step, index) => item(`data-ex-step="${index}"`, step.title, step.text)).join("")}</ol></div>` : ""}</div></section>`;
}

// Page: wire it up. Returns { share(), offsetOf(id), apart(on), names(on), focus(ids) }.
export function exMount({ pieces, steps = [], root = document, seconds = 0.32, onFrame } = {}) {
  const stage = root.querySelector(".iso-stage");
  const svg = stage.querySelector("svg");
  const panel = root.querySelector("[data-ex-panel]");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const byId = new Map(pieces.map((piece) => [piece.id, piece]));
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

  let share = 0, target = 0, named = false, hover = null, pinned = [], pinnedBy = null, frame = 0, last = 0;

  const hot = () => (hover ? [hover] : pinned);
  function paint() {
    const ids = hot();
    svg.classList.toggle("ex-focus", ids.length > 0);
    svg.classList.toggle("ex-names", named || target > 0);
    for (const run of runs) run.el.toggleAttribute("data-ex-hot", ids.includes(run.id));
    for (const label of labels) label.g.toggleAttribute("data-ex-hot", ids.includes(label.id));
    if (panel) {
      for (const button of panel.querySelectorAll("[data-ex-part]")) button.setAttribute("aria-pressed", String(pinnedBy === "part:" + button.dataset.exPart));
      for (const button of panel.querySelectorAll("[data-ex-step]")) button.setAttribute("aria-pressed", String(pinnedBy === "step:" + button.dataset.exStep));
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

  const describe = (id) => { const piece = byId.get(id); return piece ? `<b>${exEsc(piece.name)}</b> · ${exEsc(piece.role)}` : ""; };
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
  const pin = (key, ids) => { if (pinnedBy === key) { pinnedBy = null; pinned = []; } else { pinnedBy = key; pinned = ids; } paint(); };
  svg.addEventListener("click", (event) => {
    const found = event.target.closest && event.target.closest("[data-piece]");
    if (found && byId.has(found.dataset.piece)) pin("part:" + found.dataset.piece, [found.dataset.piece]);
  });
  const api = {
    share: () => share,
    offsetOf: (id) => { const run = runs.find((r) => r.id === id); return run ? [run.lift[0] * share, run.lift[1] * share] : [0, 0]; },
    apart: (on) => { target = on ? 1 : 0; const b = panel && panel.querySelector("[data-ex-apart]"); if (b) { b.setAttribute("aria-pressed", String(on)); b.textContent = on ? b.dataset.on : b.dataset.off; } paint(); },
    names: (on) => { named = on; const b = panel && panel.querySelector("[data-ex-names]"); if (b) b.setAttribute("aria-pressed", String(on)); paint(); },
    focus: (ids) => { pinnedBy = ids.length ? "api" : null; pinned = ids; paint(); },
  };
  if (panel) {
    panel.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-ex-apart")) api.apart(target === 0);
      else if (button.hasAttribute("data-ex-names")) api.names(!named);
      else if (button.dataset.exPart) pin("part:" + button.dataset.exPart, [button.dataset.exPart]);
      else if (button.dataset.exStep) pin("step:" + button.dataset.exStep, steps[Number(button.dataset.exStep)].pieces || []);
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
