import { getState } from "./state.js";
import { journeyFinale, journeyStops, walkText } from "./about-data.js";

const content = document.querySelector("[data-journey-walk]");
const fallback = document.querySelector("[data-about-fallback]");

if (content && fallback) {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mapMobile = window.matchMedia("(max-width: 600px)");
  const worldWidth = 2000;
  const characterStart = 120;
  const characterGoal = 1780;
  const journeyProgressKey = "portfolio-journey-progress-v1";
  let memoryJourneyProgress = { visitedIds: [], completed: false };
  const savedJourneyProgress = readJourneyProgress();
  const visited = new Set(savedJourneyProgress.visitedIds
    .map((id) => journeyStops.findIndex((stop) => stop.id === id))
    .filter((index) => index >= 0));
  let journeyCompleted = savedJourneyProgress.completed
    && journeyStops.length > 0
    && journeyStops.every((_, index) => visited.has(index));
  let stage = "";
  let position = 0;
  let direction = 0;
  let activeKey = "";
  let animationFrame = 0;
  let autoTimer = 0;
  let autoWalking = false;
  let doorReached = false;
  let characterElement;
  let characterAnimator;
  let exploreProgress;
  let corridorViewport;
  let corridorWall;
  let corridorBack;
  let corridorFront;
  let progressBar;
  let liveAnnouncement;
  let autoButton;
  let walkingScreen;
  let pressedWalkButton = null;
  let pressedWalkDirection = 0;
  let pointerHoldTimer = 0;
  let pointerWalkStarted = false;
  let journeyCard;
  let journeyCount;
  let journeyTitle;
  let journeyDetails;
  let lastStoryTrigger = null;
  let doorLockedMessage;
  let leftWalkButton;
  let rightWalkButton;
  let heldStepTimer = 0;
  let mapSvg;
  let mapScreen;
  let mapRoutePoints = [];
  let mapMarker;
  let mapWalkFrame = 0;
  let mapWalkIndex = 0;
  let mapWalkWaiting = false;
  let mapAnnouncement;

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

  function readJourneyProgress() {
    try {
      const stored = window.localStorage.getItem(journeyProgressKey);
      if (!stored) return memoryJourneyProgress;

      const parsed = JSON.parse(stored);
      if (
        !parsed
        || typeof parsed !== "object"
        || !Array.isArray(parsed.visitedIds)
        || typeof parsed.completed !== "boolean"
      ) {
        throw new TypeError("Saved journey progress has an invalid shape.");
      }

      const visitedIds = [...new Set(parsed.visitedIds
        .filter((id) => journeyStops.some((stop) => stop.id === id)))];
      const completed = parsed.completed
        && journeyStops.length > 0
        && journeyStops.every((stop) => visitedIds.includes(stop.id));
      memoryJourneyProgress = { visitedIds, completed };
      return memoryJourneyProgress;
    } catch (error) {
      console.warn("Could not load saved journey progress; using in-memory progress.", error);
      return memoryJourneyProgress;
    }
  }

  function saveJourneyProgress() {
    memoryJourneyProgress = {
      visitedIds: [...visited]
        .filter((index) => journeyStops[index])
        .map((index) => journeyStops[index].id),
      completed: journeyCompleted,
    };

    try {
      window.localStorage.setItem(journeyProgressKey, JSON.stringify(memoryJourneyProgress));
    } catch (error) {
      console.warn("Could not save journey progress; keeping it in memory.", error);
    }
  }

  function resetJourneyProgress() {
    visited.clear();
    journeyCompleted = false;
    saveJourneyProgress();
  }

  function formatExploreProgress() {
    return walkText.exploreProgress
      .replace("{visited}", String(visited.size))
      .replace("{total}", String(journeyStops.length));
  }

  function hasReadAllJourneyStories() {
    return journeyStops.length > 0 && journeyStops.every((_, index) => visited.has(index));
  }

  function populateJourneyDetails(container, stop) {
    container.replaceChildren();
    container.classList.toggle("has-timeline", Boolean(stop.timeline));

    if (stop.intro) {
      container.append(makeElement("p", "journey-intro", stop.intro));
    }

    if (stop.timeline) {
      for (const year of stop.timeline) {
        const section = makeElement("section", "journey-year");
        section.append(makeElement("h3", "", year.year));
        const details = makeElement("ul", "");
        for (const detail of year.details) details.append(makeElement("li", "", detail));
        section.append(details);
        container.append(section);
      }
    } else {
      for (const detail of stop.paragraphs) {
        container.append(makeElement("p", "", detail));
      }
    }
  }

  function makeSvgElement(tag, attributes = {}) {
    const element = document.createElementNS(svgNamespace, tag);
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, String(value));
    }
    return element;
  }

  function bindJourneyStory(element, stop, index) {
    element.classList.add("journey-story-trigger");
    element.setAttribute("role", "button");
    element.setAttribute("tabindex", "0");
    element.setAttribute("aria-label", `Read story: ${stop.title}`);
    element.setAttribute("aria-controls", "journey-story-card");

    const openStory = () => {
      if (stage !== "walking" || doorReached) return;
      lastStoryTrigger = element;
      showJourneyStop(stop, index);
    };
    element.addEventListener("click", openStory);
    element.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openStory();
    });
  }

  function replaceContent(element) {
    content.replaceChildren(element);
  }

  function addMapText(svg, text, x, y, className, anchor = "middle") {
    const label = makeSvgElement("text", {
      x,
      y,
      class: className,
      "text-anchor": anchor,
    });
    label.textContent = text;
    svg.append(label);
  }

  function addCastleGradients(svg) {
    const defs = makeSvgElement("defs");
    const gradients = [
      ["castle-stone-front", "#d0c2a8", "#8d7e67"],
      ["castle-stone-side", "#847662", "#484239"],
      ["castle-stone-top", "#e0d2b7", "#a99a7e"],
      ["castle-roof-front", "#76838a", "#35414a"],
      ["castle-roof-side", "#4d5961", "#222b31"],
      ["castle-roof-top", "#91999a", "#53616a"],
      ["castle-ground", "#c5b697", "#82745e"],
      ["castle-window", "#142a3a", "#78909c"],
    ];

    for (const [id, start, end] of gradients) {
      const gradient = makeSvgElement("linearGradient", {
        id,
        x1: "0%",
        y1: "0%",
        x2: "0%",
        y2: "100%",
      });
      gradient.append(
        makeSvgElement("stop", { offset: "0%", "stop-color": start }),
        makeSvgElement("stop", { offset: "100%", "stop-color": end }),
      );
      defs.append(gradient);
    }
    svg.append(defs);
  }

  function addOwl(parent, x, y, scale = 1) {
    const owl = makeSvgElement("g", {
      class: "fantasy-owl",
      transform: `translate(${x} ${y}) scale(${scale})`,
      "aria-hidden": "true",
    });
    owl.append(makeSvgElement("image", {
      x: -22,
      y: -40,
      width: 44,
      height: 56,
      href: "../images/owl-sprite.png",
      preserveAspectRatio: "xMidYMid meet",
      class: "corridor-sprite corridor-owl-sprite",
    }));
    parent.append(owl);
    return;
    /*
    owl.append(
      makeSvgElement("path", {
        d: "M-13-7-19-26-5-17Q0-21 5-17L19-26 13-7",
        class: "owl-tufts",
      }),
      makeSvgElement("ellipse", { cx: 0, cy: 8, rx: 17, ry: 24, class: "owl-body" }),
      makeSvgElement("path", {
        d: "M-5 1C-27-9-27 21-10 29l10-7ZM5 1c22-10 22 20 5 28L0 22Z",
        class: "owl-wings",
      }),
      makeSvgElement("circle", { cx: -7, cy: -6, r: 8, class: "owl-face" }),
      makeSvgElement("circle", { cx: 7, cy: -6, r: 8, class: "owl-face" }),
      makeSvgElement("circle", { cx: -7, cy: -6, r: 3, class: "owl-eye" }),
      makeSvgElement("circle", { cx: 7, cy: -6, r: 3, class: "owl-eye" }),
      makeSvgElement("path", { d: "m-3 1 3 6 3-6Z", class: "owl-beak" }),
      makeSvgElement("path", { d: "M-8 31v6m16-6v6m-13 0h8m2 0h8", class: "owl-feet" }),
      makeSvgElement("path", {
        d: "M-12 8q5 4 9 2m6 0q4 2 9-2m-18 7q5 4 9 2m1 0q4 2 9-2",
        class: "owl-feather-lines",
      }),
    );
    parent.append(owl);
    */
  }

  function drawLegacyCastle(svg, mobile) {
    const castle = makeSvgElement("g", { class: "map-castle" });
    if (mobile) {
      castle.append(
        makeSvgElement("path", { d: "M24 134 210 42 396 134v568L210 824 24 702Z", class: "castle-ground-shadow" }),
        makeSvgElement("path", { d: "M48 143 210 70 372 143v535L210 785 48 678Z", class: "castle-courtyard" }),
        makeSvgElement("path", { d: "M24 134 66 153v510L24 702ZM396 134l-42 19v510l42 39Z", class: "castle-wall-side" }),
        makeSvgElement("path", { d: "M48 143 210 70l162 73v62L210 130 48 205Z", class: "castle-wall-top" }),
        makeSvgElement("path", { d: "M48 678 210 785l162-107v35L210 824 48 713Z", class: "castle-wall-front" }),
        makeSvgElement("path", { d: "M105 240 210 194l105 46v112l-105 48-105-48Z", class: "castle-wall-side" }),
        makeSvgElement("path", { d: "M210 194 315 240v112l-105 48Z", class: "castle-wall-front" }),
        makeSvgElement("path", { d: "m105 240 105-52 105 52-105 51Z", class: "castle-roof-top" }),
      );
      addLegacyTower(castle, 82, 244, 0.62);
      addLegacyTower(castle, 338, 244, 0.62);
      addLegacyTower(castle, 82, 505, 0.48);
      addLegacyTower(castle, 338, 610, 0.48);
      addLegacyTower(castle, 210, 178, 0.88);
    } else {
      castle.append(
        makeSvgElement("path", { d: "M24 258 380 144 736 258 380 414Z", class: "castle-ground-shadow" }),
        makeSvgElement("path", { d: "M54 260 380 166 706 260 380 390Z", class: "castle-courtyard" }),
        makeSvgElement("path", { d: "M54 260 105 245v96l-51 19ZM706 260l-51-15v96l51 19Z", class: "castle-wall-side" }),
        makeSvgElement("path", { d: "M105 245 245 207v96l-140 38ZM515 207l140 38v96l-140-38Z", class: "castle-wall-front" }),
        makeSvgElement("path", { d: "M105 245 245 207l-18-32-140 42ZM515 207l140 38-18-30-140-40Z", class: "castle-wall-top" }),
        makeSvgElement("path", { d: "M245 207 380 164l135 43v127l-135 52-135-52Z", class: "castle-wall-side" }),
        makeSvgElement("path", { d: "M380 164 515 207v127l-135 52Z", class: "castle-wall-front" }),
        makeSvgElement("path", { d: "m245 207 135-54 135 54-135 53Z", class: "castle-roof-top" }),
      );
      addLegacyTower(castle, 132, 218, 0.9);
      addLegacyTower(castle, 628, 218, 0.9);
      addLegacyTower(castle, 275, 208, 0.65);
      addLegacyTower(castle, 485, 208, 0.65);
      addLegacyTower(castle, 380, 187, 1.08);
    }
    svg.append(castle);
  }

  function addLegacyTower(parent, x, y, scale = 1) {
    const tower = makeSvgElement("g", {
      class: "castle-tower",
      transform: `translate(${x} ${y}) scale(${scale})`,
    });
    tower.append(
      makeSvgElement("path", { d: "M-30 0 0-13v96l-30-11Z", class: "castle-tower-side" }),
      makeSvgElement("path", { d: "M0-13 30 0v96L0 83Z", class: "castle-tower-front" }),
      makeSvgElement("path", { d: "M-34 0 0-19v-49l-34 22Z", class: "castle-roof-side" }),
      makeSvgElement("path", { d: "M0-19 34 0v-46L0-68Z", class: "castle-roof-front" }),
      makeSvgElement("path", { d: "m-34-46 34-22 34 22L0-27Z", class: "castle-roof-top" }),
      makeSvgElement("rect", { x: -19, y: 17, width: 12, height: 25, rx: 6, class: "castle-window" }),
      makeSvgElement("rect", { x: 7, y: 15, width: 12, height: 25, rx: 6, class: "castle-window" }),
      makeSvgElement("rect", { x: 7, y: 54, width: 12, height: 21, rx: 6, class: "castle-window" }),
      makeSvgElement("path", { d: "M0-68v-25l22 8v14L0-78Z", class: "castle-flag" }),
    );
    parent.append(tower);
  }

  function drawMap(svg) {
    const mobile = mapMobile.matches;
    const towers = mobile
      ? [
          { x: 210, y: 251, labelX: 210, labelY: 278, anchor: "middle" },
          { x: 82, y: 296, labelX: 125, labelY: 311, anchor: "start" },
          { x: 338, y: 296, labelX: 295, labelY: 337, anchor: "end" },
          { x: 82, y: 545, labelX: 125, labelY: 560, anchor: "start" },
          { x: 338, y: 660, labelX: 338, labelY: 687, anchor: "middle" },
        ]
      : [
          { x: 132, y: 293, labelX: 132, labelY: 319, anchor: "middle" },
          { x: 275, y: 262, labelX: 275, labelY: 288, anchor: "middle" },
          { x: 380, y: 277, labelX: 380, labelY: 303, anchor: "middle" },
          { x: 485, y: 262, labelX: 485, labelY: 288, anchor: "middle" },
          { x: 628, y: 293, labelX: 628, labelY: 319, anchor: "middle" },
        ];
    const route = makeSvgElement("path", {
      d: towers.map(({ x, y }, index) => `${index ? "L" : "M"}${x} ${y}`).join(" "),
      class: "map-route",
    });
    svg.replaceChildren();
    svg.setAttribute("viewBox", mobile ? "0 0 420 850" : "0 0 760 420");
    addCastleGradients(svg);
    addMapSurroundings(svg, mobile);
    drawLegacyCastle(svg, mobile);
    svg.append(route);
    journeyStops.forEach((stop, index) => {
      const { labelX, labelY, anchor } = towers[index];
      addMapText(svg, stop.title, labelX, labelY, "map-landmark-label", anchor);
    });
    const finalDoor = towers[journeyStops.length];
    addMapText(svg, "Final door", finalDoor.labelX, finalDoor.labelY, "map-landmark-label", finalDoor.anchor);
  }

  function isoProject(point, mobile) {
    const angle = Math.PI / 6;
    const scale = mobile ? 2.1 : 2.6;
    const origin = mobile ? { x: 210, y: 160 } : { x: 380, y: 145 };
    return {
      x: ((point.x - point.y) * Math.cos(angle) * scale) + origin.x,
      y: ((point.x + point.y) * Math.sin(angle) * scale) - (point.z * scale) + origin.y,
    };
  }

  function buildCastleModel() {
    const model = {
      boxes: [],
      roofs: [],
      windows: [],
      gates: [],
      flags: [],
      landmarks: [],
    };
    const addBox = (box) => model.boxes.push(box);
    const towers = [
      { title: "School No. 171", x: 9, y: 31, width: 15, depth: 15, height: 28, labelOffset: { x: -18, y: -8 } },
      { title: "Competitions", x: 31, y: 31, width: 15, depth: 15, height: 25, labelOffset: { x: -8, y: -29 } },
      { title: "School life", x: 48, y: 28, width: 21, depth: 19, height: 42, labelOffset: { x: 14, y: -43 } },
      { title: "State exam", x: 71, y: 31, width: 15, depth: 15, height: 25, labelOffset: { x: 32, y: -27 } },
      { title: "Final door", x: 92, y: 31, width: 16, depth: 16, height: 30, final: true, labelOffset: { x: 48, y: -8 } },
    ];

    addBox({ x: 5, y: 4, width: 106, depth: 5, height: 11, type: "wall" });
    addBox({ x: 4, y: 70, width: 45, depth: 6, height: 12, type: "wall" });
    addBox({ x: 67, y: 70, width: 45, depth: 6, height: 12, type: "wall" });
    addBox({ x: 4, y: 4, width: 6, depth: 72, height: 10, type: "wall" });
    addBox({ x: 106, y: 4, width: 6, depth: 72, height: 10, type: "wall" });

    towers.forEach((tower, towerIndex) => {
      addBox({
        x: tower.x,
        y: tower.y,
        width: tower.width,
        depth: tower.depth,
        height: tower.height,
        type: "tower",
        towerIndex,
      });
      model.roofs.push({
        x: tower.x,
        y: tower.y,
        width: tower.width,
        depth: tower.depth,
        z: tower.height,
        height: tower.final ? 13 : 11,
        towerIndex,
      });
      addTowerBattlements(model, tower, towerIndex);
      addTowerWindows(model, tower, towerIndex);
      model.landmarks.push({
        title: tower.title,
        x: tower.x + (tower.width / 2),
        y: tower.y + (tower.depth / 2),
        z: tower.height + (tower.final ? 14 : 12),
        routePoint: { x: tower.x + (tower.width / 2), y: 57, z: 0 },
        pointerPoint: { x: tower.x + (tower.width / 2), y: tower.y + tower.depth, z: 2 },
        labelOffset: tower.labelOffset,
        towerIndex,
        final: Boolean(tower.final),
      });
      if (tower.final) {
        model.gates.push({
          x: tower.x + 3,
          y: tower.y + tower.depth + 0.02,
          width: tower.width - 6,
          height: 19,
          towerIndex,
          final: true,
        });
      }
      model.flags.push({
        x: tower.x + tower.width / 2,
        y: tower.y + tower.depth / 2,
        z: tower.height + (tower.final ? 13 : 11),
        towerIndex,
      });
    });

    model.gates.push({ x: 51, y: 76.02, width: 15, height: 12, final: false });
    return model;
  }

  function addTowerBattlements(model, tower, towerIndex) {
    const z = tower.height;
    for (let x = tower.x + 1; x < tower.x + tower.width - 1; x += 5) {
      model.boxes.push({
        x, y: tower.y, width: 3, depth: 3, height: 3, z, type: "battlement", towerIndex,
      });
      model.boxes.push({
        x,
        y: tower.y + tower.depth - 3,
        width: 3,
        depth: 3,
        height: 3,
        z,
        type: "battlement",
        towerIndex,
      });
    }
    for (let y = tower.y + 4; y < tower.y + tower.depth - 3; y += 5) {
      model.boxes.push({
        x: tower.x, y, width: 3, depth: 3, height: 3, z, type: "battlement", towerIndex,
      });
      model.boxes.push({
        x: tower.x + tower.width - 3,
        y,
        width: 3,
        depth: 3,
        height: 3,
        z,
        type: "battlement",
        towerIndex,
      });
    }
  }

  function addTowerWindows(model, tower, towerIndex) {
    for (const z of [10, 21]) {
      model.windows.push({
        plane: "y",
        x: tower.x + (tower.width * 0.34),
        y: tower.y + tower.depth + 0.03,
        z,
        width: 3.2,
        height: 7,
        towerIndex,
      });
    }
    model.windows.push({
      plane: "x",
      x: tower.x - 0.03,
      y: tower.y + (tower.depth * 0.38),
      z: 12,
      width: 3,
      height: 7,
      towerIndex,
    });
  }

  function addIsoLabel(svg, landmark, number, project) {
    const labelPoint = project({ x: landmark.x, y: landmark.y, z: landmark.z });
    const pointerPoint = project(landmark.pointerPoint);
    labelPoint.x += landmark.labelOffset?.x || 0;
    labelPoint.y += landmark.labelOffset?.y || 0;
    const width = Math.max(108, (landmark.title.length * 7.1) + 24);
    const height = 28;
    const group = makeSvgElement("g", { class: "castle-label-group" });
    group.append(
      makeSvgElement("line", {
        x1: pointerPoint.x,
        y1: pointerPoint.y,
        x2: labelPoint.x,
        y2: labelPoint.y + (height / 2),
        class: "castle-label-pointer",
      }),
      makeSvgElement("rect", {
        x: labelPoint.x - (width / 2),
        y: labelPoint.y - height,
        width,
        height,
        rx: 8,
        class: "castle-label-tag",
      }),
      makeSvgElement("text", {
        x: labelPoint.x,
        y: labelPoint.y - 10,
        class: "castle-label-text",
        "text-anchor": "middle",
      }),
    );
    group.lastChild.textContent = `${number}. ${landmark.title}`;
    svg.append(group);
  }

  function drawIsometricCastle(svg, mobile) {
    const model = buildCastleModel();
    const project = (point) => isoProject(point, mobile);
    svg.setAttribute("viewBox", mobile ? "0 0 420 430" : "0 0 760 430");
    addCastleGradients(svg);
    addMapSurroundings(svg, mobile);

    const ground = [
      project({ x: 0, y: 0, z: 0 }),
      project({ x: 116, y: 0, z: 0 }),
      project({ x: 116, y: 80, z: 0 }),
      project({ x: 0, y: 80, z: 0 }),
    ];
    svg.append(
      makeSvgElement("polygon", {
        points: ground.map((point) => `${point.x},${point.y}`).join(" "),
        class: "castle-courtyard",
      }),
      makeSvgElement("ellipse", {
        cx: project({ x: 56, y: 43, z: 0 }).x,
        cy: project({ x: 56, y: 43, z: 0 }).y + 9,
        rx: mobile ? 145 : 220,
        ry: mobile ? 16 : 22,
        class: "castle-iso-shadow",
      }),
    );

    const faces = [];
    for (const box of model.boxes) addIsoBoxFaces(faces, box, project);
    for (const roof of model.roofs) addIsoRoofFaces(faces, roof, project);
    faces.sort((first, second) => first.depth - second.depth || first.order - second.order);
    for (const face of faces) {
      const polygon = makeSvgElement("polygon", {
        points: face.points.map((point) => `${point.x},${point.y}`).join(" "),
        class: face.className,
      });
      if (face.towerIndex !== undefined) {
        polygon.classList.add("castle-tower-part");
        polygon.setAttribute("data-tower-index", String(face.towerIndex));
      }
      svg.append(polygon);
    }
    for (const window of model.windows) {
      const polygon = makeSvgElement("polygon", {
        points: projectWindow(window, project).map((point) => `${point.x},${point.y}`).join(" "),
        class: "castle-iso-window",
      });
      polygon.classList.add("castle-tower-part");
      polygon.setAttribute("data-tower-index", String(window.towerIndex));
      svg.append(polygon);
    }
    for (const gate of model.gates) {
      const points = projectWindow({
        plane: "y",
        x: gate.x,
        y: gate.y,
        z: 0,
        width: gate.width,
        height: gate.height,
      }, project);
      const polygon = makeSvgElement("polygon", {
        points: points.map((point) => `${point.x},${point.y}`).join(" "),
        class: gate.final ? "castle-iso-gate castle-final-gate" : "castle-iso-gate",
      });
      if (gate.towerIndex !== undefined) {
        polygon.classList.add("castle-tower-part");
        polygon.setAttribute("data-tower-index", String(gate.towerIndex));
      }
      svg.append(polygon);
    }
    for (const flag of model.flags) {
      addModelFlag(svg, flag, project);
    }
    for (const landmark of model.landmarks) {
      const footprint = [
        project({ x: landmark.x - 7, y: landmark.y - 7, z: 0 }),
        project({ x: landmark.x + 7, y: landmark.y - 7, z: 0 }),
        project({ x: landmark.x + 7, y: landmark.y + 7, z: 0 }),
        project({ x: landmark.x - 7, y: landmark.y + 7, z: 0 }),
      ];
      const overlay = makeSvgElement("polygon", {
        points: footprint.map((point) => `${point.x},${point.y}`).join(" "),
        class: "castle-interactive-tower",
        "data-tower-index": landmark.towerIndex,
        role: "button",
        tabindex: "0",
        "aria-label": `Read story: ${landmark.title}`,
      });
      overlay.append(makeSvgElement("title", {}));
      overlay.lastChild.textContent = landmark.title;
      svg.append(overlay);
    }
    const bridge = projectWindow({
      plane: "y",
      x: 51,
      y: 76,
      z: 0.4,
      width: 15,
      height: 0.8,
    }, project);
    svg.append(makeSvgElement("polygon", {
      points: bridge.map((point) => `${point.x},${point.y}`).join(" "),
      class: "castle-drawbridge",
    }));
    return {
      project,
      drawbridge: svg.querySelector(".castle-drawbridge"),
      landmarks: model.landmarks.map((landmark) => ({
        ...landmark,
        routePoint: project(landmark.routePoint),
      })),
    };
  }

  function addModelFlag(svg, flag, project) {
    const poleBottom = project({ x: flag.x, y: flag.y, z: flag.z });
    const poleTop = project({ x: flag.x, y: flag.y, z: flag.z + 11 });
    const group = makeSvgElement("g", {
      class: "castle-model-flag castle-tower-part",
      "data-tower-index": flag.towerIndex,
    });
    group.append(
      makeSvgElement("line", {
        x1: poleBottom.x,
        y1: poleBottom.y,
        x2: poleTop.x,
        y2: poleTop.y,
        class: "castle-flag-pole",
      }),
      makeSvgElement("path", {
        d: `M${poleTop.x} ${poleTop.y}l16 5-16 7Z`,
        class: "castle-flag-cloth",
      }),
    );
    svg.append(group);
  }

  function addIsoBoxFaces(faces, box, project) {
    const z = box.z || 0;
    const top = z + box.height;
    const xFace = [
      project({ x: box.x, y: box.y, z }),
      project({ x: box.x, y: box.y + box.depth, z }),
      project({ x: box.x, y: box.y + box.depth, z: top }),
      project({ x: box.x, y: box.y, z: top }),
    ];
    const yFace = [
      project({ x: box.x, y: box.y, z }),
      project({ x: box.x + box.width, y: box.y, z }),
      project({ x: box.x + box.width, y: box.y, z: top }),
      project({ x: box.x, y: box.y, z: top }),
    ];
    const topFace = [
      project({ x: box.x, y: box.y, z: top }),
      project({ x: box.x + box.width, y: box.y, z: top }),
      project({ x: box.x + box.width, y: box.y + box.depth, z: top }),
      project({ x: box.x, y: box.y + box.depth, z: top }),
    ];
    const tower = box.type === "tower" || box.type === "battlement";
    const topClass = box.type === "battlement"
      ? "castle-tower-front"
      : tower
        ? "castle-roof-top"
        : "castle-wall-top";
    faces.push(
      {
        points: xFace,
        className: tower ? "castle-tower-side" : "castle-wall-side",
        depth: box.x + box.y + 0.2,
        order: 0,
        towerIndex: box.towerIndex,
      },
      {
        points: yFace,
        className: tower ? "castle-tower-front" : "castle-wall-front",
        depth: box.x + box.y + box.depth,
        order: 1,
        towerIndex: box.towerIndex,
      },
      {
        points: topFace,
        className: topClass,
        depth: box.x + box.y + box.depth + 0.4,
        order: 2,
        towerIndex: box.towerIndex,
      },
    );
  }

  function addIsoRoofFaces(faces, roof, project) {
    const z = roof.z + roof.height;
    const peak = project({ x: roof.x + roof.width / 2, y: roof.y + roof.depth / 2, z });
    const frontLeft = project({ x: roof.x, y: roof.y, z: roof.z });
    const frontRight = project({ x: roof.x + roof.width, y: roof.y, z: roof.z });
    const backRight = project({ x: roof.x + roof.width, y: roof.y + roof.depth, z: roof.z });
    const backLeft = project({ x: roof.x, y: roof.y + roof.depth, z: roof.z });
    faces.push(
      {
        points: [frontLeft, frontRight, peak],
        className: "castle-roof-front",
        depth: roof.x + roof.y + 0.1,
        order: 0,
        towerIndex: roof.towerIndex,
      },
      {
        points: [frontRight, backRight, peak],
        className: "castle-roof-side",
        depth: roof.x + roof.y + roof.depth,
        order: 1,
        towerIndex: roof.towerIndex,
      },
      {
        points: [backRight, backLeft, peak],
        className: "castle-roof-side",
        depth: roof.x + roof.y + roof.depth + 0.2,
        order: 2,
        towerIndex: roof.towerIndex,
      },
      {
        points: [backLeft, frontLeft, peak],
        className: "castle-roof-front",
        depth: roof.x + roof.y + 0.3,
        order: 3,
        towerIndex: roof.towerIndex,
      },
    );
  }

  function projectWindow(window, project) {
    if (window.plane === "x") {
      return [
        project({ x: window.x, y: window.y, z: window.z }),
        project({ x: window.x, y: window.y + window.width, z: window.z }),
        project({ x: window.x, y: window.y + window.width, z: window.z + window.height }),
        project({ x: window.x, y: window.y, z: window.z + window.height }),
      ];
    }
    return [
      project({ x: window.x, y: window.y, z: window.z }),
      project({ x: window.x + window.width, y: window.y, z: window.z }),
      project({ x: window.x + window.width, y: window.y, z: window.z + window.height }),
      project({ x: window.x, y: window.y, z: window.z + window.height }),
    ];
  }

  function addMapSurroundings(parent, mobile) {
    const surroundings = makeSvgElement("g", { class: "castle-surroundings" });
    if (mobile) {
      surroundings.append(
        makeSvgElement("path", {
          d: "M32 98q18-20 38-2 18-21 38 3h-76Zm285 14q18-20 38-2 18-21 38 3h-76Z",
          class: "castle-cloud",
        }),
        makeSvgElement("path", {
          d: "M10 150q90-50 180 0t220 0v42H10Z",
          class: "castle-distant-hills",
        }),
        makeSvgElement("path", {
          d: "M18 685 210 788l192-103v34L210 824 18 719Z",
          class: "castle-moat",
        }),
        makeSvgElement("path", {
          d: "M192 705h36l-18 83h-36Z",
          class: "castle-bridge",
        }),
        makeSvgElement("path", {
          d: "M36 756q22-10 42 0m264 0q22-10 42 0",
          class: "castle-water-line",
        }),
      );
      addMapTree(surroundings, 35, 205, 0.8);
      addMapTree(surroundings, 385, 205, 0.8);
      addMapTree(surroundings, 56, 725, 0.62);
      addMapTree(surroundings, 365, 725, 0.62);
    } else {
      surroundings.append(
        makeSvgElement("path", {
          d: "M72 112q24-25 48-2 22-24 48 4H72Zm520 28q24-25 48-2 22-24 48 4h-96Z",
          class: "castle-cloud",
        }),
        makeSvgElement("path", {
          d: "M0 226q80-46 160 0t160 0 160 0 160 0 120 0v78H0Z",
          class: "castle-distant-hills",
        }),
        makeSvgElement("path", {
          d: "M18 292 380 401l362-109v38L380 420 18 330Z",
          class: "castle-moat",
        }),
        makeSvgElement("path", {
          d: "M344 320h72l-28 80h-44Z",
          class: "castle-bridge",
        }),
        makeSvgElement("path", {
          d: "M62 352q30-12 60 0m520 0q30-12 60 0M245 382q30-12 60 0m150 0q30-12 60 0",
          class: "castle-water-line",
        }),
        makeSvgElement("path", {
          d: "M70 274 90 255l20 19-16 13Zm595 0 20-19 20 19-16 13Z",
          class: "castle-rock",
        }),
      );
      addMapTree(surroundings, 58, 245, 0.82);
      addMapTree(surroundings, 704, 245, 0.82);
      addMapTree(surroundings, 38, 330, 0.58);
      addMapTree(surroundings, 722, 330, 0.58);
    }
    parent.append(surroundings);
  }

  function addMapTree(parent, x, y, scale = 1) {
    const tree = makeSvgElement("g", {
      class: "castle-tree",
      transform: `translate(${x} ${y}) scale(${scale})`,
    });
    tree.append(
      makeSvgElement("path", {
        d: "M-5 0h10l4 38H-9Z",
        class: "castle-tree-trunk",
      }),
      makeSvgElement("path", {
        d: "M0-45q-22 8-16 27-22 7-5 22 20 15 42 0 17-15-5-22 6-19-16-27Z",
        class: "castle-tree-canopy",
      }),
      makeSvgElement("path", {
        d: "M-8-28q8-10 18-7m-24 23q18-10 31 0",
        class: "castle-tree-highlight",
      }),
    );
    parent.append(tree);
  }

  function showMap() {
    stage = "map";
    position = 0;
    doorReached = false;
    const screen = makeElement("section", "walk-screen map-overview");
    const heading = makeElement("h2", "walk-title", walkText.mapTitle);
    heading.id = "walk-title";
    const description = makeElement("p", "walk-description", walkText.mapDescription);
    exploreProgress = makeElement("p", "map-progress", formatExploreProgress());
    exploreProgress.setAttribute("aria-live", "polite");
    const svg = makeSvgElement("svg", {
      class: "castle-map",
      role: "img",
      "aria-label": walkText.mapDescription,
    });
    drawMap(svg);
    const start = makeButton(walkText.startWalking, "walk-primary", startWalking);
    screen.append(heading, description, exploreProgress, svg, start);
    replaceContent(screen);
  }

  function ensureMapStoryCard() {
    if (journeyCard && mapScreen?.contains(journeyCard)) return;
    journeyCard = makeElement("article", "journey-card map-journey-card");
    journeyCard.id = "journey-story-card";
    journeyCard.hidden = true;
    journeyCard.setAttribute("aria-live", "polite");
    journeyCard.setAttribute("aria-atomic", "true");
    journeyCount = makeElement("p", "journey-count");
    journeyTitle = makeElement("h2", "journey-title");
    journeyDetails = makeElement("div", "journey-details");
    journeyCard.append(journeyCount, journeyTitle, journeyDetails);
    mapScreen.append(journeyCard);
  }

  function showMapStory(stop, index) {
    ensureMapStoryCard();
    visited.add(index);
    saveJourneyProgress();
    journeyCount.textContent = walkText.journeyStopCount
      .replace("{current}", String(index + 1))
      .replace("{total}", String(journeyStops.length));
    journeyTitle.textContent = stop.title;
    populateJourneyDetails(journeyDetails, stop);
    const actions = makeElement("div", "map-story-actions");
    const close = makeButton(walkText.closeStory, "walk-primary journey-close", () => {
      journeyCard.hidden = true;
      if (mapWalkWaiting) continueMapWalk();
    });
    actions.append(close);
    if (mapWalkWaiting) {
      actions.append(makeButton("Continue walking", "walk-primary map-continue", continueMapWalk));
    }
    const oldActions = journeyCard.querySelector(".map-story-actions");
    if (oldActions) oldActions.remove();
    journeyCard.append(actions);
    journeyCard.hidden = false;
    updateMapReadState();
    if (liveAnnouncement) liveAnnouncement.textContent = stop.title;
    journeyCard.scrollIntoView({
      block: "nearest",
      behavior: reducedMotion.matches ? "auto" : "smooth",
    });
  }

  function showMapFinalCard() {
    ensureMapStoryCard();
    journeyCompleted = true;
    saveJourneyProgress();
    updateMapReadState();
    journeyCount.textContent = "Final door";
    journeyTitle.textContent = journeyFinale.title;
    journeyDetails.replaceChildren(
      makeElement("p", "journey-finale-description", journeyFinale.description),
    );
    const actions = makeElement("div", "map-story-actions");
    const projects = makeElement("a", "walk-primary", "Projects");
    projects.href = "projects.html";
    const cv = makeElement("a", "walk-primary", "CV");
    cv.href = "cv.html";
    actions.append(projects, cv);
    const oldActions = journeyCard.querySelector(".map-story-actions");
    if (oldActions) oldActions.remove();
    journeyCard.append(actions);
    journeyCard.hidden = false;
    journeyCard.scrollIntoView({
      block: "nearest",
      behavior: reducedMotion.matches ? "auto" : "smooth",
    });
  }

  function openMapTower(index) {
    if (stage === "map-walking") {
      mapWalkWaiting = false;
      if (mapWalkFrame) window.cancelAnimationFrame(mapWalkFrame);
      mapWalkFrame = 0;
    }
    if (index === journeyStops.length) {
      if (hasReadAllJourneyStories()) {
        showMapFinalCard();
      } else {
        if (mapAnnouncement) mapAnnouncement.textContent = walkText.doorLocked;
      }
      return;
    }
    showMapStory(journeyStops[index], index);
  }

  function makeMapMarker() {
    const state = getState();
    const marker = makeSvgElement("g", {
      class: state.characterSelected ? "map-walk-marker map-character-marker" : "map-walk-marker map-lantern-marker",
      "aria-hidden": "true",
    });
    if (state.characterSelected) {
      marker.append(
        makeSvgElement("image", {
          x: -25,
          y: -59,
          width: 50,
          height: 59,
          href: `../images/character-${state.character}-idle.png`,
          preserveAspectRatio: "xMidYMid meet",
          class: "map-marker-character-image",
        }),
      );
    } else {
      marker.append(
        makeSvgElement("path", { d: "M0-17 8-7v16H-8V-7Z", class: "map-marker-lantern" }),
        makeSvgElement("path", { d: "M-4-17q4-6 8 0M-3-7h6", class: "map-marker-lantern-line" }),
      );
    }
    return marker;
  }

  function positionMapMarker(point) {
    if (mapMarker) mapMarker.setAttribute("transform", `translate(${point.x} ${point.y - 7})`);
  }

  function beginMapWalk() {
    if (stage !== "map" || !mapSvg || !mapRoutePoints.length) return;
    stage = "map-walking";
    mapWalkIndex = 0;
    mapWalkWaiting = true;
    mapMarker = makeMapMarker();
    mapSvg.append(mapMarker);
    positionMapMarker(mapRoutePoints[0]);
    showMapStory(journeyStops[0], 0);
  }

  function continueMapWalk() {
    if (stage !== "map-walking" || !mapWalkWaiting) return;
    mapWalkWaiting = false;
    if (journeyCard) journeyCard.hidden = true;
    const nextIndex = mapWalkIndex + 1;
    if (nextIndex >= mapRoutePoints.length) {
      showMapFinalCard();
      return;
    }
    const from = mapRoutePoints[mapWalkIndex];
    const to = mapRoutePoints[nextIndex];
    const duration = reducedMotion.matches ? 0 : 2500;
    const started = performance.now();
    const animate = (now) => {
      const progress = duration === 0 ? 1 : Math.min(1, (now - started) / duration);
      const eased = progress * progress * (3 - (2 * progress));
      positionMapMarker({
        x: from.x + ((to.x - from.x) * eased),
        y: from.y + ((to.y - from.y) * eased),
      });
      if (progress < 1) {
        mapWalkFrame = window.requestAnimationFrame(animate);
        return;
      }
      mapWalkFrame = 0;
      mapWalkIndex = nextIndex;
      if (mapWalkIndex < journeyStops.length) {
        mapWalkWaiting = true;
        showMapStory(journeyStops[mapWalkIndex], mapWalkIndex);
      } else {
        showMapFinalCard();
      }
    };
    mapWalkFrame = window.requestAnimationFrame(animate);
  }

  function addCorridorGradients(svg) {
    const defs = makeSvgElement("defs");
    const gradients = [
      ["corridor-wall", ["#49443b", "#554b3d", "#3d352b", "#26231f"]],
      ["corridor-stone", ["#6b604f", "#514635", "#332d25"]],
      ["corridor-stone-light", ["#766a56", "#5a4d39", "#3e3428"]],
      ["corridor-floor", ["#64696b", "#4c5153", "#2f3335"]],
      ["corridor-window-frame", ["#514430", "#211b14"]],
      ["corridor-window-glass", ["#d0e3e8", "#8aa6b0", "#465d6b"]],
      ["candle-wax", ["#d9c394", "#a88a5b", "#6f5939"]],
      ["candle-metal", ["#735a37", "#39301f"]],
      ["candle-flame", ["#fff1a7", "#f39831", "#b94318"]],
      ["candle-core", ["#fffde8", "#ffcb4c"]],
      ["wall-picture-frame", ["#80643d", "#4b3823", "#332719"]],
      ["wall-picture-portrait", ["#81928a", "#35443d"]],
      ["wall-picture-sky", ["#8da5ad", "#364451"]],
      ["wall-picture-skin", ["#f0c49d", "#a46d52"]],
      ["wall-picture-hair", ["#5b4435", "#241d19"]],
      ["wall-picture-robe", ["#65727a", "#303a42"]],
      ["classroom-door-wood", ["#513923", "#392619", "#21160f"]],
      ["classroom-door-panel", ["#61432b", "#422d1e", "#2c1e14"]],
      ["classroom-door-frame", ["#675941", "#392f23"]],
      ["classroom-door-metal", ["#777366", "#4a463e", "#292724"]],
      ["corridor-cupboard-wood", ["#62442d", "#432d1e", "#291d14"]],
      ["corridor-cupboard-panel", ["#795638", "#4f3623", "#362419"]],
      ["corridor-cupboard-metal", ["#777162", "#4b453a", "#292622"]],
      ["end-door-frame", ["#63533b", "#423522", "#2c2319"]],
      ["end-door-recess", ["#30231a", "#211811"]],
      ["end-door-wood", ["#4d3422", "#342318", "#1e140d"]],
      ["end-door-panel", ["#573c28", "#3e2a1b", "#281b12"]],
      ["end-door-metal", ["#777366", "#49453d", "#282622"]],
      ["end-door-light", ["#f5e2b2", "#d9b979"]],
    ];

    for (const [id, colors] of gradients) {
      const gradient = makeSvgElement("linearGradient", {
        id,
        x1: "0%",
        y1: "0%",
        x2: "0%",
        y2: "100%",
      });
      colors.forEach((color, index) => {
        gradient.append(makeSvgElement("stop", {
          offset: `${(index / (colors.length - 1)) * 100}%`,
          "stop-color": color,
        }));
      });
      defs.append(gradient);
    }

    const glow = makeSvgElement("radialGradient", { id: "candle-glow" });
    glow.append(
      makeSvgElement("stop", { offset: "0%", "stop-color": "#ffe08a", "stop-opacity": "0.78" }),
      makeSvgElement("stop", { offset: "45%", "stop-color": "#f4ad48", "stop-opacity": "0.34" }),
      makeSvgElement("stop", { offset: "100%", "stop-color": "#d68b32", "stop-opacity": "0" }),
    );
    const doorGlow = makeSvgElement("radialGradient", {
      id: "end-door-glow",
      cx: "50%",
      cy: "72%",
      r: "68%",
    });
    doorGlow.append(
      makeSvgElement("stop", { offset: "0%", "stop-color": "#e9a34d", "stop-opacity": "0.36" }),
      makeSvgElement("stop", { offset: "55%", "stop-color": "#a65b2b", "stop-opacity": "0.15" }),
      makeSvgElement("stop", { offset: "100%", "stop-color": "#67351c", "stop-opacity": "0" }),
    );
    defs.append(glow, doorGlow);
    svg.append(defs);
  }

  function addWindow(parent, x) {
    const windowGroup = makeSvgElement("g", { class: "corridor-window" });
    windowGroup.append(makeSvgElement("image", {
      x,
      y: 55,
      width: 118,
      height: 145,
      href: "../images/window-sprite.png",
      preserveAspectRatio: "xMidYMid slice",
      class: "corridor-sprite corridor-window-sprite",
    }));
    parent.append(windowGroup);
    return;
    /*
    const outerArch = `M${x} 198V117C${x} 84 ${x + 25} 55 ${x + 59} 55C${x + 93} 55 ${x + 118} 84 ${x + 118} 117V198Z`;
    const innerArch = `M${x + 9} 190V121C${x + 9} 93 ${x + 30} 70 ${x + 59} 70C${x + 88} 70 ${x + 109} 93 ${x + 109} 121V190Z`;
    windowGroup.append(
      makeSvgElement("path", { d: outerArch, class: "window-frame" }),
      makeSvgElement("path", { d: innerArch, class: "window-glass" }),
      makeSvgElement("circle", { cx: x + 84, cy: 91, r: 15, class: "window-moon" }),
      makeSvgElement("path", {
        d: `m${x + 32} 86 3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm47 42 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z`,
        class: "window-star",
      }),
      makeSvgElement("path", {
        d: `M${x + 59} 57v133M${x + 9} 132h100M${x - 10} 201h138`,
        class: "window-mullion",
      }),
      makeSvgElement("path", {
        d: `M${x + 20} 92q13-20 27-22`,
        class: "window-highlight",
      }),
    );
    parent.append(windowGroup);
    */
  }

  function addWallPicture(parent, x, type, stop, index, portraitStyle = "scholar") {
    const pictureClass = type === "portrait" ? `wall-picture portrait-${portraitStyle}` : "wall-picture";
    const picture = makeSvgElement("g", {
      class: pictureClass,
      transform: `translate(${x} 0)`,
    });
    picture.append(
      makeSvgElement("rect", {
        x: -39, y: 58, width: 78, height: 106, rx: 4, class: "wall-picture-frame",
      }),
      makeSvgElement("rect", {
        x: -33, y: 64, width: 66, height: 94, class: "wall-picture-mat",
      }),
      makeSvgElement("rect", {
        x: -29, y: 70, width: 58, height: 86,
        class: `wall-picture-canvas ${type}-canvas`,
      }),
    );
    picture.append(
      makeSvgElement("rect", {
        x: -31, y: 68, width: 62, height: 90, rx: 1, class: "wall-picture-inner-frame",
      }),
      makeSvgElement("path", {
        d: "m-34 60 3 2-3 2-3-2Zm68 0 3 2-3 2-3-2Zm-68 100 3 2-3 2-3-2Zm68 0 3 2-3 2-3-2Z",
        class: "wall-picture-corner",
      }),
    );

    if (type === "portrait") {
      const portraitImage = makeSvgElement("image", {
        x: -30,
        y: 69,
        width: 60,
        height: 88,
        preserveAspectRatio: "xMidYMid slice",
        href: portraitStyle === "scholar"
          ? "../images/portrait-sage.png"
          : "../images/portrait-woman.png",
        class: "wall-picture-photo",
        "aria-hidden": "true",
      });
      picture.append(portraitImage);
      bindJourneyStory(picture, stop, index);
      parent.append(picture);
      return;
    } else {
      const landscapeImage = makeSvgElement("image", {
        x: -30,
        y: 69,
        width: 60,
        height: 88,
        preserveAspectRatio: "xMidYMid slice",
        href: "../images/moonlit-gothic-castle.png",
        class: "wall-picture-photo",
        "aria-hidden": "true",
      });
      picture.append(landscapeImage);
      bindJourneyStory(picture, stop, index);
      parent.append(picture);
      return;
    /*
      const portraitArt = makeSvgElement("g", {
        class: "portrait-art",
          transform: "translate(0 116) scale(0.96) translate(0 -116)",
      });
      portraitArt.append(
        makeSvgElement("ellipse", {
          cx: 0, cy: 101, rx: 19, ry: 23, class: "portrait-halo",
        }),
        makeSvgElement("path", {
          d: portraitStyle === "scholar"
            ? "M-17 112V97q0-22 17-22t17 22v15l-6-5v-9q-9 8-22 2l-1 12Z"
            : "M-18 117V98q0-22 18-22t18 22v20l-7-3v-11q-2-9-11-10-10 2-12 11l-2 14Z",
          class: "portrait-hair",
        }),
        makeSvgElement("path", {
          d: "M-9 98q0-12 9-12t9 12v15q-9 8-18 0Z",
          class: "portrait-face",
        }),
        makeSvgElement("path", {
          d: portraitStyle === "scholar"
            ? "M-10 98q2-13 11-13 10 1 11 14-10-7-22-1Z"
            : "M-12 98q3-13 13-13 9 0 12 13-11-5-19 2l-5 5Z",
          class: "portrait-fringe",
        }),
      );
      if (portraitStyle === "scholar") {
        portraitArt.append(
          makeSvgElement("path", {
            d: "M-9 105q9 4 18 0l-1 7q-2 7-8 10-7-3-8-10Z",
            class: "portrait-beard",
          }),
          makeSvgElement("path", {
            d: "M-5 112q5 3 10 0m-7 4 2 3 2-3",
            class: "portrait-beard-detail",
          }),
        );
      }
      portraitArt.append(
        makeSvgElement("path", {
          d: "M-5 111h10v11H-5Z",
          class: "portrait-neck",
        }),
        makeSvgElement("path", {
          d: "M-23 157q1-31 23-35 22 4 23 35Z",
          class: "portrait-robe",
        }),
        makeSvgElement("path", {
          d: "M-17 153l5-25 12 9 12-9 5 25M0 137v19m-7-13h14m-9 7 2 3 2-3",
          class: "portrait-robe-detail",
        }),
        makeSvgElement("path", {
          d: "m-10 122 10 12 10-12",
          class: "portrait-collar",
        }),
        makeSvgElement("path", {
          d: portraitStyle === "scholar"
            ? "M-7 99h4m9 0h4m-14-2 4-1m9 0 4 1m-9 3 1 4-2 1"
            : "M-7 99h4m9 0h4m-14-2 4-1m9 0 4 1m-9 3 1 4-2 1m-4 4q4 2 8 0",
          class: "portrait-features",
        }),
        makeSvgElement("path", {
          d: "M-12 91q4-8 9-9m4 0q7 1 11 8m-23 9q-2 2-2 5m24-5q2 2 2 5",
          class: "portrait-highlight",
        }),
        makeSvgElement("circle", {
          cx: 0, cy: 145, r: 1.5, class: "portrait-button",
        }),
      );
      if (portraitStyle === "scholar") {
        portraitArt.append(
          makeSvgElement("path", {
            d: "M-12 97q5-4 10 0v5q-5 4-10 0Zm14 0q5-4 10 0v5q-5 4-10 0Zm-3 1h2m-13-1-3-2m24 2 3-2",
            class: "portrait-glasses",
          }),
          makeSvgElement("path", {
            d: "M-13 140q6-4 13 1 7-5 13-1v13q-7-4-13 1-7-5-13-1Z",
            class: "portrait-book",
          }),
          makeSvgElement("path", {
            d: "M0 141v12m-9-8 5 1m8-1 5-1",
            class: "portrait-book-detail",
          }),
        );
      } else {
        portraitArt.append(
          makeSvgElement("circle", { cx: -12, cy: 110, r: 1.8, class: "portrait-earring" }),
          makeSvgElement("circle", { cx: 12, cy: 110, r: 1.8, class: "portrait-earring" }),
          makeSvgElement("path", {
            d: "M-15 147q7-5 15 0 8-5 15 0",
            class: "portrait-embroidery",
          }),
        );
      }
      picture.append(portraitArt);
    */
    }
    if (type !== "portrait") {
      picture.append(
        makeSvgElement("circle", { cx: 13, cy: 91, r: 8, class: "picture-moon" }),
        makeSvgElement("path", {
          d: "m-17 85 2 4 4 2-4 2-2 4-2-4-4-2 4-2Zm34 17 1 3 3 1-3 1-1 3-1-3-3-1 3-1Zm-15-25 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z",
          class: "picture-stars",
        }),
        makeSvgElement("path", {
          d: "M-27 111q6-7 12-1 7-8 14-1 6-7 13-1",
          class: "picture-clouds",
        }),
        makeSvgElement("path", {
          d: "M-29 132l9-15 7 10 8-18 12 19 9-12 13 14v27h-58Z",
          class: "picture-mountains",
        }),
        makeSvgElement("path", {
          d: "M-29 132q12-16 25-2 11-18 33-1v28h-58Z",
          class: "picture-hills",
        }),
        makeSvgElement("path", {
          d: "M-21 157v-24h6v-8l5 3v-8l5 4v-11l5-8 5 8v14h4v-9l6-5v13h5v31Z",
          class: "picture-castle",
        }),
        makeSvgElement("path", {
          d: "m-8 113 3-7 3 7m13 13 3-5 3 5",
          class: "picture-castle-roof",
        }),
        makeSvgElement("path", {
          d: "M-17 137v17m5-27v7m9-14v11m8 1v13m8-3v10",
          class: "picture-castle-stone",
        }),
        makeSvgElement("path", {
          d: "M-18 139h3v5h-3Zm9-12h3v5h-3Zm9-11h3v5H0Zm8 19h3v5H8Zm8-5h3v5h-3Z",
          class: "picture-castle-window",
        }),
      );
    }

    for (const xOffset of [-34, 34]) {
      picture.append(makeSvgElement("circle", {
        cx: xOffset, cy: 63, r: 1.6, class: "wall-picture-stud",
      }));
    }
    bindJourneyStory(picture, stop, index);
    parent.append(picture);
  }

  function addOldCupboard(parent, x) {
    const centerX = x + 75;
    const cupboard = makeSvgElement("g", {
      class: "corridor-cupboard",
      transform: `translate(${centerX} 310) scale(0.76 0.78) translate(${-centerX} -310)`,
    });
    cupboard.append(
      makeSvgElement("path", {
        d: `M${x - 5} 181h160v130H${x - 5}Z`,
        class: "cupboard-shadow",
      }),
      makeSvgElement("rect", {
        x, y: 175, width: 150, height: 132, rx: 3, class: "cupboard-body",
      }),
      makeSvgElement("path", {
        d: `M${x - 4} 174h158l-7-11H${x + 3}Z`,
        class: "cupboard-cornice",
      }),
      makeSvgElement("rect", {
        x: x + 9, y: 190, width: 132, height: 99, class: "cupboard-interior",
      }),
      makeSvgElement("path", {
        d: `M${x + 13} 231h124m-124 29h124`,
        class: "cupboard-interior-shelf",
      }),
      makeSvgElement("path", {
        d: `M${x + 4} 307h142l-5 8H${x + 9}Z`,
        class: "cupboard-base",
      }),
    );

    const books = makeSvgElement("g", {
      class: "cupboard-books",
      "aria-hidden": "true",
    });
    const bookSpines = [
      [17, 203, 9, 27, "umber"],
      [27, 207, 8, 23, "russet"],
      [36, 200, 9, 30, "olive"],
      [46, 204, 8, 26, "brown"],
      [55, 208, 8, 22, "ochre"],
      [19, 234, 10, 25, "brown"],
      [30, 231, 8, 28, "umber"],
      [39, 237, 10, 22, "ochre"],
      [50, 233, 8, 26, "russet"],
      [61, 202, 9, 28, "brown"],
      [71, 205, 8, 25, "umber"],
      [80, 234, 9, 25, "olive"],
      [91, 231, 8, 28, "russet"],
      [101, 236, 9, 23, "ochre"],
      [112, 204, 8, 27, "brown"],
    ];
    for (const [xOffset, y, width, height, color] of bookSpines) {
      books.append(makeSvgElement("rect", {
        x: x + xOffset,
        y,
        width,
        height,
        rx: 1,
        class: `cupboard-book cupboard-book-${color}`,
      }));
    }
    books.append(makeSvgElement("path", {
      d: `M${x + 18} 209h7m11-5h7m11 5h6m15-3h7m11 5h6m11 25h7m11-5h6m11 5h7`,
      class: "cupboard-book-detail",
    }));

    const ladder = makeSvgElement("g", {
      class: "cupboard-ladder",
      "aria-hidden": "true",
    });
    ladder.append(
      makeSvgElement("path", {
        d: `M${x + 109} 200l-8 87m27-87-8 87`,
        class: "cupboard-ladder-rail",
      }),
      makeSvgElement("path", {
        d: `M${x + 106} 211h22m-23 15h22m-24 15h22m-25 15h22m-26 15h22`,
        class: "cupboard-ladder-rung",
      }),
    );
    cupboard.append(books, ladder);

    const makeDoorLeaf = (side) => {
      const isRight = side === "right";
      const doorX = x + (isRight ? 79 : 9);
      const handleX = doorX + (isRight ? 5 : 57);
      const leaf = makeSvgElement("g", {
        class: `cupboard-door-leaf cupboard-door-${side}`,
      });
      leaf.append(
        makeSvgElement("rect", {
          x: doorX, y: 190, width: 62, height: 99, rx: 2, class: "cupboard-door",
        }),
        makeSvgElement("path", {
          d: isRight
            ? `M${doorX + 62} 190l-5 3v93l5 3Z`
            : `M${doorX} 190l5 3v93l-5 3Z`,
          class: "cupboard-door-side",
        }),
        makeSvgElement("rect", {
          x: doorX + 6, y: 198, width: 50, height: 82, rx: 2, class: "cupboard-panel",
        }),
        makeSvgElement("path", {
          d: `M${doorX + 16} 201v75m20-75v75`,
          class: "cupboard-grain",
        }),
        makeSvgElement("path", {
          d: `M${doorX - (isRight ? 0 : 1)} 185h64v108h-64Z`,
          class: "cupboard-trim",
        }),
        makeSvgElement("rect", {
          x: handleX - 3, y: 237, width: 6, height: 14, rx: 2, class: "cupboard-lock",
        }),
        makeSvgElement("circle", {
          cx: handleX, cy: 244, r: 3.2, class: "cupboard-knob",
        }),
      );
      return leaf;
    };

    cupboard.append(makeDoorLeaf("left"), makeDoorLeaf("right"));
    for (const [hingeX, y] of [
      [x + 9, 202], [x + 9, 265], [x + 141, 202], [x + 141, 265],
    ]) {
      cupboard.append(makeSvgElement("rect", {
        x: hingeX - 2, y, width: 5, height: 17, rx: 2, class: "cupboard-hinge",
      }));
    }
    parent.append(cupboard);
  }

  function addCandle(parent, x) {
    const candle = makeSvgElement("g", { class: "corridor-candle" });
    candle.append(makeSvgElement("image", {
      x: x - 15,
      y: 125,
      width: 30,
      height: 76,
      href: "../images/candle-sprite.png",
      preserveAspectRatio: "xMidYMid meet",
      class: "corridor-sprite corridor-candle-sprite",
    }));
    parent.append(candle);
    return;
    /*
    candle.append(
      makeSvgElement("circle", { cx: x, cy: 128, r: 58, class: "candle-glow" }),
      makeSvgElement("path", {
        d: `M${x} 179v13q0 11-11 11h-8v-6h7q6 0 6-6v-12`,
        class: "candle-bracket",
      }),
      makeSvgElement("path", {
        d: `M${x - 13} 177q13 9 26 0l-4 8h-18Z`,
        class: "candle-holder",
      }),
      makeSvgElement("path", {
        d: `M${x - 8} 178V137c0-5 3-7 5-3 2 5 5 6 7 1 2-5 5-3 5 2v41Z`,
        class: "candle-wax",
      }),
      makeSvgElement("path", {
        d: `M${x - 5} 137v9q0 4 3 4t3-4v-7m3-2v8q0 3 2 4`,
        class: "candle-drip",
      }),
      makeSvgElement("path", { d: `M${x} 137v-7`, class: "candle-wick" }),
      makeSvgElement("path", {
        d: `M${x} 132c-12-13-3-23 0-38 12 16 15 28 0 38Z`,
        class: "candle-flame",
      }),
      makeSvgElement("path", {
        d: `M${x} 129c-5-7-2-13 1-19 5 8 5 14-1 19Z`,
        class: "candle-core",
      }),
    );
    parent.append(candle);
    */
  }

  function addClassroomDoor(parent, x, widthScale, stop, index) {
    const door = makeSvgElement("g", {
      class: "classroom-door",
      transform: `translate(${x} 0) scale(${widthScale} 1)`,
    });
    door.append(
      makeSvgElement("path", {
        d: "M-54 310V145C-54 107-31 88 0 88s54 19 54 57v165Z",
        class: "classroom-door-frame",
      }),
      makeSvgElement("path", {
        d: "M-46 310V146C-46 115-27 98 0 98s46 17 46 48v164Z",
        class: "classroom-door-recess",
      }),
      makeSvgElement("path", {
        d: "M-40 310V148C-40 120-24 106 0 106s40 14 40 42v162Z",
        class: "classroom-door-leaf",
      }),
      makeSvgElement("path", {
        d: "M-31 165v-18c0-22 13-31 31-31s31 9 31 31v18Z",
        class: "classroom-door-panel",
      }),
      makeSvgElement("rect", {
        x: -31, y: 174, width: 27, height: 48, rx: 2, class: "classroom-door-panel",
      }),
      makeSvgElement("rect", {
        x: 4, y: 174, width: 27, height: 48, rx: 2, class: "classroom-door-panel",
      }),
      makeSvgElement("rect", {
        x: -31, y: 231, width: 27, height: 66, rx: 2, class: "classroom-door-panel",
      }),
      makeSvgElement("rect", {
        x: 4, y: 231, width: 27, height: 66, rx: 2, class: "classroom-door-panel",
      }),
      makeSvgElement("path", {
        d: "M-24 175v39m56-39v39m-56 24v54m56-54v54",
        class: "classroom-door-grain",
      }),
      makeSvgElement("path", {
        d: "M-35 111v188m70-188v188",
        class: "classroom-door-trim",
      }),
      makeSvgElement("rect", {
        x: -14, y: 168, width: 28, height: 8, rx: 1, class: "classroom-door-plaque",
      }),
      makeSvgElement("path", {
        d: "M24 213h9",
        class: "classroom-door-latch",
      }),
      makeSvgElement("rect", {
        x: 29, y: 204, width: 10, height: 21, rx: 3, class: "classroom-door-handle-plate",
      }),
      makeSvgElement("circle", {
        cx: 34, cy: 214, r: 3.2, class: "classroom-door-knob",
      }),
      makeSvgElement("path", {
        d: "M-41 145h24l7 6-7 6h-24m0 65h24l7 6-7 6h-24m0 55h24l7 6-7 6h-24",
        class: "classroom-door-strap",
      }),
      makeSvgElement("path", {
        d: "M-45 142v18m0 59v18m0 52v18",
        class: "classroom-door-hinges",
      }),
    );
    for (const [xOffset, y] of [[-36, 149], [-36, 220], [-36, 281], [34, 210]]) {
      door.append(makeSvgElement("circle", {
        cx: xOffset, cy: y, r: 1.5, class: "classroom-door-rivet",
      }));
    }
    bindJourneyStory(door, stop, index);
    parent.append(door);
  }

  function addStairs(parent) {
    const stairs = makeSvgElement("g", { class: "corridor-stairs" });
    stairs.append(
      makeSvgElement("path", {
        d: "M1170 310v-30h42v-30h42v-30h42v-30h42v120Z",
      }),
      makeSvgElement("path", {
        d: "M1170 280h42m0-30h42m0-30h42m0-30h42",
      }),
    );
    parent.append(stairs);
  }

  function addDoor(parent) {
    const door = makeSvgElement("g", {
      class: "corridor-door",
      "aria-hidden": "true",
    });
    door.append(
      makeSvgElement("path", {
        d: "M1690 310V160C1690 79 1744 44 1828 44s138 35 138 116v150Z",
        class: "door-light",
      }),
      makeSvgElement("path", {
        d: "M1718 310V158C1718 95 1762 66 1828 66s110 29 110 92v152Z M1728 310V157C1728 101 1765 75 1828 75s100 26 100 82v153Z",
        class: "door-frame-shadow",
      }),
      makeSvgElement("path", {
        d: "M1728 310V157C1728 101 1765 75 1828 75s100 26 100 82v153Z M1743 310V158C1743 111 1774 87 1828 87s85 24 85 71v152Z",
        class: "door-frame",
      }),
      makeSvgElement("path", {
        d: "M1743 310V158C1743 111 1774 87 1828 87s85 24 85 71v152Z M1754 310V158C1754 118 1780 96 1828 96s74 22 74 62v152Z",
        class: "door-recess",
      }),
      makeSvgElement("path", {
        d: "M1754 310V158C1754 118 1780 96 1828 96s74 22 74 62v152Z",
        class: "door-interior",
      }),
      makeSvgElement("path", {
        d: "M1754 310V158C1754 118 1780 96 1828 96s74 22 74 62v152Z",
        class: "door-warm-glow",
      }),
      makeSvgElement("path", {
        d: "M1894 151h28v159h-28Z",
        class: "door-wall-shadow",
      }),
      makeSvgElement("path", {
        d: "M1718 307h184l33 20h-209Z",
        class: "door-floor-shadow",
      }),
      makeSvgElement("g", { class: "door-leaf" }),
    );
    const leaf = door.querySelector(".door-leaf");
    leaf.append(
      makeSvgElement("path", {
        d: "M1754 310V158C1754 118 1780 96 1828 96s74 22 74 62v152Z",
        class: "door-wood",
      }),
      makeSvgElement("rect", {
        x: 1770, y: 177, width: 49, height: 51, rx: 2, class: "door-panel",
      }),
      makeSvgElement("rect", {
        x: 1837, y: 177, width: 49, height: 51, rx: 2, class: "door-panel",
      }),
      makeSvgElement("rect", {
        x: 1770, y: 239, width: 49, height: 53, rx: 2, class: "door-panel",
      }),
      makeSvgElement("rect", {
        x: 1837, y: 239, width: 49, height: 53, rx: 2, class: "door-panel",
      }),
      makeSvgElement("path", {
        d: "M1770 164v-6c0-29 21-46 58-46s58 17 58 46v6Zm13-5c0-21 17-34 45-34s45 13 45 34",
        class: "door-carving",
      }),
      makeSvgElement("path", {
        d: "M1762 160h132m-132 70h132m-132 67h132M1795 168v124m66-124v124",
        class: "door-plank-lines",
      }),
      makeSvgElement("path", {
        d: "M1781 190q5 11 1 19m34 42q-4 12 0 21m44-67q-5 9-2 17",
        class: "door-scratches",
      }),
      makeSvgElement("rect", {
        x: 1888, y: 157, width: 14, height: 153, class: "door-side-edge",
      }),
      makeSvgElement("path", {
        d: "M1760 153h128m-127 154h128m-119-144q-4 19 1 34m-3 11q5 16 1 31m88-86q-3 17 2 29m-3 39q-4 15 1 27",
        class: "door-grain",
      }),
      makeSvgElement("path", {
        d: "M1758 306V159c0-36 25-59 70-61m-67 210h128",
        class: "door-edge-wear",
      }),
      makeSvgElement("path", {
        d: "M1760 151h128l8 6-8 6h-128Zm0 69h128l8 6-8 6h-128Zm0 64h128l8 6-8 6h-128Z",
        class: "door-iron-straps",
      }),
      makeSvgElement("path", {
        d: "M1886 143h12v29h-12Zm0 70h12v29h-12Zm0 67h12v29h-12Z",
        class: "door-hinges",
      }),
      makeSvgElement("circle", {
        cx: 1778, cy: 216, r: 11, class: "door-handle-plate",
      }),
      makeSvgElement("circle", {
        cx: 1778, cy: 216, r: 6, class: "door-ring",
      }),
      makeSvgElement("circle", {
        cx: 1778, cy: 216, r: 2, class: "door-knob",
      }),
      makeSvgElement("path", {
        d: "M1767 157h7m107 0h7m-114 75h7m107-7h7m-114 73h7m107-7h7",
        class: "door-rivets",
      }),
    );
    const dust = makeSvgElement("g", { class: "door-dust", "aria-hidden": "true" });
    dust.append(
      makeSvgElement("circle", { cx: 1754, cy: 268, r: 2, class: "door-dust-speck" }),
      makeSvgElement("circle", { cx: 1763, cy: 247, r: 1.4, class: "door-dust-speck" }),
      makeSvgElement("circle", { cx: 1748, cy: 286, r: 1.7, class: "door-dust-speck" }),
      makeSvgElement("circle", { cx: 1774, cy: 278, r: 1.2, class: "door-dust-speck" }),
      makeSvgElement("circle", { cx: 1768, cy: 226, r: 1.5, class: "door-dust-speck" }),
    );
    door.append(dust);
    parent.append(door);
  }

  function addWallPatina(svg) {
    const patina = makeSvgElement("g", {
      class: "corridor-wall-patina",
      "aria-hidden": "true",
    });
    const stains = [
      [48, 62, 42, 17], [176, 222, 52, 23], [355, 93, 37, 21],
      [576, 263, 56, 20], [734, 72, 48, 24], [918, 224, 50, 29],
      [1087, 86, 38, 19], [1255, 270, 46, 18], [1427, 106, 52, 24],
      [1618, 240, 44, 26], [1650, 164, 40, 31], [1815, 76, 43, 21],
      [1945, 202, 34, 30],
    ];
    stains.forEach(([cx, cy, rx, ry], index) => {
      patina.append(makeSvgElement("ellipse", {
        cx, cy, rx, ry,
        class: index % 3 === 0 ? "wall-stain wall-stain-pale" : "wall-stain",
      }));
    });
    const cracks = [
      "M236 80l-7 8 3 8-9 9 2 7-7 8",
      "M645 162l-5 8 3 9-8 8 2 10",
      "M1012 52l6 8-3 8 7 8-2 7 6 6",
      "M1370 192l-7 7 2 9-8 8 2 8",
      "M1712 54l-5 8 4 7-8 9 2 8",
      "M1665 111l-7 8 2 10-8 9 2 11-5 7",
    ];
    for (const d of cracks) {
      patina.append(makeSvgElement("path", { d, class: "wall-crack" }));
    }
    patina.append(makeSvgElement("path", {
      d: "M1635 206l9-7 8 4 10-5 9 8 6 11-5 8-8 2-5 8-11-3-7-8-9-2Z",
      class: "wall-plaster-loss",
    }));
    patina.append(makeSvgElement("path", {
      d: "M0 282q180-13 360 2t360-3 360 3 360-4 360 2 200 0v28H0Z",
      class: "wall-base-grime",
    }));
    svg.append(patina);
  }

  function makeCorridorSvg() {
    const svg = makeSvgElement("svg", {
      class: "corridor-art",
      viewBox: `0 0 ${worldWidth} 360`,
      preserveAspectRatio: "none",
      role: "group",
      "aria-label": walkText.corridorDescription,
    });
    addCorridorGradients(svg);
    corridorWall = makeSvgElement("g", { class: "corridor-wall-layer" });
    corridorWall.append(makeSvgElement("rect", {
      x: 0, y: 0, width: worldWidth, height: 360, class: "corridor-background",
    }));
    const brickwork = makeSvgElement("g", { class: "corridor-brickwork" });
    for (let row = 0; row < 8; row += 1) {
      const y = 38 + row * 34;
      const offset = (row % 2) * 38;
      let joints = `M0 ${y}H${worldWidth}`;
      for (let x = offset; x < worldWidth; x += 76) {
        joints += `M${x} ${y}v34`;
      }
      brickwork.append(makeSvgElement("path", { d: joints }));
    }
    corridorWall.append(brickwork);
    addWallPatina(corridorWall);
    corridorBack = makeSvgElement("g", { class: "corridor-back-layer" });
    corridorFront = makeSvgElement("g", { class: "corridor-front-layer" });

    const ceilingFrieze = makeSvgElement("g", {
      class: "corridor-ceiling-frieze",
      "aria-hidden": "true",
    });
    const lineHeights = [29, 23, 32, 26, 36, 25, 31, 22, 34, 27];
    let friezePath = "M0 30";
    let previousY = 30;
    for (let x = 80, index = 0; x <= worldWidth; x += 80, index += 1) {
      const y = lineHeights[index % lineHeights.length];
      const controlY = ((previousY + y) / 2) + (index % 2 === 0 ? -4 : 4);
      friezePath += `Q${x - 40} ${controlY} ${x} ${y}`;
      previousY = y;
    }
    ceilingFrieze.append(makeSvgElement("path", {
      d: friezePath,
      class: "corridor-ceiling-line",
    }));
    for (let x = 120; x < worldWidth; x += 180) {
      ceilingFrieze.append(
        makeSvgElement("path", {
          d: `M${x} 18l9 12-9 12-9-12Z`,
          class: "corridor-ceiling-glyph",
        }),
        makeSvgElement("path", {
          d: `M${x} 24v12m-4-6h8`,
          class: "corridor-ceiling-glyph-cut",
        }),
      );
    }
    corridorBack.append(ceilingFrieze);

    for (let x = -100; x < worldWidth; x += 410) {
      corridorBack.append(makeSvgElement("path", {
        d: `M${x} 310V180a108 108 0 0 1 216 0v130`,
        class: "corridor-arch",
      }));
      corridorBack.append(
        makeSvgElement("path", {
          d: `M${x + 18} 310V180a90 90 0 0 1 180 0v130`,
          class: "corridor-arch-inner",
        }),
        makeSvgElement("path", {
          d: `M${x + 8} 180h18m164 0h18`,
          class: "arch-cap",
        }),
      );
    }
    addClassroomDoor(corridorBack, 514, 0.9, journeyStops[1], 1);
    addWallPicture(corridorBack, 70, "portrait", journeyStops[0], 0, "scholar");
    addWallPicture(corridorBack, 716, "portrait", journeyStops[2], 2, "curator");
    addWallPicture(corridorBack, 1190, "landscape", journeyStops[3], 3);
    addWindow(corridorBack, 315);
    addWindow(corridorBack, 1030);
    corridorBack.append(makeSvgElement("path", {
      d: "M0 310h2000v50H0z",
      class: "corridor-floor",
    }));
    for (let x = 0; x <= worldWidth; x += 170) {
      corridorBack.append(makeSvgElement("path", {
        d: `M${x} 310l-30 50`,
        class: "floor-joint",
      }));
    }

    addOldCupboard(corridorFront, 115);
    addOldCupboard(corridorFront, 755);
    for (const x of [200, 870]) addOwl(corridorFront, x, 154, 0.72);
    for (const x of [447, 900, 1320, 1640]) addCandle(corridorFront, x);
    addStairs(corridorFront);
    corridorFront.append(makeSvgElement("image", {
      x: 1580,
      y: 238,
      width: 76,
      height: 76,
      href: "../images/route-cat.png",
      preserveAspectRatio: "xMidYMid meet",
      class: "corridor-route-cat",
      "aria-hidden": "true",
    }));
    addDoor(corridorFront);
    svg.append(corridorWall, corridorBack, corridorFront);
    return svg;
  }

  function makeWalkingCharacter(character) {
    const svg = makeSvgElement("svg", {
      class: "walking-character",
      viewBox: "0 0 120 210",
      "aria-hidden": "true",
      focusable: "false",
    });
    const defs = makeSvgElement("defs");
    const skinGradient = makeSvgElement("linearGradient", {
      id: "walker-skin",
      x1: "0%",
      y1: "0%",
      x2: "100%",
      y2: "100%",
    });
    skinGradient.append(
      makeSvgElement("stop", { offset: "0%", "stop-color": "#f0c8a4" }),
      makeSvgElement("stop", { offset: "100%", "stop-color": "#bd8665" }),
    );
    const hairGradient = makeSvgElement("linearGradient", {
      id: "walker-hair",
      x1: "0%",
      y1: "0%",
      x2: "100%",
      y2: "100%",
    });
    hairGradient.append(
      makeSvgElement("stop", { offset: "0%", "stop-color": "#5c4538" }),
      makeSvgElement("stop", { offset: "100%", "stop-color": "#211c1a" }),
    );
    defs.append(skinGradient, hairGradient);

    const path = (d, className) => makeSvgElement("path", { d, class: className });
    const group = (className, ...children) => {
      const element = makeSvgElement("g", { class: className });
      element.append(...children);
      return element;
    };

    const shadow = makeSvgElement("ellipse", {
      cx: 60, cy: 203, rx: 22, ry: 3.5, class: "walker-shadow",
    });
    const backpack = group(
      "walker-backpack",
      path("M28 66q-5 3-5 10v50h13V70q0-5-8-4Z", "walker-backpack-shell"),
      path("M29 71q4-5 8 0v48M91 71q-4-5-8 0v48", "walker-backpack-strap"),
      path("M25 92h10m50 0h10", "walker-backpack-seam"),
    );
    const leftLeg = group(
      "walker-left-leg walk-leg walk-leg-back",
      path("M40 123h18l-1 39-5 29H41l5-30Z", "walker-trouser"),
      path("M41 188h12q7 1 10 8l-1 5H36q-2-8 5-13Z", "walker-boot"),
      path("M38 201h25", "walker-boot-sole"),
      path("M47 132v48", "walker-trouser-highlight"),
    );
    const rightLeg = group(
      "walker-right-leg walk-leg walk-leg-front",
      path("M62 123h18l-5 38 5 30H66l-5-29Z", "walker-trouser"),
      path("M67 188h12q7 1 10 8l-1 5H62q-2-8 5-13Z", "walker-boot"),
      path("M64 201h25", "walker-boot-sole"),
      path("M71 132v48", "walker-trouser-highlight"),
    );
    const leftArm = group(
      "walker-left-arm walk-arm walk-arm-back",
      path("M39 67 29 73 20 99l9 5 16-26Z", "walker-sleeve"),
      path("M25 100 32 103l-4 18-7-2Z", "walker-forearm"),
      path("M21 117q4-4 9 0l-1 8q-4 4-9 0Z", "walker-hand"),
      path("M23 119v5m4-5v5", "walker-hand-detail"),
    );
    const rightArm = group(
      "walker-right-arm walk-arm walk-arm-front",
      path("M81 67 91 73l9 26-9 5-16-26Z", "walker-sleeve"),
      path("M95 100 88 103l4 18 7-2Z", "walker-forearm"),
      path("M99 117q-4-4-9 0l1 8q4 4 9 0Z", "walker-hand"),
      path("M97 119v5m-4-5v5", "walker-hand-detail"),
    );
    const torso = group(
      "walker-torso",
      path("M42 61 31 70l5 58q24 7 48 0l5-58-11-9-18 11Z", "walker-jacket"),
      path("M49 61 60 75 71 61l-3 37H52Z", "walker-shirt"),
      path("M49 61 60 75 71 61", "walker-collar"),
      path("M56 74h8l3 25-7 8-7-8Z", "walker-tie"),
      path("M56 68h8l2 6-6 5-6-5Z", "walker-tie-knot"),
      path("M39 83 36 124m45-41 3 41M48 103l-3 23m27-23 3 23", "walker-jacket-seam"),
      path("M36 128q24 6 48 0", "walker-jacket-hem"),
    );
    const neck = path("M54 46h12v10q0 4 4 6l-2 5q-8 3-16 0l-2-5q4-2 4-6Z", "walker-neck");

    const ears = group(
      "walker-ears",
      makeSvgElement("circle", { cx: 47, cy: 32, r: 3, class: "walker-ear" }),
      makeSvgElement("circle", { cx: 73, cy: 32, r: 3, class: "walker-ear" }),
      path("M47 30q2 2 0 4m26-4q-2 2 0 4", "walker-ear-detail"),
    );
    const face = path(
      "M47 31q1-11 13-13 12 2 13 13l-2 8q-2 7-11 8Q51 47 49 39Z",
      "walker-face",
    );
    const faceDetail = group(
      "walker-face-detail",
      path("M51 31q4-3 7 0m4 0q4-3 7 0", "walker-brow"),
      makeSvgElement("ellipse", { cx: 54, cy: 36, rx: 2.5, ry: 1.8, class: "walker-eye-white" }),
      makeSvgElement("ellipse", { cx: 66, cy: 36, rx: 2.5, ry: 1.8, class: "walker-eye-white" }),
      makeSvgElement("circle", { cx: 55, cy: 36, r: 1.2, class: "walker-pupil" }),
      makeSvgElement("circle", { cx: 67, cy: 36, r: 1.2, class: "walker-pupil" }),
      path("m60 37-1.5 5 2.5 1m-5 3q4 3 8 0", "walker-face-line"),
    );
    const head = group("walker-head", ears, face, faceDetail);

    const boyHair = group(
      "walker-hair walker-hair-front",
      path("M46 33Q42 18 55 13q15-5 21 9l-2 12-6-7-5 7-5-8-7 7-3-5-2 8Z", "walker-hair-cap"),
      path("M49 19q6-6 12-5m-8 9q7-6 14-6m-5 8q6-4 10-2", "walker-hair-layer"),
    );
    const girlHairBack = group(
      "walker-hair walker-hair-back",
      path("M46 33Q40 17 54 12q16-6 24 11l2 43-6 55-11-3 2-53q-5 7-10 0l2 53-11 3-4-55Z", "walker-hair-long"),
      path("M43 61q7 11 5 52m29-52q-7 11-5 52", "walker-hair-layer"),
    );
    const girlHairFront = group(
      "walker-hair walker-hair-front",
      path("M46 33Q41 17 54 12q16-6 24 11l-2 17q-7-11-16-14-6 7-14 9Z", "walker-hair-fringe"),
      path("M49 18q8-7 14-5m-11 11q8-6 18-6", "walker-hair-layer"),
    );
    const backHair = character === "girl" ? [girlHairBack] : [];
    const frontHair = character === "girl" ? [girlHairFront] : [boyHair];
    const body = group(
      "walker-body",
      backpack,
      ...backHair,
      leftLeg,
      rightLeg,
      neck,
      torso,
      leftArm,
      rightArm,
      head,
      ...frontHair,
    );
    svg.append(defs, shadow, body);
    return svg;
  }

  async function loadCharacterAsset(character) {
    const wrapper = document.createElement("div");
    wrapper.className = `walking-character character-${character}`;
    wrapper.setAttribute("aria-hidden", "true");
    const sprite = document.createElement("img");
    sprite.className = "character-sprite";
    sprite.alt = "";
    wrapper.append(sprite);
    characterAnimator = createCharacterAnimator(character, wrapper, sprite);
    return wrapper;
  }

  // Sprites face left; facing right mirrors them. Walking turns from the front pose to the
  // side first, and releasing plays the same turn in reverse.
  function createCharacterAnimator(character, wrapper, sprite) {
    const counts = { boy: { turn: 4, walk: 8 }, girl: { turn: 3, walk: 5 } }[character];
    const path = (name) => `../images/characters/${character}-${name}.png`;
    const frames = {
      idle: path("idle"),
      turn: Array.from({ length: counts.turn }, (_, index) => path(`turn-${index}`)),
      walk: Array.from({ length: counts.walk }, (_, index) => path(`walk-${index}`)),
    };
    [frames.idle, ...frames.turn, ...frames.walk].forEach((source) => {
      new Image().src = source;
    });

    let turnIndex = -1;
    let walkIndex = 0;
    let wantsWalk = false;
    let timer = 0;
    sprite.src = frames.idle;

    function tick() {
      timer = 0;
      let delay = 80;
      if (wantsWalk) {
        if (turnIndex < frames.turn.length - 1) {
          turnIndex += 1;
          sprite.src = frames.turn[turnIndex];
        } else {
          walkIndex = (walkIndex + 1) % frames.walk.length;
          sprite.src = frames.walk[walkIndex];
          delay = 105;
        }
      } else if (turnIndex >= 0) {
        turnIndex -= 1;
        sprite.src = turnIndex >= 0 ? frames.turn[turnIndex] : frames.idle;
      } else {
        return;
      }
      timer = window.setTimeout(tick, delay);
    }

    return {
      face(moveDirection) {
        wrapper.classList.toggle("facing-right", moveDirection > 0);
      },
      walk(moveDirection) {
        this.face(moveDirection);
        wantsWalk = true;
        if (!timer) tick();
      },
      stop() {
        wantsWalk = false;
        if (!timer) tick();
      },
      get isWalking() {
        return wantsWalk;
      },
      get facingRight() {
        return wrapper.classList.contains("facing-right");
      },
      destroy() {
        window.clearTimeout(timer);
        timer = 0;
        wantsWalk = false;
      },
    };
  }

  async function showWalkingScene() {
    stage = "walking";
    position = 0;
    doorReached = false;

    const screen = makeElement("section", "walk-screen walking-scene");
    const heading = makeElement("h2", "walk-title", walkText.walkingTitle);
    heading.id = "walk-title";
    const description = makeElement("p", "walk-description", walkText.walkingInstructions);
    const viewport = makeElement("div", "corridor-viewport");
    corridorViewport = viewport;
    viewport.append(makeCorridorSvg());
    const selectedCharacter = getState().character;
    characterElement = await loadCharacterAsset(selectedCharacter);
    if (getState().character !== selectedCharacter) {
      characterElement = await loadCharacterAsset(getState().character);
    }
    viewport.append(characterElement);

    exploreProgress = makeElement("p", "map-progress", formatExploreProgress());
    exploreProgress.setAttribute("aria-live", "polite");
    const progressLabel = makeElement("label", "distance-label", walkText.distanceToDoor);
    progressBar = document.createElement("progress");
    progressBar.className = "distance-progress";
    progressBar.max = 1000;
    progressBar.value = 0;
    progressBar.setAttribute("aria-label", walkText.distanceToDoor);
    progressLabel.htmlFor = "door-distance";
    progressBar.id = "door-distance";
    liveAnnouncement = makeElement("p", "walk-live");
    liveAnnouncement.setAttribute("aria-live", "off");

    journeyCard = makeElement("article", "journey-card");
    journeyCard.id = "journey-story-card";
    journeyCard.hidden = true;
    journeyCard.setAttribute("aria-live", "polite");
    journeyCard.setAttribute("aria-atomic", "true");
    journeyCard.setAttribute("aria-labelledby", "journey-stop-title");
    journeyCount = makeElement("p", "journey-count");
    journeyTitle = makeElement("h2", "journey-title");
    journeyTitle.id = "journey-stop-title";
    journeyDetails = makeElement("div", "journey-details");
    const journeyClose = makeButton(walkText.closeStory, "walk-primary journey-close", () => {
      journeyCard.hidden = true;
      if (lastStoryTrigger) lastStoryTrigger.focus();
    });
    journeyCard.append(journeyCount, journeyTitle, journeyDetails, journeyClose);

    const controls = makeElement("div", "walk-controls");
    leftWalkButton = makeButton(walkText.walkLeft, "walk-control");
    leftWalkButton.setAttribute("aria-label", walkText.walkLeft);
    leftWalkButton.prepend(makeArrowIcon("left"));
    rightWalkButton = makeButton(walkText.walkRight, "walk-control");
    rightWalkButton.setAttribute("aria-label", walkText.walkRight);
    rightWalkButton.prepend(makeArrowIcon("right"));
    bindWalkingButton(leftWalkButton, -1);
    bindWalkingButton(rightWalkButton, 1);
    autoButton = makeButton(walkText.autoWalk, "walk-control walk-auto", toggleAutoWalk);
    autoButton.setAttribute("aria-pressed", "false");
    controls.append(leftWalkButton, rightWalkButton, autoButton);

    doorLockedMessage = makeElement("p", "door-lock-message", walkText.doorLocked);
    doorLockedMessage.hidden = true;
    doorLockedMessage.setAttribute("role", "status");
    doorLockedMessage.setAttribute("aria-live", "polite");

    screen.append(
      heading,
      description,
      viewport,
      exploreProgress,
      progressLabel,
      progressBar,
      liveAnnouncement,
      journeyCard,
      controls,
      doorLockedMessage,
    );
    walkingScreen = screen;
    replaceContent(screen);
    updateScenePosition();
    leftWalkButton.focus();
  }

  async function replaceWalkingCharacter(character) {
    if (stage !== "walking" || !characterElement) return;
    const previous = characterAnimator;
    const wasWalking = previous?.isWalking;
    const facingRight = previous?.facingRight;
    const replacement = await loadCharacterAsset(character);
    if (stage !== "walking") return;
    previous?.destroy();
    characterAnimator.face(facingRight ? 1 : -1);
    if (wasWalking) characterAnimator.walk(facingRight ? 1 : -1);
    replacement.style.left = characterElement.style.left;
    characterElement.replaceWith(replacement);
    characterElement = replacement;
    updateScenePosition();
  }

  function setCharacterDirection(moveDirection) {
    characterAnimator?.face(moveDirection);
  }

  window.addEventListener("statechange", (event) => {
    if (event.detail?.character) void replaceWalkingCharacter(event.detail.character);
  });

  function startWalking() {
    showWalkingScene();
  }

  function makeArrowIcon(directionName) {
    const icon = makeSvgElement("svg", {
      viewBox: "0 0 24 24",
      width: 20,
      height: 20,
      "aria-hidden": "true",
    });
    icon.append(makeSvgElement("path", {
      d: directionName === "left" ? "m14 5-7 7 7 7M7 12h13" : "m10 5 7 7-7 7m7-7H4",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }));
    return icon;
  }

  function showJourneyStop(stop, index) {
    visited.add(index);
    saveJourneyProgress();
    journeyCount.textContent = walkText.journeyStopCount
      .replace("{current}", String(index + 1))
      .replace("{total}", String(journeyStops.length));
    journeyTitle.textContent = stop.title;
    populateJourneyDetails(journeyDetails, stop);

    journeyCard.hidden = false;
    liveAnnouncement.textContent = stop.title;
    exploreProgress.textContent = formatExploreProgress();
    if (hasReadAllJourneyStories()) {
      doorLockedMessage.hidden = true;
      if (position >= 1000) openDoor();
    }
  }

  function makeWaxSealIcon() {
    const icon = makeSvgElement("svg", {
      viewBox: "0 0 32 32",
      "aria-hidden": "true",
      focusable: "false",
    });
    icon.append(
      makeSvgElement("circle", { cx: 16, cy: 16, r: 12, class: "wax-seal-ring" }),
      makeSvgElement("path", {
        d: "m16 7 2.4 5.3 5.8.7-4.3 4 1.1 5.8-5-2.9-5 2.9 1.1-5.8-4.3-4 5.8-.7Z",
        class: "wax-seal-mark",
      }),
    );
    return icon;
  }

  function makeReplayIcon() {
    const icon = makeSvgElement("svg", {
      viewBox: "0 0 24 24",
      width: 20,
      height: 20,
      "aria-hidden": "true",
      focusable: "false",
    });
    icon.append(makeSvgElement("path", {
      d: "M20 11a8 8 0 0 0-14.8-4L3 10m0-4v4h4m-3 3a8 8 0 0 0 14.8 4L21 14m0 4v-4h-4",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 1.8,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }));
    return icon;
  }

  function buildJourneyFinale() {
    const screen = makeElement("section", "journey-finale");
    screen.setAttribute("aria-labelledby", "journey-finale-title");

    const header = makeElement("header", "journey-finale-header");
    const heading = makeElement("h1", "journey-finale-title");
    heading.id = "journey-finale-title";
    heading.tabIndex = -1;
    heading.setAttribute("aria-label", journeyFinale.title);
    const firstLine = makeElement("span", "journey-ink-line journey-ink-line-first", "My Education at");
    firstLine.setAttribute("aria-hidden", "true");
    const secondLine = makeElement("span", "journey-ink-line journey-ink-line-second", "ADA University");
    secondLine.setAttribute("aria-hidden", "true");
    heading.append(firstLine, secondLine);
    const subtitle = makeElement("p", "journey-finale-intro", journeyFinale.subtitle);
    const description = makeElement("p", "journey-finale-description", journeyFinale.description);
    const status = makeElement("p", "education-status", journeyFinale.status);
    status.setAttribute("role", "status");
    header.append(heading, subtitle, description, status);

    const letterSection = makeElement("section", "final-letter-section");
    letterSection.setAttribute("aria-labelledby", "final-letter-heading");
    const letterHeading = makeElement("h2", "final-section-title", journeyFinale.letterTitle);
    letterHeading.id = "final-letter-heading";
    letterSection.append(letterHeading);
    const letter = makeElement("article", "sealed-letter");
    const paper = makeElement("div", "sealed-letter-paper");
    paper.id = "degree-letter-content";
    paper.setAttribute("aria-hidden", "true");
    paper.append(
      makeElement("p", "letter-overline", "A note for the road ahead"),
      makeElement("h3", "letter-heading", "My degree"),
    );
    const degreeDetails = makeElement("dl", "degree-details");
    for (const detail of journeyFinale.degreeDetails) {
      const row = makeElement("div", "degree-detail");
      row.append(
        makeElement("dt", "", detail.label),
        makeElement("dd", "", detail.value),
      );
      degreeDetails.append(row);
    }
    paper.append(degreeDetails);

    const envelopeBack = makeElement("div", "letter-envelope-back");
    envelopeBack.setAttribute("aria-hidden", "true");
    const envelopeFlap = makeElement("div", "letter-envelope-flap");
    envelopeFlap.setAttribute("aria-hidden", "true");
    const envelopeFront = makeElement("div", "letter-envelope-front");
    envelopeFront.setAttribute("aria-hidden", "true");
    const seal = makeButton("", "letter-seal", () => {
      setLetterOpen(!letter.classList.contains("is-open"));
    });
    seal.setAttribute("aria-label", journeyFinale.openLetter);
    seal.setAttribute("aria-expanded", "false");
    seal.setAttribute("aria-controls", paper.id);
    seal.title = journeyFinale.openLetter;
    seal.append(makeWaxSealIcon());
    letter.append(paper, envelopeBack, envelopeFlap, envelopeFront, seal);

    function setLetterOpen(isOpen) {
      letter.classList.toggle("is-open", isOpen);
      paper.setAttribute("aria-hidden", String(!isOpen));
      seal.setAttribute("aria-expanded", String(isOpen));
      seal.setAttribute("aria-label", isOpen ? journeyFinale.closeLetter : journeyFinale.openLetter);
      seal.title = isOpen ? journeyFinale.closeLetter : journeyFinale.openLetter;
    }

    if ("IntersectionObserver" in window) {
      const letterObserver = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLetterOpen(true);
          letterObserver.disconnect();
        }
      }, { threshold: 0.35 });
      letterObserver.observe(letter);
    }
    letterSection.append(letter);

    const actions = makeElement("div", "journey-finale-actions");
    const close = makeButton(walkText.returnToAbout, "journey-return", () => {
      returnToAbout(screen);
    });
    close.prepend(makeArrowIcon("left"));
    actions.append(close);

    screen.append(header, actions, letterSection);
    return screen;
  }

  function makeJourneyRecapItem(title, statusText, detailsContent) {
    const details = makeElement("details", "journey-recap-item");
    const summary = document.createElement("summary");
    summary.append(
      makeElement("span", "journey-recap-topic", title),
      makeElement("span", "journey-recap-status", statusText),
    );
    details.append(summary, detailsContent);
    return details;
  }

  function showJourneyRecap() {
    stage = "recap";

    const screen = makeElement("section", "journey-recap");
    const heading = makeElement("h2", "journey-recap-title", walkText.journeyRecapTitle);
    heading.id = "journey-recap-title";
    heading.tabIndex = -1;
    screen.setAttribute("aria-labelledby", heading.id);
    const introduction = makeElement("p", "journey-recap-description", walkText.journeyRecapDescription);
    const list = makeElement("div", "journey-recap-list");

    journeyStops.forEach((stop, index) => {
      const detailsContent = makeElement("div", "journey-recap-content");
      const story = makeElement("div", "journey-details");
      populateJourneyDetails(story, stop);
      detailsContent.append(story);
      list.append(makeJourneyRecapItem(
        stop.title,
        visited.has(index) ? walkText.completed : walkText.notYetRead,
        detailsContent,
      ));
    });

    const adaContent = makeElement("div", "journey-recap-content");
    adaContent.append(
      makeElement("p", "journey-recap-subtitle", journeyFinale.subtitle),
      makeElement("p", "journey-recap-description", journeyFinale.description),
    );
    const degreeDetails = makeElement("dl", "journey-recap-degree-details");
    for (const detail of journeyFinale.degreeDetails) {
      const row = makeElement("div", "");
      row.append(
        makeElement("dt", "", detail.label),
        makeElement("dd", "", detail.value),
      );
      degreeDetails.append(row);
    }
    adaContent.append(degreeDetails);
    list.append(makeJourneyRecapItem(
      "ADA University",
      journeyCompleted ? walkText.completed : walkText.notYetReached,
      adaContent,
    ));

    const actions = makeElement("div", "journey-finale-actions");
    const retake = makeButton(walkText.retakeJourney, "journey-retake", () => {
      resetJourneyProgress();
      showMap();
      content.scrollIntoView({
        block: "start",
        behavior: reducedMotion.matches ? "auto" : "smooth",
      });
      content.querySelector(".walk-primary")?.focus({ preventScroll: true });
    });
    retake.prepend(makeReplayIcon());
    actions.append(retake);

    screen.append(heading, introduction, list, actions);
    replaceContent(screen);
  }

  function returnToAbout(screen) {
    const revealAbout = () => {
      showJourneyRecap();
      content.scrollIntoView({
        block: "start",
        behavior: reducedMotion.matches ? "auto" : "smooth",
      });
      content.querySelector(".journey-recap-title")?.focus({ preventScroll: true });
    };

    if (reducedMotion.matches) {
      revealAbout();
      return;
    }

    screen.classList.add("is-closing");
    window.setTimeout(revealAbout, 340);
  }

  function showJourneyEpilogue() {
    stage = "complete";

    const revealFinale = () => {
      const screen = buildJourneyFinale();
      replaceContent(screen);
      screen.scrollIntoView({ block: "start", behavior: "auto" });
      screen.querySelector("h1").focus({ preventScroll: true });
    };

    if (reducedMotion.matches) {
      revealFinale();
      return;
    }

    walkingScreen.classList.add("scene-transitioning");
    window.setTimeout(revealFinale, 520);
  }

  function updateScenePosition() {
    if (!corridorViewport || !characterElement) return;
    const worldX = characterStart + ((characterGoal - characterStart) * position) / 1000;
    const viewportWidth = corridorViewport.clientWidth || 1;
    const anchor = Math.min(viewportWidth * 0.34, 250);
    const camera = Math.max(0, Math.min(worldX - anchor, worldWidth - viewportWidth));
    const sceneOffset = `translate(${-camera} 0)`;

    corridorWall.setAttribute("transform", sceneOffset);
    corridorBack.setAttribute("transform", sceneOffset);
    corridorFront.setAttribute("transform", sceneOffset);
    characterElement.style.left = `${worldX - camera}px`;
    progressBar.value = position;
    progressBar.setAttribute("aria-valuetext", `${Math.round(position / 10)}%`);
  }

  function moveBy(amount) {
    if (stage !== "walking" || doorReached) return;
    if (amount) setCharacterDirection(amount < 0 ? -1 : 1);
    position = Math.max(0, Math.min(1000, position + amount));
    updateScenePosition();
    if (position < 1000) doorLockedMessage.hidden = true;
    if (position >= 1000) openDoor();
  }

  function bindWalkingButton(button, moveDirection) {
    button.addEventListener("pointerdown", (event) => {
      if (stage !== "walking" || doorReached || event.button !== 0) return;
      event.preventDefault();
      if (autoWalking) stopMovement();
      pressedWalkButton = button;
      pressedWalkDirection = moveDirection;
      pointerWalkStarted = false;
      if (reducedMotion.matches) {
        moveBy(moveDirection * 35);
      } else {
        pointerHoldTimer = window.setTimeout(() => {
          pointerHoldTimer = 0;
          pointerWalkStarted = true;
          startMovement(moveDirection);
        }, 140);
      }
    });

    button.addEventListener("click", (event) => {
      if (event.detail > 0) return;
      stepCharacter(moveDirection);
    });
  }

  function releaseWalkingButton(event) {
    if (!pressedWalkButton) return;
    const wasTap = Boolean(pointerHoldTimer);
    const wasWalking = pointerWalkStarted;
    const releaseDirection = pressedWalkDirection;
    pressedWalkButton = null;
    pressedWalkDirection = 0;
    pointerWalkStarted = false;
    if (pointerHoldTimer) window.clearTimeout(pointerHoldTimer);
    pointerHoldTimer = 0;
    if (reducedMotion.matches) return;
    if (event.type === "pointerup" && wasTap) {
      stepCharacter(releaseDirection);
    } else if (wasWalking) {
      if (event.type === "pointerup") {
        direction = 0;
        if (heldStepTimer) window.clearInterval(heldStepTimer);
        heldStepTimer = 0;
      } else {
        stopMovement();
      }
    }
  }

  function stepCharacter(directionValue) {
    if (stage !== "walking" || doorReached) return;
    setCharacterDirection(directionValue);
    if (autoWalking || direction || heldStepTimer) stopMovement();
    if (animationFrame) return;
    if (reducedMotion.matches) {
      moveBy(directionValue * 35);
      return;
    }

    animateStep(directionValue);
  }

  function animateStep(moveDirection) {
    if (stage !== "walking" || doorReached || animationFrame) return;
    const start = position;
    const target = Math.max(0, Math.min(1000, start + moveDirection * 35));
    if (target === start) return;

    characterAnimator?.walk(moveDirection);
    const startedAt = performance.now();
    const stepDuration = 420;

    function advanceStep(time) {
      const progress = Math.min(1, (time - startedAt) / stepDuration);
      const eased = 1 - ((1 - progress) ** 3);
      moveBy((target - start) * eased - (position - start));
      if (progress < 1 && !doorReached) {
        animationFrame = window.requestAnimationFrame(advanceStep);
      } else {
        animationFrame = 0;
        if (!direction && !autoWalking) characterAnimator?.stop();
      }
    }

    animationFrame = window.requestAnimationFrame(advanceStep);
  }

  function openDoor() {
    if (doorReached) return;
    if (!hasReadAllJourneyStories()) {
      stopMovement();
      doorLockedMessage.hidden = false;
      liveAnnouncement.textContent = walkText.doorLocked;
      return;
    }

    doorReached = true;
    journeyCompleted = true;
    saveJourneyProgress();
    stopMovement();
    doorLockedMessage.hidden = true;
    leftWalkButton.disabled = true;
    rightWalkButton.disabled = true;
    autoButton.disabled = true;
    walkingScreen.classList.add("door-open");
    liveAnnouncement.textContent = journeyFinale.title;
    window.setTimeout(showJourneyEpilogue, reducedMotion.matches ? 0 : 1350);
  }

  function startMovement(moveDirection) {
    if (stage !== "walking" || doorReached) return;
    direction = moveDirection;
    if (heldStepTimer) return;
    heldStepTimer = window.setInterval(() => {
      if (!direction || stage !== "walking" || doorReached) {
        window.clearInterval(heldStepTimer);
        heldStepTimer = 0;
        return;
      }
      animateStep(direction);
    }, 460);
    animateStep(moveDirection);
  }

  function stopMovement() {
    direction = 0;
    activeKey = "";
    pressedWalkButton = null;
    pressedWalkDirection = 0;
    pointerWalkStarted = false;
    if (pointerHoldTimer) window.clearTimeout(pointerHoldTimer);
    pointerHoldTimer = 0;
    if (heldStepTimer) window.clearInterval(heldStepTimer);
    heldStepTimer = 0;
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    characterAnimator?.stop();
    if (autoTimer) window.clearInterval(autoTimer);
    autoTimer = 0;
    autoWalking = false;
    if (autoButton) {
      autoButton.textContent = walkText.autoWalk;
      autoButton.setAttribute("aria-pressed", "false");
    }
  }

  function toggleAutoWalk() {
    if (stage !== "walking" || doorReached) return;
    if (autoWalking) {
      stopMovement();
      return;
    }
    if (animationFrame) stopMovement();
    autoWalking = true;
    autoButton.textContent = walkText.stopAutoWalk;
    autoButton.setAttribute("aria-pressed", "true");
    if (reducedMotion.matches) {
      autoTimer = window.setInterval(() => moveBy(35), 420);
    } else {
      startMovement(1);
    }
  }

  function keyDirection(event) {
    const key = event.key.toLowerCase();
    if (key === "arrowright" || key === "d") return 1;
    if (key === "arrowleft" || key === "a") return -1;
    return 0;
  }

  window.addEventListener("keydown", (event) => {
    if (stage !== "map-walking" || !mapWalkWaiting) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    continueMapWalk();
  });

  window.addEventListener("keydown", (event) => {
    if (stage !== "walking" || doorReached) return;
    const moveDirection = keyDirection(event);
    if (!moveDirection) return;
    event.preventDefault();
    if (reducedMotion.matches) {
      if (!event.repeat) moveBy(moveDirection * 35);
      return;
    }
    if (autoWalking) stopMovement();
    if (event.repeat && animationFrame) return;
    stepCharacter(moveDirection);
    activeKey = event.key.toLowerCase();
  });

  window.addEventListener("keyup", (event) => {
    if (stage !== "walking" || !activeKey) return;
    if (event.key.toLowerCase() === activeKey) activeKey = "";
  });

  window.addEventListener("pointerup", releaseWalkingButton);
  window.addEventListener("pointercancel", releaseWalkingButton);
  window.addEventListener("blur", stopMovement);
  window.addEventListener("resize", updateScenePosition);

  if (mapMobile.addEventListener) {
    mapMobile.addEventListener("change", () => {
      if (stage === "map") {
        const svg = content.querySelector(".castle-map");
        if (svg) drawMap(svg);
        const key = content.querySelector(".castle-map-key");
        if (key) key.hidden = !mapMobile.matches;
      }
    });
  }

  if (journeyCompleted) {
    showJourneyRecap();
  } else {
    showMap();
  }
  content.hidden = false;
  fallback.hidden = true;
  if (window.location.hash === "#journey") {
    content.scrollIntoView({ block: "start" });
  }
}
