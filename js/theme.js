(function () {
  const root = document.documentElement;
  const validHouses = ["neutral", "gryffindor", "hufflepuff", "ravenclaw", "slytherin"];
  let house = validHouses.includes(root.dataset.house) ? root.dataset.house : "neutral";
  let mode = root.dataset.mode === "dark" ? "dark" : "light";

  try {
    const stored = window.localStorage.getItem("portfolio-state");
    if (stored) {
      const state = JSON.parse(stored);
      if (state && validHouses.includes(state.house)) house = state.house;
      if (state && (state.mode === "light" || state.mode === "dark")) mode = state.mode;
    }
  } catch {
    // The HTML defaults remain active when browser storage is unavailable.
  }

  root.dataset.house = house;
  root.dataset.mode = mode;
})();
