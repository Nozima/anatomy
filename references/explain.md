# Explain mode

A figure in explain mode lets the reader do three things the plain card does not: find out what each piece is, see the pieces come apart, and follow how the thing works step by step. Use it whenever the subject is a device, an appliance, a tool or a machine the reader wants to understand ("how does a 3D printer work", "the anatomy of a flashlight", "what is inside a toaster"), and whenever the user asks for the parts or the pieces. It adds to the figure; every craft rule still holds.

`kit/explain.mjs` does the work. `examples/printer-3d/build.mjs` is the reference for pieces and steps, and `examples/spin-bike/build.mjs` for materials, reference photos and close-ups.

## What the reader gets

- **Hover or tap a piece**: it stays lit while the rest dims, and a tip gives its name and its job in one line.
- **Part names**: a toggle that puts a small boxed name beside every piece. The names are hidden at rest, so the drawing itself stays free of words.
- **Take apart**: a toggle that moves every piece along its own lift and shows the names. Things that join two pieces (cables, belts, a filament) fade out instead of stretching.
- **Parts list** under the card: every piece, numbered, with its name and its job. Hovering a row lights the piece; clicking pins it.
- **How it works** under the card: 3 to 7 steps in the order things happen. Clicking a step lights the pieces that take part in it.

The panel is plain HTML written at build time, so it reads without scripts and prints.

## Writing the pieces and the steps

Do this in workflow step 4, with the parts list, before any geometry.

- **6 to 14 pieces.** A piece is what a person would name when taking the thing apart: "heated bed", "lead screw", "reflector". Group the 40 to 150 drawn parts under them; screws, feet and seams belong to the piece they hold.
- **Every drawn item belongs to exactly one piece.** Anything left outside a piece can't be found by hovering and doesn't dim.
- **Name and role.** The name is one to four words. The role is one line that says what the piece does for the whole, with the true number when there is one ("melts the plastic at about 210 °C and lays it through a 0.4 mm hole"). Not what it is made of, not where it sits.
- **Steps follow the energy, the material or the signal** through the device, from where it enters to what comes out. Each step names the pieces that take part, and every piece appears in at least one step unless it only holds things (a frame, a base).
- **The user's language.** Names, roles, steps, the card's title, hint, caption and the button words (`words`) are all written in the language the user wrote in.
- **Truth.** A role or a step that states a number uses the model's constants, the same ones the readout uses.

## Build

```js
import * as X from "../../kit/explain.mjs";
import { kitScript, explainScript } from "../../scripts/inline-kit.mjs";

const piece = (id, svg, by = [0, 0, 0]) => X.exPiece(id, svg, { lift: k.axisVector(P, by) });

body: [
  piece("base", base()),
  `<g data-part="bed">${piece("bed", bed())}${piece("part", part())}</g>`,   // a moving carrier holds pieces
  piece("gantry", beam(), [0, 0, 20]),
  X.exJoin(belt()),                                                           // joins two pieces: fades when apart
  piece("spool", spool(), [0, 0, 26]),
]

const panel = X.exPanel({ pieces: PIECES, steps: STEPS, words: { apart: "Desmontar", together: "Montar", names: "Nomes das peças", parts: "Peças", steps: "Como funciona" } });
writeFileSync(file, X.exStyle(k.pageHtml({ title, theme, body: plate + panel, script: kitScript() + explainScript() + live })));
```
In the page: `const EX = exMount({ pieces: PIECES, steps: STEPS, onFrame })`, with `PIECES` and `STEPS` written into the live script as JSON.

| Function | What it does |
|---|---|
| `exPiece(id, svg, { lift })` | Wraps a run of markup as a piece. `lift` is a screen offset, `k.axisVector(P, [dx, dy, dz])`. The same id may wrap several runs, each with its own lift (two lead screws that move apart to the left and the right). |
| `exJoin(svg)` | Marks something that joins two pieces. It fades out in the first third of the take-apart. |
| `exPanel({ pieces, steps, words })` | The buttons, the parts list and the steps, as HTML to put after `plateHtml(...)`. |
| `exStyle(html, { materials })` | Adds `EX_CSS` and the materials' looks to a page made by `pageHtml`. |
| `exMat(material, svg)` | Inside a piece, marks parts made of a different material. |
| `exFigure(svg)`, `exInsets(views)` | Wrap the drawing, and show live close-ups of it under the card. |
| `explainScript()` | From `scripts/inline-kit.mjs`: the runtime, to inline after `kitScript()`. |
| `exMount({ pieces, steps, onFrame, seconds })` | Wires hover, tip, names, take-apart and the panel. Returns `{ share(), offsetOf(id), apart(on), names(on), focus(ids) }`. `onFrame(share)` runs every frame while anything is showing or moving. |

## Materials

A device is understood by what it is made of as much as by its shape. In explain mode every piece says what it is made of and why, and the drawing shows it.

