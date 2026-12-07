import { aboutText } from "./about-data.js";
import "./walk.js";

const pageHeading = document.querySelector("[data-about-heading]");
const summaryHeading = document.querySelector("[data-about-summary-heading]");
const summary = document.querySelector("[data-about-summary]");
const cvLink = document.querySelector("[data-about-cv-link]");
const fallbackHeading = document.querySelector("[data-about-fallback] h2");
const journey = document.querySelector("[data-journey-walk]");

if (pageHeading) pageHeading.textContent = aboutText.heading;
if (summaryHeading) summaryHeading.textContent = aboutText.summaryHeading;
if (summary) summary.textContent = aboutText.summary;
if (cvLink) cvLink.textContent = aboutText.cvLink;
if (fallbackHeading) fallbackHeading.textContent = aboutText.fallbackHeading;
if (journey) journey.setAttribute("aria-label", aboutText.mapLabel);
