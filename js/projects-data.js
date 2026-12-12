export const projectLabels = {
  role: "My role:",
  team: "Team 42:",
  videos: "Videos",
};

export const projects = [
  {
    number: 1,
    title: "Logic Gates",
    description: "We built NOT, AND and OR gates from transistors on a breadboard with resistors, LEDs and pushbuttons. We built an XOR gate with Team 37. Each of us built one gate and explained how it works in a video.",
    role: "I built the XOR gate, filmed and edited the video, and organized the team.",
    team: "Zarif, Ali, Raul and Vali",
    icon: "logic",
    images: [
      { src: "../images/logic-gates.jpeg", alt: "A collage of logic gate circuits on breadboards" },
    ],
    game: { title: "Play for exploring gates", url: "game.html" },
    videos: [
      {
        title: "Logic gates",
        url: "https://www.youtube.com/watch?v=OzrMFe_KKk0",
      },
      {
        title: "Collaboration with Team 37",
        url: "https://www.youtube.com/watch?v=ORHvQyppaAU",
      },
    ],
  },
  {
    number: 2,
    title: "Hour of Code",
    description: "On December 4, 2026, we ran a one-hour Hour of Code session for Grade 6A at Secondary School No. 171 in Khatai District, Baku. 28 students took part. We used Microsoft MakeCode, and every student received a certificate.",
    role: "I contacted the school, arranged the event, filmed, and presented.",
    team: "Zarif, Ali, Raul and Vali",
    icon: "code",
    images: [
      { src: "../images/hour-of-code-team.jpeg", alt: "A group holding certificates after the Hour of Code session" },
      { src: "../images/hour-of-code-classroom.jpeg", alt: "Students in a classroom holding Hour of Code certificates" },
    ],
    videos: [
      {
        title: "Hour of Code session",
        url: "https://www.youtube.com/watch?v=OyD7VwixjJk",
      },
    ],
  },
  {
    number: 3,
    title: "Robotics",
    description: "We programmed a LEGO Mindstorms EV3 robot to follow a black line on its own. The program is written in MakeCode JavaScript. It calibrates the black and white light readings, then steers the motors to stay on the line.",
    role: "I filmed, coded, and organized the process.",
    team: "Zarif, Ali, Raul and Vali",
    icon: "robot",
    images: [
      { src: "../images/robotics.jpeg", alt: "A LEGO Mindstorms robot beside a laptop showing code" },
    ],
    videos: [
      {
        title: "Line-following robot",
        url: "https://www.youtube.com/watch?v=NW0Yp9Ac7tY",
      },
    ],
  },
];
