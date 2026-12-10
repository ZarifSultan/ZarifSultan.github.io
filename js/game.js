import { recipes } from "./game-data.js";

const root = document.querySelector("[data-game-root]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const alchemyCompletionKey = "portfolio-alchemy-completed-v1";
const initialDoorMarkup = root?.innerHTML || "";

if (root) {
  let roundIndex = 0;
  let choices = {};
  let workshop;
  let brewedElixirs = [];
  let completedBefore = false;

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function makeButton(text, className, onClick) {
    const button = makeElement("button", className, text);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  function makeSvgElement(tag, attributes = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, String(value));
    }
    return element;
  }

  function makeWorkshopSvg() {
    const svg = makeSvgElement("svg", {
      class: "workshop-svg",
      viewBox: "0 0 760 390",
      role: "img",
      "aria-label": "An alchemist's workshop with ingredient jars and a bubbling cauldron",
    });
    const defs = makeSvgElement("defs");
    const wallGradient = makeSvgElement("linearGradient", {
      id: "workshop-wall",
      x1: "0",
      y1: "0",
      x2: "0",
      y2: "1",
    });
    wallGradient.append(
      makeSvgElement("stop", { offset: "0", "stop-color": "#9B8568" }),
      makeSvgElement("stop", { offset: "1", "stop-color": "#66503F" }),
    );
    const liquidGradient = makeSvgElement("linearGradient", {
      id: "workshop-liquid",
      x1: "0",
      y1: "0",
      x2: "1",
      y2: "1",
    });
    liquidGradient.append(
      makeSvgElement("stop", { offset: "0", "stop-color": "#e5bd59" }),
      makeSvgElement("stop", { offset: "1", "stop-color": "#8a3547" }),
    );
    const vignetteGradient = makeSvgElement("radialGradient", {
      id: "workshop-vignette",
      cx: "50%",
      cy: "46%",
      r: "72%",
    });
    vignetteGradient.append(
      makeSvgElement("stop", { offset: "58%", "stop-color": "#ffffff", "stop-opacity": "0" }),
      makeSvgElement("stop", { offset: "100%", "stop-color": "#8f754e", "stop-opacity": "0.2" }),
    );
    const woodGradient = makeSvgElement("linearGradient", {
      id: "workshop-wood",
      x1: "0",
      y1: "0",
      x2: "0",
      y2: "1",
    });
    woodGradient.append(
      makeSvgElement("stop", { offset: "0", "stop-color": "#765038" }),
      makeSvgElement("stop", { offset: "1", "stop-color": "#482d24" }),
    );
    defs.append(wallGradient, liquidGradient, vignetteGradient, woodGradient);
    svg.append(defs);

    const blueprint = makeSvgElement("g", { class: "alchemy-blueprint" });
    blueprint.append(
      makeSvgElement("circle", { cx: 380, cy: 167, r: 98, class: "blueprint-circle" }),
      makeSvgElement("circle", { cx: 380, cy: 167, r: 71, class: "blueprint-circle" }),
      makeSvgElement("path", { d: "m380 70 84 146H296Z", class: "blueprint-triangle" }),
      makeSvgElement("path", { d: "m380 91 76 76-76 76-76-76Z", class: "blueprint-star" }),
      makeSvgElement("path", { d: "M260 165h240M380 48v238", class: "blueprint-crosshair" }),
      makeSvgElement("path", { d: "M535 160l35 20-35 20-35-20Zm-310 0 35 20-35 20-35-20Z", class: "blueprint-diamond" }),
    );
    const wallPatina = makeSvgElement("g", { class: "workshop-wall-patina" });
    wallPatina.append(
      makeSvgElement("path", { d: "M20 74q68-18 126 0t130 0M482 74q72-18 140 0t118 0", class: "wall-aged-seam" }),
      makeSvgElement("path", { d: "M18 238q55-22 118 0m470-4q62-20 134 4", class: "wall-aged-seam" }),
      makeSvgElement("path", { d: "M25 25q42 22 75 0m560 0q-42 22-75 0", class: "wall-aged-stain" }),
      makeSvgElement("ellipse", { cx: 66, cy: 205, rx: 30, ry: 18, class: "wall-aged-stain" }),
      makeSvgElement("ellipse", { cx: 697, cy: 210, rx: 34, ry: 20, class: "wall-aged-stain" }),
    );
    const brickwork = makeSvgElement("g", { class: "workshop-brickwork" });
    const brickSections = [
      { x: 286, y: 36, width: 152 },
      { x: 34, y: 151, width: 148 },
      { x: 590, y: 166, width: 138 },
      { x: 286, y: 238, width: 152 },
    ];
    for (const section of brickSections) {
      let joints = `M${section.x} ${section.y}H${section.x + section.width}`;
      for (let x = section.x + 34; x < section.x + section.width; x += 68) {
        joints += `M${x} ${section.y}v37`;
      }
      joints += `M${section.x} ${section.y + 37}H${section.x + section.width}`;
      brickwork.append(makeSvgElement("path", { d: joints, class: "wall-brick-line" }));
    }

    svg.append(
      makeSvgElement("rect", { width: 760, height: 390, rx: 22, class: "workshop-wall" }),
      wallPatina,
      brickwork,
      blueprint,
      makeSvgElement("rect", { x: 1, y: 1, width: 758, height: 388, rx: 21, class: "workshop-vignette" }),
      makeSvgElement("path", { d: "M0 292h760v98H0Z", class: "workshop-table" }),
      makeSvgElement("path", { d: "M0 314q120-14 240 0t250 0 270 0M0 349q160-13 300 0t260 0 200 0", class: "workshop-wood-grain" }),
      makeSvgElement("path", { d: "M48 125h230M482 125h230", class: "workshop-shelf" }),
      makeSvgElement("path", { d: "M48 218h230M482 218h230", class: "workshop-shelf" }),
      makeSvgElement("path", { d: "M55 118q65-7 125 0m300 0q80-7 170 0M55 211q65-7 125 0m300 0q80-7 170 0", class: "workshop-wood-grain" }),
    );

    const jarSlots = [
      { x: 72, y: 67 },
      { x: 155, y: 67 },
      { x: 220, y: 160 },
      { x: 510, y: 67 },
      { x: 600, y: 67 },
      { x: 665, y: 160 },
    ].sort(() => Math.random() - 0.5);
    const jarRecipes = [
      { id: "moonpetal", color: "#8a3547", shape: "round" },
      { id: "ember-root", color: "#c89c46", shape: "triangle" },
      { id: "silver-dew", color: "#91b5bd", shape: "vial" },
      { id: "sun-thistle", color: "#7b9b58", shape: "hex" },
      { id: "frost-fern", color: "#b28aa0", shape: "round" },
      { id: "whisper-moss", color: "#8a9b70", shape: "triangle" },
    ];
    const jars = jarRecipes.map((jar, index) => ({ ...jar, ...jarSlots[index] }));
    for (const jar of jars) {
      const jarGroup = makeSvgElement("g", { class: "workshop-jar" });
      jarGroup.setAttribute("data-ingredient", jar.id);
      const gradient = makeSvgElement("linearGradient", {
        id: `bottle-${jar.id}`,
        x1: "0",
        y1: "0",
        x2: "1",
        y2: "1",
      });
      gradient.append(
        makeSvgElement("stop", { offset: "0", "stop-color": "#ffffff", "stop-opacity": "0.5" }),
        makeSvgElement("stop", { offset: "0.28", "stop-color": jar.color, "stop-opacity": "0.96" }),
        makeSvgElement("stop", { offset: "1", "stop-color": "#49342d", "stop-opacity": "0.92" }),
      );
      defs.append(gradient);
      const body = jar.shape === "round"
        ? makeSvgElement("ellipse", { cx: jar.x + 21, cy: jar.y + 29, rx: 20, ry: 28, fill: `url(#bottle-${jar.id})`, class: "bottle-body bottle-round" })
        : jar.shape === "triangle"
          ? makeSvgElement("path", { d: `M${jar.x + 21} ${jar.y} ${jar.x + 40} ${jar.y + 58}H${jar.x + 2}Z`, fill: `url(#bottle-${jar.id})`, class: "bottle-body bottle-triangle" })
          : jar.shape === "hex"
            ? makeSvgElement("path", { d: `M${jar.x + 10} ${jar.y}h22l10 10v37l-10 11h-22l-10-11v-37Z`, fill: `url(#bottle-${jar.id})`, class: "bottle-body bottle-hex" })
            : makeSvgElement("path", { d: `M${jar.x + 13} ${jar.y + 4}H${jar.x + 29}V${jar.y + 12}Q${jar.x + 33} ${jar.y + 16} ${jar.x + 33} ${jar.y + 22}V${jar.y + 47}Q${jar.x + 33} ${jar.y + 58} ${jar.x + 21} ${jar.y + 58}Q${jar.x + 9} ${jar.y + 58} ${jar.x + 9} ${jar.y + 47}V${jar.y + 22}Q${jar.x + 9} ${jar.y + 16} ${jar.x + 13} ${jar.y + 12}Z`, fill: `url(#bottle-${jar.id})`, class: "bottle-body bottle-vial" });
      const details = [];
      if (jar.shape === "cylinder") {
        details.push(
          makeSvgElement("rect", { x: jar.x + 5, y: jar.y + 29, width: 32, height: 15, rx: 2, class: "bottle-parchment-label" }),
          makeSvgElement("path", { d: `M${jar.x + 5} ${jar.y + 32}q16 4 32 0m-32 9q16-4 32 0`, class: "bottle-label-tie" }),
        );
      } else if (jar.shape === "round") {
        details.push(
          makeSvgElement("circle", { cx: jar.x + 21, cy: jar.y - 9, r: 5, class: "bottle-wax-seal" }),
        );
      } else if (jar.shape === "square") {
        details.push(
          makeSvgElement("path", { d: `m${jar.x + 21} ${jar.y + 30} 8 7-8 7-8-7Z`, class: "bottle-diamond-label" }),
        );
      } else if (jar.shape === "squat") {
        details.push(
          makeSvgElement("rect", { x: jar.x + 3, y: jar.y + 7, width: 36, height: 8, rx: 2, class: "bottle-brass-lid" }),
        );
      }
      const capParts = [];
      if (jar.shape === "cylinder") {
        capParts.push(
          makeSvgElement("rect", { x: jar.x + 14, y: jar.y - 5, width: 14, height: 7, rx: 2, class: "bottle-cork-cap" }),
          makeSvgElement("path", { d: `M${jar.x + 11} ${jar.y - 6}h20`, class: "bottle-lip" }),
        );
      } else if (jar.shape === "round") {
        capParts.push(
          makeSvgElement("rect", { x: jar.x + 16, y: jar.y - 8, width: 10, height: 9, rx: 2, class: "bottle-cork-cap" }),
          makeSvgElement("path", { d: `M${jar.x + 14} ${jar.y - 9}h14`, class: "bottle-lip" }),
        );
      } else if (jar.shape === "square") {
        capParts.push(
          makeSvgElement("rect", { x: jar.x + 14, y: jar.y - 5, width: 14, height: 5, rx: 1, class: "bottle-glass-lip" }),
          makeSvgElement("path", { d: `M${jar.x + 12} ${jar.y - 6}h18`, class: "bottle-lip" }),
        );
      } else if (jar.shape === "vial") {
        capParts.push(
          makeSvgElement("rect", { x: jar.x + 14, y: jar.y - 7, width: 14, height: 8, rx: 2, class: "bottle-cork-cap" }),
          makeSvgElement("path", { d: `M${jar.x + 12} ${jar.y - 8}h18`, class: "bottle-lip" }),
        );
      } else if (jar.shape === "triangle") {
        capParts.push(
          makeSvgElement("rect", { x: jar.x + 14, y: jar.y - 7, width: 14, height: 8, rx: 2, class: "bottle-cork-cap" }),
          makeSvgElement("path", { d: `M${jar.x + 12} ${jar.y - 8}h18`, class: "bottle-lip" }),
        );
      } else if (jar.shape === "hex") {
        capParts.push(
          makeSvgElement("rect", { x: jar.x + 14, y: jar.y - 5, width: 14, height: 5, rx: 1, class: "bottle-glass-lip" }),
          makeSvgElement("path", { d: `M${jar.x + 12} ${jar.y - 6}h18`, class: "bottle-lip" }),
        );
      }
      jarGroup.append(
        body,
        makeSvgElement("path", { d: `M${jar.x + 12} ${jar.y + 14}q5-7 10 0`, class: "bottle-sheen" }),
        ...details,
        ...capParts,
        makeSvgElement("path", { d: `M${jar.x + 7} ${jar.y + 21}q8 4 15 0m-12 23q7-3 15 0`, class: "bottle-grime" }),
        makeSvgElement("path", { d: `M${jar.x + 29} ${jar.y + 16}l-4 9m8 16-5 8`, class: "bottle-scratch" }),
        makeSvgElement("path", { d: `M${jar.x + 12} ${jar.y + 31}l6 6 12-14`, class: "jar-used-mark" }),
      );
      svg.append(jarGroup);
    }

    const plants = makeSvgElement("g", { class: "workshop-plants" });
    for (const [x, y, scale] of [[43, 244, 0.9], [735, 258, 0.72], [270, 90, 0.52]]) {
      const plant = makeSvgElement("g", {
        class: "workshop-plant",
        transform: `translate(${x} ${y}) scale(${scale})`,
      });
      plant.append(
        makeSvgElement("path", { d: "M-14 40h28l-4 18h-20Z", class: "plant-pot" }),
        makeSvgElement("path", { d: "M0 40V4m0 22-18-14m18 4L17 2m-17 17-11 12m11-4 17 10", class: "plant-stems" }),
        makeSvgElement("path", { d: "M-18 12q-13-8-17 2 9 10 17 2Zm17-6Q8-7 14 2 8 12-1 6Zm-11 25q-11-3-15 6 9 7 15-1Zm10-9q12-8 17 1-8 9-17 2Z", class: "plant-leaves" }),
      );
      plants.append(plant);
    }
    svg.append(plants);

    const leftWorkbench = makeSvgElement("g", { class: "workshop-left-tools" });
    const scale = makeSvgElement("g", { transform: "translate(96 244)", class: "alchemy-scale" });
    scale.append(
      makeSvgElement("path", { d: "M-3 0h6l6 45h-18Z", class: "scale-stand" }),
      makeSvgElement("path", { d: "M-28 45h56", class: "scale-base" }),
      makeSvgElement("path", { d: "M-23 8h46M0 8v22", class: "scale-beam" }),
      makeSvgElement("path", { d: "M-23 8  -34 26m34-18 11 18M23 8 12 26m11-18 11 18", class: "scale-chain" }),
      makeSvgElement("path", { d: "M-43 26q9 8 18 0v9q-9 7-18 0Zm34 0q9 8 18 0v9q-9 7-18 0Z", class: "scale-pan" }),
    );
    const scrolls = makeSvgElement("g", { class: "recipe-scrolls", transform: "translate(145 284)" });
    const scrollOne = makeSvgElement("g", { transform: "rotate(-5)" });
    scrollOne.append(
      makeSvgElement("path", { d: "M0 0h67v28H0q-7-14 0-28Z", class: "scroll-paper" }),
      makeSvgElement("path", { d: "M8 8h40m-40 7h30", class: "scroll-line" }),
      makeSvgElement("text", { x: 54, y: 18, class: "scroll-star" }),
    );
    scrollOne.lastChild.textContent = "✧";
    const scrollTwo = makeSvgElement("g", { transform: "translate(28 17) rotate(7)" });
    scrollTwo.append(
      makeSvgElement("path", { d: "M0 0h65v27H0q-7-13 0-27Z", class: "scroll-paper" }),
      makeSvgElement("path", { d: "M9 8h38m-38 7h29", class: "scroll-line" }),
      makeSvgElement("text", { x: 52, y: 18, class: "scroll-star" }),
    );
    scrollTwo.lastChild.textContent = "✧";
    scrolls.append(scrollOne, scrollTwo);
    const flask = makeSvgElement("g", { class: "alchemy-flask", transform: "translate(218 227)" });
    flask.append(
      makeSvgElement("path", { d: "M-7 0h14v14l23 43q3 8-7 8h-39q-10 0-7-8l23-43V0Z", class: "flask-glass" }),
      makeSvgElement("path", { d: "M-7 0h14m-12 8h10", class: "flask-neck" }),
      makeSvgElement("path", { d: "M-25 46q18 8 42 0l6 11q3 8-7 8h-39q-10 0-7-8Z", class: "flask-liquid" }),
      makeSvgElement("rect", { x: -9, y: -7, width: 18, height: 8, rx: 2, class: "flask-cork" }),
    );
    leftWorkbench.append(scale, scrolls, flask);
    svg.append(leftWorkbench);

    const cauldron = makeSvgElement("g", { class: "workshop-cauldron" });
    cauldron.append(
      makeSvgElement("ellipse", { cx: 380, cy: 323, rx: 112, ry: 18, class: "cauldron-glow" }),
      makeSvgElement("path", { d: "M275 250q10 112 105 112t105-112Z", class: "cauldron-bowl" }),
      makeSvgElement("ellipse", { cx: 380, cy: 250, rx: 106, ry: 25, class: "cauldron-rim" }),
      makeSvgElement("ellipse", { cx: 380, cy: 250, rx: 88, ry: 16, class: "cauldron-liquid" }),
      makeSvgElement("path", { d: "M289 271q-18 25-2 48m184-48q18 25 2 48", class: "cauldron-handle" }),
      makeSvgElement("circle", { cx: 348, cy: 241, r: 5, class: "cauldron-bubble bubble-one" }),
      makeSvgElement("circle", { cx: 408, cy: 238, r: 4, class: "cauldron-bubble bubble-two" }),
      makeSvgElement("circle", { cx: 382, cy: 229, r: 3, class: "cauldron-bubble bubble-three" }),
      makeSvgElement("path", { d: "M350 220q-16-18 2-31m30 30q-12-19 4-36m25 37q-8-16 8-27", class: "cauldron-smoke" }),
    );
    svg.append(cauldron);

    const centerTools = makeSvgElement("g", { class: "workshop-center-tools" });
    centerTools.append(
      makeSvgElement("path", { d: "M238 290h25v18h-25Z M242 290v-10h17v10", class: "measuring-cup" }),
      makeSvgElement("path", { d: "M510 287q17-13 34-4m-30 4 25-18", class: "stirring-spoon" }),
    );
    svg.append(centerTools);

    const slots = makeSvgElement("g", { class: "used-ingredient-slots", "data-used-slots": "" });
    for (let index = 0; index < 2; index += 1) {
      const slot = makeSvgElement("g", { class: "used-ingredient-slot", "data-used-slot": index });
      slot.append(
        makeSvgElement("rect", { x: 285 + index * 110, y: 183, width: 100, height: 28, rx: 8, class: "used-slot-panel" }),
        makeSvgElement("circle", { cx: 298 + index * 110, cy: 197, r: 7, class: "used-slot-bottle" }),
        makeSvgElement("path", { d: `M${295 + index * 110} 197l3 3 6-7`, class: "used-slot-check" }),
        makeSvgElement("text", { x: 311 + index * 110, y: 202, class: "used-slot-name" }),
      );
      slots.append(slot);
    }
    svg.append(slots);

    const rightWorkbench = makeSvgElement("g", { class: "workshop-right-tools" });
    const distillation = makeSvgElement("g", { class: "distillation-set", transform: "translate(555 208)" });
    distillation.append(
      makeSvgElement("circle", { cx: 0, cy: 52, r: 27, class: "round-flask" }),
      makeSvgElement("path", { d: "M-3 78v20M-18 98q18-6 36 0", class: "distillation-stand" }),
      makeSvgElement("path", { d: "M-24 98q24-6 48 0v4q-24 6-48 0Z", class: "distillation-base" }),
      makeSvgElement("ellipse", { cx: 0, cy: 99, rx: 19, ry: 4, class: "distillation-base-ring" }),
      makeSvgElement("path", { d: "M0 25V5q0-8 8-8h8", class: "distillation-tube" }),
      makeSvgElement("path", { d: "M16-3q30 0 30 25v15", class: "distillation-tube" }),
      makeSvgElement("path", { d: "M42 37q8 7 0 15", class: "distillation-tube" }),
      makeSvgElement("path", { d: "M-10 52q10-8 20 0m-16 10q6-5 12 0", class: "flask-bubble" }),
    );
    const mortar = makeSvgElement("g", { class: "mortar-set", transform: "translate(656 296)" });
    mortar.append(
      makeSvgElement("path", { d: "M-25 0q25 12 50 0l-5 25q-20 12-40 0Z", class: "mortar-bowl" }),
      makeSvgElement("path", { d: "M12-9 29-34l6 4-17 26Z", class: "mortar-pestle" }),
    );
    const lantern = makeSvgElement("g", { class: "workshop-lantern", transform: "translate(718 246)" });
    lantern.append(
      makeSvgElement("circle", { cx: 0, cy: 0, r: 30, class: "lantern-glow" }),
      makeSvgElement("path", { d: "M-13 0h26v42h-26Z", class: "lantern-body" }),
      makeSvgElement("path", { d: "M-9 0v-8q9-9 18 0v8m-18 42v6h18v-6", class: "lantern-frame" }),
      makeSvgElement("path", { d: "M0 30c-10-12-2-20 0-30 10 12 9 23 0 30Z", class: "lantern-flame" }),
    );
    rightWorkbench.append(distillation, mortar, lantern);
    svg.append(rightWorkbench);
    const elixirShelf = makeSvgElement("foreignObject", {
      x: 566,
      y: 306,
      width: 184,
      height: 78,
      class: "elixir-shelf-frame",
    });
    const elixirTray = makeElement("div", "elixir-tray");
    elixirTray.setAttribute("data-elixir-tray", "");
    elixirTray.setAttribute("aria-label", "Brewed elixirs");
    elixirShelf.append(elixirTray);
    svg.append(elixirShelf);
    return svg;
  }

  function computeResult(gate, values) {
    const first = Boolean(values[0]);
    const second = Boolean(values[1]);
    if (gate === "AND") return first && second;
    if (gate === "OR") return first || second;
    if (gate === "NOT") return !first;
    return first !== second;
  }

  function truthRows(recipe) {
    const rows = [];
    const combinations = recipe.ingredients.length === 1
      ? [[false], [true]]
      : [[false, false], [true, false], [false, true], [true, true]];
    for (const combination of combinations) {
      rows.push({ inputs: combination, result: computeResult(recipe.gate, combination) });
    }
    return rows;
  }

  function makeTruthTable(recipe) {
    const section = makeElement("section", "truth-table-section");
    const heading = makeElement("h3", "truth-table-title", `Truth table · ${recipe.gate} gate`);
    const table = document.createElement("table");
    table.className = "truth-table";
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    for (const label of recipe.ingredients.map((ingredient) => ingredient.name)) {
      headerRow.append(makeElement("th", "", label));
    }
    headerRow.append(makeElement("th", "", "Potion works"));
    head.append(headerRow);
    const body = document.createElement("tbody");
    for (const row of truthRows(recipe)) {
      const tableRow = document.createElement("tr");
      for (const value of row.inputs) {
        tableRow.append(makeElement("td", "", value ? "Add" : "Skip"));
      }
      tableRow.append(makeElement("td", row.result ? "truth-yes" : "truth-no", row.result ? "Yes" : "No"));
      body.append(tableRow);
    }
    table.append(head, body);
    section.append(heading, table);
    return section;
  }

  function updateProgress() {
    const progress = workshop.querySelector("[data-game-progress]");
    const count = workshop.querySelector("[data-round-count]");
    const completed = Math.min(roundIndex, recipes.length);
    progress.value = completed;
    progress.setAttribute("aria-valuenow", String(completed));
    progress.setAttribute("aria-valuetext", `${completed} of ${recipes.length} rounds complete`);
    count.textContent = `Round ${Math.min(roundIndex + 1, recipes.length)} of ${recipes.length}`;
  }

  function renderElixirTray() {
    const tray = workshop.querySelector("[data-elixir-tray]");
    tray.replaceChildren();
    if (!brewedElixirs.length) {
      tray.append(makeElement("p", "elixir-empty", "No elixirs brewed yet."));
      return;
    }
    for (const elixir of brewedElixirs) {
      const card = makeElement("article", "elixir-card");
      card.style.setProperty("--elixir-tint", elixir.tint);
      card.append(
        makeElement("span", "elixir-vial", "✦"),
        makeElement("div", "elixir-card-copy"),
      );
      const copy = card.querySelector(".elixir-card-copy");
      copy.append(
        makeElement("strong", "", elixir.name),
        makeElement("span", "", `${elixir.gate} · ${elixir.status}`),
      );
      tray.append(card);
    }
  }

  function updateWorkshopIngredientVisuals(recipe) {
    for (const jar of workshop.querySelectorAll("[data-ingredient]")) {
      const isAdded = Boolean(choices[jar.dataset.ingredient]);
      jar.classList.toggle("is-used", isAdded);
      jar.classList.toggle("is-skipped", choices[jar.dataset.ingredient] === false);
    }
  }

  function updateIngredientSlots(recipe) {
    const slots = workshop.querySelectorAll("[data-used-slot]");
    slots.forEach((slot, index) => {
      const ingredient = recipe.ingredients[index];
      slot.hidden = !ingredient;
      if (!ingredient) return;
      const added = Boolean(choices[ingredient.id]);
      slot.classList.toggle("is-used", added);
      slot.querySelector(".used-slot-name").textContent = added ? ingredient.name : "";
    });
  }

  function updateIngredientTrail(recipe) {
    const trail = workshop.querySelector("[data-ingredient-trail]");
    if (!trail) return;
    trail.replaceChildren();
    const added = recipe.ingredients
      .filter((ingredient) => choices[ingredient.id])
      .map((ingredient) => ingredient.name);
    trail.append(makeElement("span", "trail-label", "Current brew"));
    if (!added.length) {
      trail.append(makeElement("span", "trail-empty", "Nothing added yet"));
      return;
    }
    for (const name of added) {
      trail.append(makeElement("span", "ingredient-tag", `✦ ${name}`));
    }
  }

  function animateIngredientUse(name, sourceButton) {
    const flight = makeElement("span", "ingredient-flight", name);
    const containerRect = workshop.getBoundingClientRect();
    const sourceRect = sourceButton.getBoundingClientRect();
    const target = workshop.querySelector(".cauldron-liquid");
    const targetRect = target?.getBoundingClientRect();
    const targetX = targetRect
      ? targetRect.left + (targetRect.width / 2) - containerRect.left
      : containerRect.width / 2;
    const targetY = targetRect
      ? targetRect.top + (targetRect.height / 2) - containerRect.top
      : containerRect.height * 0.62;
    flight.style.left = `${sourceRect.left + (sourceRect.width / 2) - containerRect.left}px`;
    flight.style.top = `${sourceRect.top - containerRect.top}px`;
    flight.style.setProperty("--flight-x", `${targetX}px`);
    flight.style.setProperty("--flight-y", `${targetY}px`);
    workshop.append(flight);
    requestAnimationFrame(() => flight.classList.add("is-flying"));
    window.setTimeout(() => flight.remove(), 750);
  }

  function renderCompletion() {
    workshop.classList.add("game-complete");
    const content = workshop.querySelector("[data-round-content]");
    content.replaceChildren(
      makeWorkshopSvg(),
      makeElement("p", "master-seal", "✦"),
      makeElement("h2", "master-title", "Alchemist Master"),
      makeElement("p", "master-copy", "You read every gate correctly and brought all four potions to life."),
      makeElement("a", "button master-link", "See how I built these gates for real"),
      makeButton("Brew again", "button brew-again", resetGame),
      makeButton("Return to door", "button return-to-door", renderDoor),
    );
    content.querySelector(".master-link").href = "projects.html#project-1";
    renderElixirTray();
    completedBefore = true;
    try {
      window.localStorage.setItem(alchemyCompletionKey, "true");
    } catch (error) {
      console.warn("Could not save Alchemy completion state.", error);
    }
  }

  function renderRound() {
    const recipe = recipes[roundIndex];
    workshop.classList.remove("brew-success", "brew-failure");
    choices = Object.fromEntries(recipe.ingredients.map((ingredient) => [ingredient.id, false]));
    const content = workshop.querySelector("[data-round-content]");
    const ingredientList = makeElement("div", "ingredient-list");
    for (const ingredient of recipe.ingredients) {
      const choice = makeElement("fieldset", "ingredient-choice");
      choice.dataset.ingredient = ingredient.id;
      const legend = makeElement("legend", "", ingredient.name);
      const buttons = makeElement("div", "ingredient-buttons");
      for (const [value, label] of [[true, "Add"], [false, "Skip"]]) {
        const button = makeButton(label, "ingredient-button", () => {
          choices[ingredient.id] = value;
          choice.classList.toggle("is-added", value);
          choice.classList.toggle("is-skipped", !value);
          for (const option of buttons.children) {
            option.setAttribute("aria-pressed", String(option === button));
          }
          updateWorkshopIngredientVisuals(recipe);
          updateIngredientSlots(recipe);
          updateIngredientTrail(recipe);
          if (value) animateIngredientUse(ingredient.name, button);
        });
        button.setAttribute("aria-pressed", String(value === false));
        buttons.append(button);
      }
      choice.append(legend, buttons);
      ingredientList.append(choice);
    }

    const brew = makeButton("Brew", "button brew-button", () => brewRecipe(recipe));
    const details = makeElement("div", "recipe-copy");
    details.append(
      makeElement("p", "recipe-description", recipe.description),
      makeElement("p", "recipe-rule", recipe.rule),
    );
    const roundResult = makeElement("div", "round-result", "");
    roundResult.setAttribute("aria-live", "polite");
    roundResult.setAttribute("aria-atomic", "true");
    const trail = makeElement("div", "ingredient-trail");
    trail.setAttribute("data-ingredient-trail", "");
    content.replaceChildren(
      makeWorkshopSvg(),
      makeElement("h2", "round-title", recipe.title),
      details,
      ingredientList,
      trail,
      brew,
      roundResult,
    );
    updateWorkshopIngredientVisuals(recipe);
    updateIngredientSlots(recipe);
    updateIngredientTrail(recipe);
    updateProgress();
    content.querySelector(".ingredient-button[aria-pressed='true']")?.focus();
  }

  function brewRecipe(recipe) {
    const values = recipe.ingredients.map((ingredient) => choices[ingredient.id]);
    const success = computeResult(recipe.gate, values);
    workshop.classList.remove("brew-success", "brew-failure");
    void workshop.offsetWidth;
    workshop.classList.add(success ? "brew-success" : "brew-failure");
    const result = workshop.querySelector(".round-result");
    result.replaceChildren();
    result.append(makeElement("p", success ? "brew-message success-message" : "brew-message failure-message",
      success ? "The potion works. Gold light rises from the cauldron." : recipe.hint));
    result.append(makeTruthTable(recipe));
    if (success) {
      roundIndex += 1;
      if (!brewedElixirs.some((elixir) => elixir.id === recipe.id)) {
        brewedElixirs.push({
          id: recipe.id,
          name: recipe.title,
          gate: recipe.gate,
          status: "Brewed",
          tint: recipe.gate === "NOT" ? "#91b5bd" : "#c89c46",
        });
        renderElixirTray();
      }
      if (roundIndex < recipes.length) {
        result.append(makeButton("Continue to the next round", "button next-round", renderRound));
      } else {
        result.append(makeButton("Open the master seal", "button next-round", renderCompletion));
      }
      updateProgress();
    }
    result.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" });
  }

  function resetGame() {
    roundIndex = 0;
    brewedElixirs = [];
    completedBefore = false;
    workshop.classList.remove("brew-success", "brew-failure", "game-complete");
    try {
      window.localStorage.removeItem(alchemyCompletionKey);
    } catch (error) {
      console.warn("Could not clear Alchemy completion state.", error);
    }
    renderRound();
  }

  function completedElixirs() {
    return recipes.map((recipe) => ({
      id: recipe.id,
      name: recipe.title,
      gate: recipe.gate,
      status: "Brewed",
      tint: recipe.gate === "NOT" ? "#91b5bd" : "#c89c46",
    }));
  }

  function readCompletionState() {
    try {
      return window.localStorage.getItem(alchemyCompletionKey) === "true";
    } catch (error) {
      console.warn("Could not read Alchemy completion state.", error);
      return false;
    }
  }

  function showCompletedWorkshop() {
    brewedElixirs = completedElixirs();
    roundIndex = 0;
    renderWorkshop();
    roundIndex = recipes.length;
    updateProgress();
    renderCompletion();
  }

  function decorateMasterDoor() {
    const stage = root.querySelector(".game-door-stage");
    if (!stage || stage.classList.contains("is-master-door")) return;
    stage.classList.add("is-master-door");
    const badge = makeElement("span", "master-door-badge", "✦");
    badge.setAttribute("role", "img");
    badge.setAttribute("aria-label", "Alchemist Master");
    badge.title = "Alchemist Master";
    stage.append(badge);
    root.querySelector("[data-open-workshop]").textContent = "Enter again";
  }

  function renderDoor() {
    root.innerHTML = initialDoorMarkup;
    const doorButton = root.querySelector("[data-open-workshop]");
    doorButton?.addEventListener("click", openDoor);
    completedBefore = completedBefore || readCompletionState();
    if (completedBefore) decorateMasterDoor();
  }

  function renderWorkshop() {
    workshop = makeElement("section", "workshop-scene");
    workshop.setAttribute("aria-labelledby", "workshop-title");
    const header = makeElement("header", "workshop-header");
    const title = makeElement("h1", "workshop-title", "Four gates. Four brews.");
    title.id = "workshop-title";
    header.append(
      makeElement("p", "game-kicker", "THE ALCHEMIST'S WORKSHOP"),
      title,
      makeElement("p", "workshop-intro", "Choose Add or Skip for every ingredient, then let the logic decide."),
    );
    const progressRow = makeElement("div", "game-progress-row");
    const progress = document.createElement("progress");
    progress.className = "game-progress";
    progress.max = recipes.length;
    progress.value = 0;
    progress.setAttribute("data-game-progress", "");
    progress.setAttribute("aria-label", "Alchemy rounds completed");
    const count = makeElement("span", "round-count", "");
    count.setAttribute("data-round-count", "");
    const reset = makeButton("Reset", "reset-game", resetGame);
    progressRow.append(progress, count, reset);
    const roundContent = makeElement("div", "round-content");
    roundContent.setAttribute("data-round-content", "");
    workshop.append(header, progressRow, roundContent);
    root.replaceChildren(workshop);
    renderRound();
    renderElixirTray();
  }

  function openDoor() {
    const stage = root.querySelector(".game-door-stage");
    const button = root.querySelector("[data-open-workshop]");
    stage.classList.add("is-opening");
    button.disabled = true;
    button.setAttribute("aria-expanded", "true");
    const shouldRestoreCompletion = completedBefore || readCompletionState();
    completedBefore = shouldRestoreCompletion;
    window.setTimeout(() => {
      if (shouldRestoreCompletion) {
        showCompletedWorkshop();
      } else {
        renderWorkshop();
      }
      root.scrollIntoView({
        block: "start",
        behavior: reducedMotion.matches ? "auto" : "smooth",
      });
    }, reducedMotion.matches ? 0 : 1400);
  }

  try {
    completedBefore = window.localStorage.getItem(alchemyCompletionKey) === "true";
  } catch (error) {
    console.warn("Could not read Alchemy completion state.", error);
    completedBefore = false;
  }
  renderDoor();
}
