import { getState, setState } from "./state.js";
import { houses, introText, questions } from "./intro-data.js";

const overlay = document.querySelector("#intro");
const content = overlay?.querySelector("[data-intro-content]");

if (overlay && content && !getState().introDone) {
  const skipButton = overlay.querySelector("[data-skip-intro]");
  const background = [...document.body.children].filter((child) => child !== overlay);
  const scores = { R: 0, H: 0, G: 0, S: 0 };
  let questionIndex = 0;
  let lastAnswerHouse = "";
  let currentStep = "sorting";

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function makeButton(text, className, onClick) {
    const button = makeElement("button", className, text);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  function replaceContent(...children) {
    content.classList.remove("intro-content-enter");
    content.replaceChildren(...children);
    void content.offsetWidth;
    content.classList.add("intro-content-enter");
  }

  function shuffled(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function focusableElements() {
    return [...overlay.querySelectorAll("button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])")]
      .filter((element) => !element.hidden && element.getClientRects().length > 0);
  }

  function focusRelative(elements, direction) {
    if (!elements.length) return;
    const currentIndex = elements.indexOf(document.activeElement);
    const nextIndex = currentIndex < 0
      ? (direction > 0 ? 0 : elements.length - 1)
      : (currentIndex + direction + elements.length) % elements.length;
    elements[nextIndex].focus();
  }

  function handleOverlayKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      finishIntro();
      return;
    }

    if (event.key === "Tab") {
      const elements = focusableElements();
      if (!elements.length) {
        event.preventDefault();
        overlay.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      const options = overlay.querySelectorAll(".intro-answer, .intro-character");
      if (options.length) {
        event.preventDefault();
        focusRelative([...options], 1);
      }
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      const options = overlay.querySelectorAll(".intro-answer, .intro-character");
      if (options.length) {
        event.preventDefault();
        focusRelative([...options], -1);
      }
      return;
    }

    if (/^[1-4]$/.test(event.key) && currentStep === "sorting") {
      const answer = overlay.querySelectorAll(".intro-answer")[Number(event.key) - 1];
      if (answer) {
        event.preventDefault();
        answer.click();
      }
    }
  }

  function renderQuestion() {
    currentStep = "sorting";
    const question = questions[questionIndex];
    const progressText = introText.questionProgress
      .replace("{current}", String(questionIndex + 1))
      .replace("{total}", String(questions.length));
    const progressLabel = makeElement("p", "intro-progress", progressText);
    const progress = document.createElement("progress");
    progress.className = "intro-progress-bar";
    progress.max = questions.length;
    progress.value = questionIndex + 1;
    progress.setAttribute("aria-label", introText.progressLabel);

    const heading = makeElement("h1", "intro-title", introText.sortingTitle);
    heading.id = "intro-title";
    const prompt = makeElement("p", "intro-question", question.prompt);
    const answers = makeElement("div", "intro-answers");

    for (const answer of shuffled(question.answers)) {
      answers.append(makeButton(answer.text, "intro-answer", () => submitAnswer(answer)));
    }

    replaceContent(progressLabel, progress, heading, prompt, answers);
    answers.querySelector("button").focus();
  }

  function submitAnswer(answer) {
    scores[answer.house] += 1;
    lastAnswerHouse = answer.house;
    questionIndex += 1;

    if (questionIndex < questions.length) {
      renderQuestion();
      return;
    }

    const highestScore = Math.max(...Object.values(scores));
    const tiedHouses = Object.keys(scores).filter((house) => scores[house] === highestScore);
    const winningHouse = tiedHouses.includes(lastAnswerHouse) ? lastAnswerHouse : tiedHouses[0];
    showHouseReveal(winningHouse);
  }

  function makeEmblem(houseName) {
    const namespace = "http://www.w3.org/2000/svg";
    const emblem = document.createElementNS(namespace, "svg");
    emblem.classList.add("intro-emblem");
    emblem.setAttribute("viewBox", "0 0 100 100");
    emblem.setAttribute("role", "img");
    emblem.setAttribute("aria-label", introText.emblem.replace("{house}", houseName));

    const diamond = document.createElementNS(namespace, "path");
    diamond.setAttribute("d", "M50 5 92 50 50 95 8 50Z");
    diamond.setAttribute("class", "emblem-diamond");
    const ring = document.createElementNS(namespace, "circle");
    ring.setAttribute("cx", "50");
    ring.setAttribute("cy", "50");
    ring.setAttribute("r", "20");
    ring.setAttribute("class", "emblem-ring");
    const star = document.createElementNS(namespace, "path");
    star.setAttribute("d", "M50 34 54 46 66 50 54 54 50 66 46 54 34 50 46 46Z");
    star.setAttribute("class", "emblem-star");
    emblem.append(diamond, ring, star);
    return emblem;
  }

  function showHouseReveal(houseCode) {
    currentStep = "reveal";
    const house = houses[houseCode];
    setState({ house: house.value });
    document.documentElement.dataset.house = house.value;

    const heading = makeElement("h1", "intro-title", `You belong to ${house.name}`);
    heading.id = "intro-title";
    const reveal = makeElement("div", "intro-reveal");
    reveal.append(makeEmblem(house.name));
    const motto = makeElement("p", "intro-motto", house.motto);
    const next = makeButton(introText.revealContinue, "intro-primary", renderCharacter);
    replaceContent(heading, reveal, motto, next);
    next.focus();
  }

  function makeCharacterPreview(character) {
    const namespace = "http://www.w3.org/2000/svg";
    const preview = document.createElementNS(namespace, "svg");
    preview.setAttribute("viewBox", "0 0 120 140");
    preview.setAttribute("aria-hidden", "true");
    preview.classList.add("character-preview");

    const face = document.createElementNS(namespace, "circle");
    face.setAttribute("cx", "60");
    face.setAttribute("cy", "42");
    face.setAttribute("r", "21");
    face.setAttribute("class", "character-face");

    const hair = document.createElementNS(namespace, "path");
    hair.setAttribute("class", "character-hair");
    hair.setAttribute("d", character === "boy"
      ? "M39 43c-4-25 12-34 25-32 17 2 23 14 17 34-4-13-12-19-23-20-5 7-11 12-19 13Z"
      : "M37 48c-4-25 9-39 24-39 19 0 28 17 22 42l-7 12-3-28c-10 5-19 6-31 6l-1 22Z");

    const arms = document.createElementNS(namespace, "path");
    arms.setAttribute("class", "character-arms");
    arms.setAttribute("d", "M39 76 25 86l-9 29 10 5 13-27m42-17 14 10 9 29-10 5-13-27");

    const robe = document.createElementNS(namespace, "path");
    robe.setAttribute("class", "character-robe");
    robe.setAttribute("d", "M41 69 25 81l-10 47h90L95 81 79 69 60 81Z");

    const robeDetail = document.createElementNS(namespace, "path");
    robeDetail.setAttribute("class", "character-robe-detail");
    robeDetail.setAttribute("d", "m42 71 18 18 19-18m-44 42 25 5 24-5m-23-23v26");

    const scarf = document.createElementNS(namespace, "path");
    scarf.setAttribute("class", "character-scarf");
    scarf.setAttribute("d", "m49 68 11 13 11-13 8 9-7 29-12-8-12 8-7-29Z");

    const scarfEnd = document.createElementNS(namespace, "path");
    scarfEnd.setAttribute("class", "character-scarf-end");
    scarfEnd.setAttribute("d", "m49 99-2 28 13-7 12 7-2-28");

    const faceDetail = document.createElementNS(namespace, "path");
    faceDetail.setAttribute("class", "character-face-detail");
    faceDetail.setAttribute("d", "M52 43h.01M68 43h.01m-8 5-2 5 3 1m-6 5q5 4 10 0");

    const scarfStripe = document.createElementNS(namespace, "path");
    scarfStripe.setAttribute("class", "character-scarf-stripe");
    scarfStripe.setAttribute("d", "m51 81 9 10 9-10m-21 25 12-7 12 7");

    preview.append(arms, robe, robeDetail, face, hair, faceDetail, scarfEnd, scarf, scarfStripe);
    return preview;
  }

  function renderCharacter() {
    currentStep = "character";
    const heading = makeElement("h1", "intro-title", introText.characterTitle);
    heading.id = "intro-title";
    const description = makeElement("p", "intro-question", introText.characterDescription);
    const choices = makeElement("div", "intro-characters");
    const currentCharacter = getState().character;

    for (const character of ["boy", "girl"]) {
      const label = introText[character];
      const button = makeButton(label, "intro-character", () => {
        setState({ character });
        renderWelcome();
      });
      button.setAttribute("aria-pressed", String(currentCharacter === character));
      button.append(makeCharacterPreview(character));
      choices.append(button);
    }

    replaceContent(heading, description, choices);
    choices.querySelector("button[aria-pressed='true']")?.focus();
    if (!choices.querySelector("button[aria-pressed='true']")) choices.querySelector("button").focus();
  }

  function renderWelcome() {
    currentStep = "welcome";
    const house = houses[Object.keys(houses).find((key) => houses[key].value === getState().house)];
    const heading = makeElement("h1", "intro-title", introText.welcomeTitle.replace("{house}", house.name));
    heading.id = "intro-title";
    const welcome = makeElement("div", "intro-welcome");
    for (const sentence of introText.welcomeSentences) {
      welcome.append(makeElement("p", "", sentence));
    }
    const openMap = makeButton(introText.openMap, "intro-primary", () => {
      setState({ introDone: true });
      window.location.href = "pages/about.html#journey";
    });
    replaceContent(heading, welcome, openMap);
    openMap.focus();
  }

  function finishIntro() {
    if (overlay.hidden) return;
    setState({ introDone: true });
    overlay.hidden = true;
    overlay.classList.remove("is-closing");
    document.body.classList.remove("intro-active");
    for (const element of background) element.inert = false;
    document.querySelector("main h1")?.focus();
  }

  skipButton.textContent = introText.skip;
  skipButton.addEventListener("click", finishIntro);
  overlay.addEventListener("keydown", handleOverlayKeydown);

  for (const element of background) element.inert = true;
  document.body.classList.add("intro-active");
  overlay.hidden = false;
  renderQuestion();
}
