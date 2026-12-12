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
  let ingredientFallTimer = 0;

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

  function makeLabAsset(x, y, width, height, crop) {
    const asset = makeSvgElement("svg", {
      x,
      y,
      width,
      height,
      viewBox: crop,
      overflow: "hidden",
      "aria-hidden": "true",
    });
    asset.append(makeSvgElement("image", {
      href: "../images/alchemy-lab-assets.png",
      width: 1536,
      height: 1024,
    }));
    return asset;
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
      { x: 150, y: 160 },
      { x: 220, y: 160 },
      { x: 510, y: 67 },
      { x: 600, y: 67 },
      { x: 665, y: 160 },
    ].sort(() => Math.random() - 0.5);
    const jarRecipes = [
      { id: "moonpetal", crop: "48 50 120 185" },
      { id: "ember-root", crop: "690 55 105 180" },
      { id: "silver-dew", crop: "550 50 90 185" },
      { id: "sun-thistle", crop: "205 60 125 175" },
      { id: "frost-fern", crop: "365 50 125 185" },
      { id: "whisper-moss", crop: "835 55 115 180" },
      { id: "star-anise", crop: "1380 70 115 165" },
    ];
    const jars = jarRecipes.map((jar, index) => ({ ...jar, ...jarSlots[index] }));
    for (const jar of jars) {
      const jarGroup = makeSvgElement("g", { class: "workshop-jar" });
      jarGroup.setAttribute("data-ingredient", jar.id);
      jarGroup.append(makeLabAsset(jar.x, jar.y - 8, 42, 66, jar.crop));
      svg.append(jarGroup);
    }

    const plants = makeSvgElement("g", { class: "workshop-plants" });
    plants.append(
      makeLabAsset(20, 230, 48, 65, "1025 290 130 200"),
      makeLabAsset(706, 244, 48, 55, "1340 300 180 190"),
      makeLabAsset(250, 76, 35, 50, "1190 275 120 215"),
    );
    svg.append(plants);

    const leftWorkbench = makeSvgElement("g", { class: "workshop-left-tools" });
    leftWorkbench.append(
      makeLabAsset(61, 231, 66, 66, "510 515 220 210"),
      makeLabAsset(145, 260, 42, 56, "1090 575 115 150"),
      makeLabAsset(195, 225, 52, 70, "245 320 130 165"),
    );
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
      makeSvgElement("path", { d: "M350 242q-14-14-2-26t0-24", class: "cauldron-smoke smoke-one" }),
      makeSvgElement("path", { d: "M380 240q-12-15 2-28t0-25", class: "cauldron-smoke smoke-two" }),
      makeSvgElement("path", { d: "M410 242q12-14 0-26t2-24", class: "cauldron-smoke smoke-three" }),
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
      slot.append(makeSvgElement("image", {
        x: 312 + index * 78, y: 158, width: 58, height: 58,
        class: "used-slot-image", preserveAspectRatio: "xMidYMid meet",
      }));
      slot.addEventListener("animationend", (event) => {
        if (event.animationName === "ingredient-appear") slot.classList.remove("is-appearing");
        if (event.animationName === "ingredient-fall") slot.classList.remove("is-falling");
      });
      slots.append(slot);
    }
    svg.append(slots);

    const rightWorkbench = makeSvgElement("g", { class: "workshop-right-tools" });
    rightWorkbench.append(
      makeLabAsset(522, 202, 68, 105, "425 265 135 225"),
      makeLabAsset(625, 264, 65, 54, "825 345 160 145"),
      makeLabAsset(693, 230, 48, 78, "745 520 115 205"),
    );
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

  function updateIngredientSlots(recipe) {
    window.clearTimeout(ingredientFallTimer);
    ingredientFallTimer = 0;
    const slots = workshop.querySelectorAll("[data-used-slot]");
    slots.forEach((slot, index) => {
      slot.classList.remove("is-falling");
      const ingredient = recipe.ingredients[index];
      const added = Boolean(ingredient && choices[ingredient.id]);
      const wasHidden = slot.hasAttribute("hidden");
      slot.toggleAttribute("hidden", !added);
      const image = slot.querySelector(".used-slot-image");
      if (added) {
        image.setAttribute("href", `../images/ingredients/${ingredient.id}.png`);
        if (wasHidden && !reducedMotion.matches) slot.classList.add("is-appearing");
      } else {
        slot.classList.remove("is-appearing", "is-falling");
        image.removeAttribute("href");
      }
    });
  }

  function makeIngredientImage(ingredient) {
    const image = makeElement("img", "ingredient-image");
    image.src = `../images/ingredients/${ingredient.id}.png`;
    image.alt = "";
    return image;
  }

  function updateIngredientTrail(recipe) {
    const trail = workshop.querySelector("[data-ingredient-trail]");
    if (!trail) return;
    trail.replaceChildren();
    const added = recipe.ingredients
      .filter((ingredient) => choices[ingredient.id]);
    trail.append(makeElement("span", "trail-label", "Current brew"));
    if (!added.length) {
      trail.append(makeElement("span", "trail-empty", "Nothing added yet"));
      return;
    }
    for (const ingredient of added) {
      const tag = makeElement("span", "ingredient-tag");
      tag.append(makeIngredientImage(ingredient), document.createTextNode(ingredient.name));
      trail.append(tag);
    }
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
          updateIngredientSlots(recipe);
          updateIngredientTrail(recipe);
        });
        button.setAttribute("aria-pressed", String(value === false));
        buttons.append(button);
      }
      choice.append(legend, buttons);
      ingredientList.append(choice);
    }

    const brew = makeButton("Brew", "button brew-button", () => {
      const hadFocus = document.activeElement === brew;
      ingredientList.querySelectorAll("fieldset").forEach((choice) => { choice.disabled = true; });
      brew.disabled = true;
      brew.hidden = true;
      brewRecipe(recipe);
      if (hadFocus) roundResult.focus({ preventScroll: true });
    });
    const details = makeElement("div", "recipe-copy");
    details.append(
      makeElement("p", "recipe-description", recipe.description),
      makeElement("p", "recipe-rule", recipe.rule),
    );
    const roundResult = makeElement("div", "round-result", "");
    roundResult.tabIndex = -1;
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
    updateIngredientSlots(recipe);
    updateIngredientTrail(recipe);
    updateProgress();
    content.querySelector(".ingredient-button[aria-pressed='true']")?.focus();
  }

  function brewRecipe(recipe) {
    const values = recipe.ingredients.map((ingredient) => choices[ingredient.id]);
    const success = computeResult(recipe.gate, values);
    window.clearTimeout(ingredientFallTimer);
    ingredientFallTimer = 0;
    const selectedSlots = workshop.querySelectorAll(".used-ingredient-slot:not([hidden])");
    const hideIngredients = () => {
      selectedSlots.forEach((slot) => {
        slot.setAttribute("hidden", "");
        slot.classList.remove("is-falling");
        slot.querySelector(".used-slot-image").removeAttribute("href");
      });
      ingredientFallTimer = 0;
    };
    if (!reducedMotion.matches) {
      if (selectedSlots.length) {
        workshop.querySelector(".workshop-svg").scrollIntoView({ block: "nearest", behavior: "auto" });
      }
      selectedSlots.forEach((slot) => slot.classList.remove("is-appearing", "is-falling"));
      if (selectedSlots.length) void workshop.getBoundingClientRect();
      selectedSlots.forEach((slot) => slot.classList.add("is-falling"));
      if (selectedSlots.length) ingredientFallTimer = window.setTimeout(hideIngredients, 650);
    } else {
      hideIngredients();
    }
    workshop.querySelectorAll(".ingredient-tag .ingredient-image").forEach((image) => image.remove());
    workshop.classList.remove("brew-success", "brew-failure");
    void workshop.offsetWidth;
    workshop.classList.add(success ? "brew-success" : "brew-failure");
    const result = workshop.querySelector(".round-result");
    result.replaceChildren();
    result.append(makeElement("p", success ? "brew-message success-message" : "brew-message failure-message",
      success ? "The potion works. Gold light rises from the cauldron." : recipe.hint));
    if (!success) {
      result.append(makeButton("Try again", "button retry-brew", () => {
        renderRound();
        renderElixirTray();
      }));
    }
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
    const revealResult = () => {
      if (result.isConnected) {
        result.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" });
      }
    };
    if (selectedSlots.length && !reducedMotion.matches) {
      window.setTimeout(revealResult, 650);
    } else {
      revealResult();
    }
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
