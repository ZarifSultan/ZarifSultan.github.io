export const recipes = [
  {
    id: "moonlit-fortitude",
    gate: "AND",
    title: "Moonlit Fortitude",
    description: "A steady potion needs both parts of the old recipe.",
    rule: "The potion works only if both ingredients are added.",
    ingredients: [
      { id: "moonpetal", name: "moonpetal" },
      { id: "ember-root", name: "ember root" },
    ],
    hint: "This gate needs both ingredients. Add each one before brewing.",
  },
  {
    id: "silver-ward",
    gate: "OR",
    title: "Silver Ward",
    description: "One bright ingredient is enough to wake the protective charm.",
    rule: "The potion works if either ingredient is added.",
    ingredients: [
      { id: "silver-dew", name: "silver drew" },
      { id: "sun-thistle", name: "sun thistle" },
    ],
    hint: "This gate accepts either ingredient, or both.",
  },
  {
    id: "quieting-draught",
    gate: "NOT",
    title: "Quieting Draught",
    description: "The empty space is part of this careful recipe.",
    rule: "The potion works only if the ingredient is left out.",
    ingredients: [
      { id: "whisper-moss", name: "whisper moss" },
    ],
    hint: "This is a NOT gate. Skip whisper moss to make the draught work.",
  },
  {
    id: "paired-stars",
    gate: "XOR",
    title: "Paired Stars",
    description: "The final mixture needs exactly one spark, never two.",
    rule: "The potion works when exactly one ingredient is added.",
    ingredients: [
      { id: "star-anise", name: "star anise" },
      { id: "frost-fern", name: "frost fern" },
    ],
    hint: "This gate needs one ingredient only. Both together make it fizzle.",
  },
];
