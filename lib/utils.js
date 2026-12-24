const WORDS = [
  "amber",
  "birch",
  "cedar",
  "delta",
  "ember",
  "flint",
  "grove",
  "harbor",
  "ivory",
  "juniper",
  "kelp",
  "lumen",
  "maple",
  "north",
  "oak",
  "pebble",
  "quartz",
  "river",
  "summit",
  "timber",
  "umbra",
  "valley",
  "willow",
  "yarrow",
];

function randomInt(max) {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0] % max;
}

export function NewPageId(word) {
  const picked = WORDS[randomInt(WORDS.length)];
  const number = String(randomInt(10000)).padStart(4, "0");
  return [word, picked, number].filter(Boolean).join("-");
}
