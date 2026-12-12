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
  card.id = `project-${project.number}`;

  const header = makeElement("header", "project-card-header");
  const detailsId = `project-details-${project.number}`;
  const toggle = makeElement("button", "project-card-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "true");
  toggle.setAttribute("aria-controls", detailsId);
  toggle.setAttribute("aria-label", `View details for ${project.title}`);
  const number = makeElement("span", "project-card-number", String(project.number).padStart(2, "0"));
  const title = makeElement("span", "project-card-name", project.title);
  toggle.append(number, makeIcon(project.icon), title);
  header.append(toggle);
  const overview = makeElement("div", "project-card-overview");
  overview.append(header);

  const imagePaths = project.images || (project.image ? [project.image] : []);
  const imagePanel = makeElement("div", "project-card-image");
  if (imagePaths.length) {
    imagePanel.classList.add("project-photo-gallery");
    for (const imagePath of imagePaths) {
      const image = makeElement("div", "project-photo");
      image.style.backgroundImage = `url("${imagePath}")`;
      image.setAttribute("role", "img");
      image.setAttribute("aria-label", project.title);
      imagePanel.append(image);
    }
  } else {
    imagePanel.classList.add("project-photo-placeholder");
    imagePanel.setAttribute("aria-label", `${project.title} project image placeholder`);
    imagePanel.append(
      makeElement("span", "project-photo-mark", "✧"),
      makeElement("span", "project-photo-label", "Project image"),
    );
  }
  imagePanel.setAttribute("role", "img");
  imagePanel.setAttribute("aria-label", imagePanel.getAttribute("aria-label") || project.title);
  overview.append(imagePanel);
  card.append(overview);

  const content = makeElement("div", "project-card-content");
  content.id = detailsId;
  content.hidden = false;
  content.append(
    makeElement("h2", "project-card-title", project.title),
    makeElement("p", "project-card-description", project.description),
    makeElement("p", "project-card-detail", `${projectLabels.role} ${project.role}`),
    makeElement("p", "project-card-detail", `${projectLabels.team} ${project.team}`),
  );

  const projectLink = makeElement("a", "project-card-link", "Open project link");
  projectLink.href = project.videos[0]?.url || "#";
  projectLink.target = "_blank";
  projectLink.rel = "noreferrer";
  content.append(projectLink);

  if (project.game) {
    const gameLink = makeElement("a", "button project-card-game-link", project.game.title);
    gameLink.href = project.game.url;
    content.append(gameLink);
  }

  const videos = makeElement("div", "project-videos");
  videos.append(makeElement("h3", "project-videos-title", projectLabels.videos));

  for (const video of project.videos) {
    const videoLink = makeElement("a", "project-video-link", `Watch: ${video.title}`);
    videoLink.href = video.url;
    videoLink.target = "_blank";
    videoLink.rel = "noreferrer";
    videos.append(videoLink);
  }

  content.append(videos);
  card.append(content);
  card.classList.add("is-expanded");
  toggle.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", `View details for ${project.title}`);
    card.classList.add("is-expanded");
    content.hidden = false;
    content.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  return card;
}

const grid = document.querySelector("[data-project-grid]");

if (grid) {
  const fragment = document.createDocumentFragment();
  for (const project of projects) {
    fragment.append(makeCard(project));
  }
  grid.append(fragment);

  const requestedProject = window.location.hash.match(/^#project-(\d+)$/);
  if (requestedProject) {
    const card = document.getElementById(`project-${requestedProject[1]}`);
    card?.querySelector(".project-card-toggle")?.click();
  }
}
