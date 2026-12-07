const printButton = document.querySelector("[data-print-cv]");

if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener("click", () => window.print());
}
