const STORAGE_KEY = "portfolio-state";
const DEFAULT_STATE = Object.freeze({
  character: "boy",
  characterSelected: false,
  mode: "light",
});
const VALID_KEYS = Object.keys(DEFAULT_STATE);

let memoryState = { ...DEFAULT_STATE };
let initialized = false;

function validateState(state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    throw new TypeError("State must be an object.");
  }
  if (state.character !== undefined && !["boy", "girl"].includes(state.character)) {
    throw new TypeError('Character must be "boy" or "girl".');
  }
  if (state.characterSelected !== undefined && typeof state.characterSelected !== "boolean") {
    throw new TypeError("characterSelected must be a boolean.");
  }
  if (state.mode !== undefined && !["light", "dark"].includes(state.mode)) {
    throw new TypeError('Mode must be "light" or "dark".');
  }
  if (Object.keys(state).some((key) => !VALID_KEYS.includes(key))) {
    throw new TypeError("State contains an unknown property.");
  }
}

function initializeState() {
  if (initialized) return;
  initialized = true;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      const savedState = {};
      for (const key of VALID_KEYS) {
        if (parsed && Object.prototype.hasOwnProperty.call(parsed, key)) {
          savedState[key] = parsed[key];
        }
      }
      if (savedState.character !== undefined && savedState.characterSelected === undefined) {
        savedState.characterSelected = true;
      }
      validateState(savedState);
      memoryState = { ...DEFAULT_STATE, ...savedState };
    }
  } catch {
    memoryState = { ...DEFAULT_STATE };
  }
}

export function getState() {
  initializeState();
  return { ...memoryState };
}

export function setState(update) {
  validateState(update);
  initializeState();
  memoryState = { ...memoryState, ...update };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
  } catch {
    // Keep using memoryState when browser storage is unavailable.
  }

  window.dispatchEvent(new CustomEvent("statechange", { detail: { ...memoryState } }));
  return { ...memoryState };
}