- **Declare the materials** the device really uses, 3 to 8 of them: `{ id, name, hue, depth, contrast, why, facts }`. `hue` is the colour of the material itself (painted steel grey, rubber near black, felt beige). `depth` (0 to 90) is how far faces move from paper toward that colour: about 45 for painted metal, 60 for bare cast metal, 80 for black plastic and rubber. `contrast` widens the gap between lit and shaded faces: about 1.3 for metals, 0.5 for matt rubber and foam.
- **Give each piece its main material** with `exPiece(id, svg, { lift, material })` and `material` and `why` in the piece's entry. `why` is one line on that piece's choice ("steel rod, ABS knob, felt pad").
- **Mark the exceptions inside a piece** with `exMat(material, svg)`: rubber feet on a steel bar, an aluminium pedal on a steel crank. For a second colour of the same material (a red knob), wrap by hand with `data-material` and a `style` that overrides `--ex-hue`.
- **Why, in one line per material**: what property earns it its place in this device (dense, so it stores momentum; grips without scratching). Not a catalogue description.
- **Numbers only with a source.** A fact such as a density goes in `facts` only when you looked it up in this session, written with its unit and its range, and the `note` under the list names where the numbers came from. When a value varies too much with the grade to quote one figure, leave it out and say so in the note. Never fill a gap from memory.
- **Say when the materials are typical, not confirmed.** Unless the user gave the maker's specification, the note says these are the usual materials for this kind of device.
- Pass `materials` to `exPanel`, `exMount` and `exStyle(html, { materials })`. The reader gets the material in every tip and parts row, and a materials list whose rows light up everything made of that material.
- Materials replace the single `lit` accent as the way the eye finds things, so leave `lit` off solids in a figure that uses them. Lines and dots stay in the kit's tones.

## Reference photos

Before the parts list, look at the real thing.

- **Find two or three photos** of the device: the user's own if they sent one, otherwise the maker's brochure or product page. Open them and look; a search result you have not seen is not a reference.
- **Write down what you saw** before any geometry: overall layout, what hangs from what, which parts are large, the colours of each group, the small parts a person would recognise (pedals, guards, a screen, a hand wheel).
- **Take the layout and the finish, not the picture.** The figure is your own drawing. Do not trace, do not copy logos, model names or graphics, and never put a photo in the page.
- **Say in the caption** that the drawing is schematic, what it was based on, and what was simplified.

## Close-up views

`exFigure(body)` wraps the drawing, and `exInsets([{ title, text, box }])` puts live close-ups under the card: each is a window onto the same drawing, so it moves and highlights with it. `box` is `[x, y, w, h]` in the figure's units; centre it with `k.iso(point, P)`. Use two to four, on the places where the mechanism does its work and the overview is too small to read: a contact, a transmission, a joint. A cutaway is a different thing: draw the part open in the main figure (see the arcade cabinet).

## Rules

- **Pieces never nest.** A group that moves (a carriage, a gantry, a bed) is a carrier, marked with your own `data-part`, and the pieces sit inside it side by side. The live code moves the carrier; explain mode moves the pieces. Two transforms on one element would overwrite each other.
- **Pieces inside one carrier each carry the whole lift.** If the gantry lifts by 20, the head pieces on it lift by 20 plus their own.
- **Lifts keep the painter's order true.** Lift a piece the way it would really come off, and only in directions that keep it on the same side of its neighbours: straight up for whatever is drawn later, sideways and outward for what stands beside. A piece that would have to pass in front of something drawn after it gets a smaller lift or none. A figure with a recorder and an explode `order` (`craft.md`, section 9) keeps using it; give `exPiece` the same moves.
- **What follows a moving piece follows the lift too.** A clip, a line or a readout that the live code computes from a piece's position adds `EX.offsetOf(id)` (see the lead-screw clip in the printer).
- **Nothing dangles apart.** A line that ended on a piece that has left is wrapped in `exJoin` or belongs to the piece.
- **The pointer identifies.** Hovering the drawing names pieces, so the model is driven by the idle tour and the keyboard, not by pointer position.
- **Words in the drawing are the kit's labels only**, hidden until the reader asks for them. Everything else stays in the card corners, the legend, the caption and the panel.

## Verify

Beside the usual checks:

- Drive every mode and read the shots: `["click", "[data-ex-names]"]`, `["click", "[data-ex-apart]"]`, a step (`["click", "[data-ex-step=\"1\"]"]`), and a hover on the subject. Use a tall viewport (`--height 1700`) so the panel is on screen.
- Run `["lines"]` after the take-apart has settled; it must print `line ends: 0` there too.
- Apart, every piece is clear of its neighbours, nothing is drawn over something nearer, and every label sits beside its own piece without covering another label.
- At 390 px wide the panel is one column and the buttons wrap.
- Read the parts list and the steps as the reader would: could someone who has never seen the device say what each piece is for and what happens first, next and last?
