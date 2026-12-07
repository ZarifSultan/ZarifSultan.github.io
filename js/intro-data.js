export const introText = {
  skip: "Skip intro",
  sortingTitle: "Sorting",
  questionProgress: "Question {current} of {total}",
  progressLabel: "Question progress",
  revealContinue: "Choose your character",
  characterTitle: "Choose your character",
  characterDescription: "Choose Boy or Girl.",
  boy: "Boy",
  girl: "Girl",
  welcomeTitle: "Welcome, {house} student",
  welcomeSentences: [
    "You have been sorted. Now take the walk to the door and see where it leads.",
  ],
  openMap: "Open the map",
  emblem: "{house} emblem",
};

export const houses = {
  R: { name: "Ravenclaw", value: "ravenclaw", motto: "Wisdom and Wit" },
  H: { name: "Hufflepuff", value: "hufflepuff", motto: "Through patience and hard work" },
  G: { name: "Gryffindor", value: "gryffindor", motto: "Be of strong courage" },
  S: { name: "Slytherin", value: "slytherin", motto: "Ambition, Cunning, Resourcefulness" },
};

export const questions = [
  {
    prompt: "A new project has just started and nobody knows where to begin. What do you do first?",
    answers: [
      { house: "R", text: "Break it into small logical pieces and look for how they connect." },
      { house: "H", text: "Make sure everyone has a role and feels included." },
      { house: "G", text: "Start doing something right away and fix problems as they appear." },
      { house: "S", text: "Look for the quickest route and a tool that makes it easier." },
    ],
  },
  {
    prompt: "Your plan fails at the last minute. What's your reaction?",
    answers: [
      { house: "R", text: "Debug it calmly until I find the cause." },
      { house: "H", text: "Ask the team what we can fix together." },
      { house: "G", text: "Take charge and decide a new plan on the spot." },
      { house: "S", text: "Switch to a clever backup plan nobody expected." },
    ],
  },
  {
    prompt: "What would you most like people to say about your work?",
    answers: [
      { house: "R", text: "\"It was smart and well thought out.\"" },
      { house: "H", text: "\"Working with you was easy and fun.\"" },
      { house: "G", text: "\"You really went for it.\"" },
      { house: "S", text: "\"That was impressive and efficient.\"" },
    ],
  },
];
