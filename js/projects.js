import { projectLabels, projects } from "./projects-data.js";

const iconShapes = {
  logic: [
    { tag: "path", attributes: { d: "M4 20h8V8H4zM12 14h7m-2-2 2 2-2 2M4 4h8M8 4v4" } },
    { tag: "circle", attributes: { cx: "6", cy: "14", r: "1", fill: "currentColor", stroke: "none" } },
  ],
  code: [
    { tag: "path", attributes: { d: "m13 5-6 14M5 8l-4 4 4 4m14-8 4 4-4 4" } },
    { tag: "path", attributes: { d: "M8 4h8" } },
  ],
  robot: [
    { tag: "rect", attributes: { x: "5", y: "8", width: "14", height: "11", rx: "2" } },
    { tag: "path", attributes: { d: "M12 4v4m-4 4h.01M16 12h.01M8 19v3m8-3v3M2 15h3m14 0h3" } },
    { tag: "circle", attributes: { cx: "12", cy: "4", r: "1", fill: "currentColor", stroke: "none" } },
  ],
};

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeIcon(name) {
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("class", "project-icon");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");

  for (const shape of iconShapes[name] || []) {
    const element = document.createElementNS(namespace, shape.tag);
    for (const [attribute, value] of Object.entries(shape.attributes)) {
      element.setAttribute(attribute, value);
    }
    icon.append(element);
  }

  return icon;
}

function makeCard(project) {
  const card = makeElement("article", "project-card");
  card.dataset.project = String(project.number);

  const header = makeElement("header", "project-card-header");
  header.append(
    makeElement("span", "project-card-number", String(project.number).padStart(2, "0")),
    makeIcon(project.icon),
  );
  card.append(header);

  if (project.image) {
    const imagePanel = makeElement("div", "project-card-image");
    imagePanel.style.backgroundImage = `url("${project.image}")`;
    imagePanel.setAttribute("role", "img");
    imagePanel.setAttribute("aria-label", project.title);
    card.append(imagePanel);
  }

  const content = makeElement("div", "project-card-content");
  content.append(
    makeElement("h2", "project-card-title", project.title),
    makeElement("p", "project-card-description", project.description),
    makeElement("p", "project-card-detail", `${projectLabels.role} ${project.role}`),
    makeElement("p", "project-card-detail", `${projectLabels.team} ${project.team}`),
  );

  const videos = makeElement("div", "project-videos");
  videos.append(makeElement("h3", "project-videos-title", projectLabels.videos));

  for (const video of project.videos) {
    const videoFrame = makeElement("div", "project-video");
    const iframe = document.createElement("iframe");
    iframe.src = video.url;
    iframe.title = `${project.title}: ${video.title}`;
    iframe.loading = "lazy";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    videoFrame.append(iframe);
    videos.append(videoFrame);
  }

  content.append(videos);
  card.append(content);
  return card;
}

const grid = document.querySelector("[data-project-grid]");

if (grid) {
  const fragment = document.createDocumentFragment();
  for (const project of projects) {
    fragment.append(makeCard(project));
  }
  grid.append(fragment);
}
