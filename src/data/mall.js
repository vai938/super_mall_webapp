// Static mall configuration: levels and shop categories.

export const LEVELS = [
  { number: 1, name: "Ground level", zone: "Electronics, fresh produce and footwear" },
  { number: 2, name: "Level 2", zone: "Lifestyle, beauty and gaming" },
  { number: 3, name: "Level 3", zone: "Food court and quick dining" },
  { number: 4, name: "Level 4", zone: "Device services and occasion wear" },
  { number: 5, name: "Level 5", zone: "Cinema and rooftop dining" },
];

export const LEVEL_NUMBERS = LEVELS.map((level) => level.number);

export const getLevel = (number) =>
  LEVELS.find((level) => level.number === Number(number)) || null;

// Wayfinding colours, one per level: sage, harbour, garnet, umber and plum.
// Kept in step with the `level` colours in tailwind.config.js.
export const LEVEL_COLORS = {
  1: "#55705C",
  2: "#3A5683",
  3: "#93433F",
  4: "#86602F",
  5: "#6C4E71",
};

export const levelColor = (number) => LEVEL_COLORS[Number(number)] || "#3D4556";

export const CATEGORIES = {
  tech: "Technology",
  veg: "Vegetables",
  fruit: "Fruit",
  cyber: "Cyber cafe",
  chicken: "Chicken shop",
  fashion: "Fashion and footwear",
  food: "Food and dining",
  beauty: "Beauty and spa",
  entertainment: "Entertainment",
};

export const categoryLabel = (key) => CATEGORIES[key] || key || "Uncategorised";
