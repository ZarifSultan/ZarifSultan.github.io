(function () {
  const root = document.documentElement;
  let mode = root.dataset.mode === "dark" ? "dark" : "light";

  try {
    const stored = window.localStorage.getItem("portfolio-state");
    if (stored) {
      const state = JSON.parse(stored);
      if (state && (state.mode === "light" || state.mode === "dark")) mode = state.mode;
    }
  } catch {
    // The HTML defaults remain active when browser storage is unavailable.
  }

  root.dataset.mode = mode;
})();
