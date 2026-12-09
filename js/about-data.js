export const aboutText = {
  heading: "My journey",
  summaryHeading: "About me",
  summary: "I'm a first-year IT student at ADA University. I studied for 11 years at School No. 171 and won medals in the AMO and SASMO Olympiads. I have Python skills and speak English, Turkish and Russian. I like reading, watching films, drawing and making handmade things. I also like baking and cooking.",
  cvLink: "See my CV",
  mapLabel: "Interactive castle map and journey walk",
  fallbackHeading: "Journey",
};

export const walkText = {
  mapTitle: "My journey through the castle",
  mapDescription: "The first four towers mark my journey through School No. 171, competitions, school life, and the state exam. The fifth tower is the final door to ADA University.",
  startWalking: "Start walking",
  walkingTitle: "A walk through my journey",
  walkingInstructions: "Click a portrait, painting, or classroom door to read its story. Read all four to unlock the final door.",
  corridorDescription: "An old brick corridor with arches and a wavy carved stone frieze along the ceiling, candles, portraits, paintings, aged classroom doors and cupboards, pointed windows, owls and journey scenes.",
  exploreProgress: "{visited} of {total} journey stories read",
  distanceToDoor: "Distance to the door",
  walkLeft: "Walk left",
  walkRight: "Walk right",
  autoWalk: "Auto-walk",
  stopAutoWalk: "Stop auto-walk",
  journeyStopCount: "A part of my journey · {current} of {total}",
  closeStory: "Close story",
  doorLocked: "The final door stays closed until you have read all four journey stories.",
  retakeJourney: "Retake the journey",
  returnToAbout: "Return to About",
  journeyRecapTitle: "Your journey record",
  journeyRecapDescription: "Open a topic to revisit its story, ending with ADA University.",
  completed: "Completed",
  notYetRead: "Not yet read",
  notYetReached: "Not yet reached",
};

export const journeyStops = [
  {
    id: "school",
    title: "School No. 171",
    paragraphs: [
      "My eleven years at School No. 171 were challenging but rewarding, shaping my character and ambitions. I built close friendships and pushed myself to try a wide range of school activities. The encouragement of my teachers and peers helped me step outside my comfort zone and grow into who I am today.",
    ],
  },
  {
    id: "competitions",
    title: "Competitions",
    intro: "Throughout my school years, I took part in a range of competitions and earned high placements in several. Here are a few highlights:",
    timeline: [
      {
        year: "2023-2025",
        details: [
          "First place at the national (Republic) poem Olympiad.",
          "Bronze medal at AMO.",
          "Gold medals at AMO and SASMO.",
          "Gold medal at SASMO.",
        ],
      },
    ],
  },
  {
    id: "school-life",
    title: "School life",
    paragraphs: [
      "I was an active participant in the school organization “Narahat ürəklər,” which connected students and teachers. We organized events ourselves, including activities related to COP and the environment, and encouraged other students to take part.",
    ],
  },
  {
    id: "state-exam",
    title: "State exam",
    paragraphs: [
      "I took the national university entrance exam in 2025–2026 and scored 677 out of 700. It was a challenging experience. I’m grateful to my teachers, whose support helped me achieve this score.",
    ],
  },
];

export const journeyFinale = {
  title: "My Education at ADA University",
  subtitle: "My Academic Journey",
  description: "I am currently studying Information Technology at ADA University, developing knowledge in computing and practical problem-solving.",
  status: "Currently Enrolled",
  letterTitle: "Education details",
  openLetter: "Open the letter",
  closeLetter: "Close the letter",
  degreeDetails: [
    { label: "University", value: "ADA University" },
    { label: "Degree", value: "Bachelor's Degree" },
    { label: "Major", value: "Information Technology (IT)" },
    { label: "Academic status", value: "Currently Studying" },
    { label: "Start date", value: "Fall Semester 2026" },
  ],
};
