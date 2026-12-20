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

export const LEVEL_COLORS = {
  1: "#1E7B4F",
  2: "#1F64A8",
  3: "#C23B32",
  4: "#0F7C86",
  5: "#B0306A",
};

export const levelColor = (number) => LEVEL_COLORS[Number(number)] || "#46515E";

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
