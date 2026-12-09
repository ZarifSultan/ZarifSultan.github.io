import { getState, setState } from "./state.js";

const beginLink = document.querySelector("[data-begin-exploring]");
const characterToggle = document.querySelector("[data-character-toggle]");
let chooser;
let returnFocus;

function updateCharacterToggle(state = getState()) {
  if (!characterToggle) return;
  const currentCharacter = state.character === "boy" ? "Boy" : "Girl";
  characterToggle.setAttribute("aria-label", `Choose character, currently ${currentCharacter}`);
  characterToggle.title = "Choose character";
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeCharacterPreview(character) {
  const namespace = "http://www.w3.org/2000/svg";
  const preview = document.createElementNS(namespace, "svg");
  preview.setAttribute("viewBox", "0 0 120 140");
  preview.setAttribute("class", "character-choice-preview");
  preview.setAttribute("aria-hidden", "true");

  const face = document.createElementNS(namespace, "circle");
  face.setAttribute("cx", "60");
  face.setAttribute("cy", "42");
  face.setAttribute("r", "21");
  face.setAttribute("class", "character-choice-face");

  const hair = document.createElementNS(namespace, "path");
  hair.setAttribute("class", "character-choice-hair");
  hair.setAttribute("d", character === "girl"
    ? "M37 48c-4-25 9-39 24-39 19 0 28 17 22 42l-7 12-3-28c-10 5-19 6-31 6l-1 22Z"
    : "M39 43c-4-25 12-34 25-32 17 2 23 14 17 34-4-13-12-19-23-20-5 7-11 12-19 13Z");

  const robe = document.createElementNS(namespace, "path");
  robe.setAttribute("class", "character-choice-robe");
  robe.setAttribute("d", "M41 69 25 81l-10 47h90L95 81 79 69 60 81Z");

  const collar = document.createElementNS(namespace, "path");
  collar.setAttribute("class", "character-choice-collar");
  collar.setAttribute("d", "m42 71 18 18 19-18");

  const features = document.createElementNS(namespace, "path");
  features.setAttribute("class", "character-choice-features");
  features.setAttribute("d", "M52 43h.01M68 43h.01m-8 5-2 5 3 1m-6 5q5 4 10 0");

  preview.append(robe, face, hair, features, collar);
  return preview;
}

function closeChooser() {
  if (!chooser) return;
  chooser.hidden = true;
  chooser.remove();
  chooser = null;
  document.body.classList.remove("character-dialog-open");
  returnFocus?.focus();
  returnFocus = null;
}

async function loadCharacterPreview(character) {
  const fileName = character === "girl" ? "girl.svg" : "boy.svg";
  try {
    const response = await fetch(new URL(`../characters/${fileName}`, import.meta.url));
    if (!response.ok) throw new Error(`Character preview request failed with status ${response.status}.`);
    const markup = await response.text();
    const parsed = new DOMParser().parseFromString(markup, "image/svg+xml");
    const preview = document.importNode(parsed.documentElement, true);
    preview.classList.add("character-choice-preview");
    preview.setAttribute("aria-hidden", "true");
    return preview;
  } catch (error) {
    console.warn(`Could not load ${fileName} preview; using the built-in preview fallback.`, error);
    return makeCharacterPreview(character);
  }
}

async function openChooser(redirectAfterChoice = false) {
  if (chooser) return;
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  chooser = makeElement("section", "character-dialog-overlay");
  chooser.setAttribute("role", "dialog");
  chooser.setAttribute("aria-modal", "true");
  chooser.setAttribute("aria-labelledby", "character-dialog-title");
  chooser.addEventListener("click", (event) => {
    if (event.target === chooser) closeChooser();
  });
  chooser.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeChooser();
    }
  });

  const dialog = makeElement("div", "character-dialog");
  const close = makeElement("button", "character-dialog-close", "Close");
  close.type = "button";
  close.addEventListener("click", closeChooser);

  const title = makeElement("h2", "", "Choose your character");
  title.id = "character-dialog-title";
  const description = makeElement("p", "character-dialog-description", "Choose the character who will walk through the journey.");
  const choices = makeElement("div", "character-choice-grid");
  const selectedCharacter = getState();

  for (const [value, label] of [["boy", "Boy"], ["girl", "Girl"]]) {
    const choice = makeElement("button", "character-choice");
    choice.type = "button";
    choice.dataset.character = value;
    choice.setAttribute("aria-pressed", String(
      selectedCharacter.characterSelected && selectedCharacter.character === value,
    ));
    const preview = await loadCharacterPreview(value);
    if (!chooser) return;
    choice.append(preview, makeElement("span", "", label));
    choice.addEventListener("click", () => {
      setState({ character: value, characterSelected: true });
      closeChooser();
      if (redirectAfterChoice && beginLink) {
        window.location.href = beginLink.href;
      }
    });
    choices.append(choice);
  }

  dialog.append(close, title, description, choices);
  chooser.append(dialog);
  document.body.append(chooser);
  document.body.classList.add("character-dialog-open");
  choices.querySelector("[aria-pressed='true']")?.focus();
  if (!choices.querySelector("[aria-pressed='true']")) choices.querySelector("button")?.focus();
}

if (characterToggle) {
  characterToggle.hidden = false;
  updateCharacterToggle();
  characterToggle.addEventListener("click", () => { void openChooser(); });
}

if (beginLink) {
  beginLink.addEventListener("click", (event) => {
    if (!getState().characterSelected) {
      event.preventDefault();
      void openChooser(true);
    }
  });
}

window.addEventListener("statechange", (event) => {
  updateCharacterToggle(event.detail);
});
