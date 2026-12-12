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
  const preview = document.createElement("img");
  preview.className = "character-choice-preview";
  preview.src = `../images/characters/${character}-idle.png`;
  preview.alt = "";
  preview.setAttribute("aria-hidden", "true");
  return preview;
}

export async function openCharacterChooser(onChoice) {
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
      onChoice?.();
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
  characterToggle.addEventListener("click", () => { void openCharacterChooser(); });
}

if (beginLink) {
  beginLink.addEventListener("click", (event) => {
    if (!getState().characterSelected) {
      event.preventDefault();
      void openCharacterChooser(() => {
        window.location.href = beginLink.href;
      });
    }
  });
}

window.addEventListener("statechange", (event) => {
  updateCharacterToggle(event.detail);
});
