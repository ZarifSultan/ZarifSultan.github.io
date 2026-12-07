import { getState, setState } from "./state.js";

const root = document.documentElement;
const menuButton = document.querySelector(".nav-toggle");
const menu = document.querySelector(".nav-menu");
const modeButton = document.querySelector("[data-mode-toggle]");
const modeLabel = document.querySelector("[data-mode-label]");

function applyState(state) {
  root.dataset.house = state.house;
  root.dataset.mode = state.mode;

  if (modeLabel) {
    modeLabel.textContent = state.mode === "dark"
      ? "Switch to candlelit mode"
      : "Switch to starry mode";
  }
}

applyState(getState());
root.classList.add("js-enabled");

if (menuButton && menu) {
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => {
    const isExpanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isExpanded));
    menu.classList.toggle("is-open", !isExpanded);
  });
}

if (modeButton) {
  modeButton.hidden = false;
  modeButton.addEventListener("click", () => {
    const state = getState();
    setState({ mode: state.mode === "light" ? "dark" : "light" });
  });
}

document.querySelectorAll("[data-replay-intro]").forEach((link) => {
  link.addEventListener("click", () => {
    setState({ introDone: false });
  });
});

window.addEventListener("statechange", (event) => {
  applyState(event.detail);
});

const year = document.querySelector("[data-current-year]");

if (year) {
  year.textContent = String(new Date().getFullYear());
}

const profilePhoto = document.querySelector("[data-profile-photo]");

if (profilePhoto) {
  if (profilePhoto.complete) {
    profilePhoto.hidden = profilePhoto.naturalWidth === 0;
  } else {
    profilePhoto.addEventListener("load", () => {
      profilePhoto.hidden = false;
    }, { once: true });
  }
}
