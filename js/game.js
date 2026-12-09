import { recipes } from "./game-data.js";

const root = document.querySelector("[data-game-root]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (root) {
  let roundIndex = 0;
  let choices = {};
  let workshop;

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
      makeSvgElement("stop", { offset: "0", "stop-color": "#f4e8ce" }),
      makeSvgElement("stop", { offset: "1", "stop-color": "#d8bc91" }),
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
    defs.append(wallGradient, liquidGradient);
    svg.append(defs);

    svg.append(
      makeSvgElement("rect", { width: 760, height: 390, rx: 22, class: "workshop-wall" }),
      makeSvgElement("path", { d: "M0 292h760v98H0Z", class: "workshop-table" }),
      makeSvgElement("path", { d: "M48 120h230M482 120h230", class: "workshop-shelf" }),
      makeSvgElement("path", { d: "M70 86h190m170 0h270", class: "workshop-shelf" }),
    );

    const jars = [
      { x: 78, y: 58, color: "#8a3547", label: "moonpetal" },
      { x: 142, y: 90, color: "#c89c46", label: "ember root" },
      { x: 526, y: 57, color: "#91b5bd", label: "silver dew" },
      { x: 595, y: 89, color: "#7b9b58", label: "sun thistle" },
      { x: 665, y: 57, color: "#b28aa0", label: "frost fern" },
    ];
    for (const jar of jars) {
      const jarGroup = makeSvgElement("g", { class: "workshop-jar" });
      jarGroup.append(
        makeSvgElement("rect", { x: jar.x, y: jar.y, width: 42, height: 58, rx: 8, fill: jar.color }),
        makeSvgElement("rect", { x: jar.x + 8, y: jar.y - 7, width: 26, height: 9, rx: 3, class: "jar-cork" }),
        makeSvgElement("path", { d: `M${jar.x + 8} ${jar.y + 38}h26`, class: "jar-label" }),
      );
      svg.append(jarGroup);
    }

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

  function renderCompletion() {
    workshop.classList.add("game-complete");
    const content = workshop.querySelector("[data-round-content]");
    content.replaceChildren(
      makeElement("p", "master-seal", "✦"),
      makeElement("h2", "master-title", "Alchemist Master"),
      makeElement("p", "master-copy", "You read every gate correctly and brought all four potions to life."),
      makeElement("a", "button master-link", "See how I built these gates for real"),
    );
    content.querySelector(".master-link").href = "projects.html";
  }

  function renderRound() {
    const recipe = recipes[roundIndex];
    workshop.classList.remove("brew-success", "brew-failure");
    choices = Object.fromEntries(recipe.ingredients.map((ingredient) => [ingredient.id, false]));
    const content = workshop.querySelector("[data-round-content]");
    const ingredientList = makeElement("div", "ingredient-list");
    for (const ingredient of recipe.ingredients) {
      const choice = makeElement("fieldset", "ingredient-choice");
      const legend = makeElement("legend", "", ingredient.name);
      const buttons = makeElement("div", "ingredient-buttons");
      for (const [value, label] of [[true, "Add"], [false, "Skip"]]) {
        const button = makeButton(label, "ingredient-button", () => {
          choices[ingredient.id] = value;
          for (const option of buttons.children) {
            option.setAttribute("aria-pressed", String(option === button));
          }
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
    content.replaceChildren(
      makeWorkshopSvg(),
      makeElement("h2", "round-title", recipe.title),
      details,
      ingredientList,
      brew,
      roundResult,
    );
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
    workshop.classList.remove("brew-success", "brew-failure", "game-complete");
    renderRound();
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
  }

  function openDoor() {
    const stage = root.querySelector(".game-door-stage");
    const button = root.querySelector("[data-open-workshop]");
    stage.classList.add("is-opening");
    button.disabled = true;
    button.setAttribute("aria-expanded", "true");
    window.setTimeout(renderWorkshop, reducedMotion.matches ? 0 : 850);
  }

  const doorButton = root.querySelector("[data-open-workshop]");
  if (doorButton) {
    doorButton.addEventListener("click", openDoor);
  }
}
