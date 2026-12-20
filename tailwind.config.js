/** @type {import('tailwindcss').Config} */

// Vista Square tokens: limestone grounds, navy ink and brass details.
// Level colours are the mall's wayfinding colours and are shared with the 3D
// model through src/data/mall.js.
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#EEECE7",
        surface: "#FAF9F6",
        ink: {
          DEFAULT: "#161C2A",
          2: "#353C4A",
          3: "#4C5361",
          4: "#8D929C",
        },
        navy: {
          DEFAULT: "#1B2A4A",
          hover: "#25375E",
          soft: "#E4E7EE",
        },
        line: {
          DEFAULT: "rgba(22, 28, 42, 0.09)",
          strong: "rgba(22, 28, 42, 0.17)",
        },
        brass: {
          DEFAULT: "#B08D57",
          soft: "#F2EBDD",
          deep: "#7A5E33",
        },
        level: {
          1: "#55705C",
          2: "#3A5683",
          3: "#93433F",
          4: "#86602F",
          5: "#6C4E71",
        },
        danger: { DEFAULT: "#A8322A", soft: "#F7E8E5" },
        success: { DEFAULT: "#2F6A49", soft: "#E6EFE8" },
      },
      fontFamily: {
        sans: ['"Manrope Variable"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ['"Bodoni Moda Variable"', '"Didot"', "Georgia", "serif"],
      },
      fontSize: {
        "2xs": ["0.75rem", { lineHeight: "1rem" }],
      },
      boxShadow: {
        panel: "0 1px 2px rgba(22,28,42,0.04), 0 12px 32px -18px rgba(22,28,42,0.16)",
        lift: "0 2px 6px rgba(22,28,42,0.06), 0 28px 60px -28px rgba(22,28,42,0.38)",
      },
      borderRadius: {
        plate: "2px",
      },
      transitionTimingFunction: {
        weighted: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
        "dialog-in": {
          from: { opacity: "0", transform: "translateY(14px) scale(0.985)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "toast-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "plan-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "plate-drop": {
          from: { opacity: "0", transform: "translateY(-46px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "leader-draw": {
          from: { strokeDashoffset: "1" },
          to: { strokeDashoffset: "0" },
        },
        "unit-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        shimmer: "shimmer 1.4s linear infinite",
        "dialog-in": "dialog-in 260ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 180ms ease-out both",
        "toast-in": "toast-in 220ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "plan-in": "plan-in 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "plate-drop": "plate-drop 900ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "leader-draw": "leader-draw 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "unit-pulse": "unit-pulse 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
