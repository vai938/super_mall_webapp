/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F2F4F6",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#17202A",
          2: "#46515E",
          3: "#5F6B7A",
          4: "#98A2AE",
        },
        line: {
          DEFAULT: "rgba(23, 32, 42, 0.10)",
          strong: "rgba(23, 32, 42, 0.18)",
        },
        signal: {
          DEFAULT: "#FFC20E",
          soft: "#FFF3C4",
          deep: "#7A5800",
        },
        level: {
          1: "#1E7B4F",
          2: "#1F64A8",
          3: "#C23B32",
          4: "#0F7C86",
          5: "#B0306A",
        },
        danger: { DEFAULT: "#B42318", soft: "#FDECEA" },
        success: { DEFAULT: "#157347", soft: "#E6F4EC" },
      },
      fontFamily: {
        sans: ['"Barlow"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ['"Barlow Semi Condensed"', '"Barlow"', "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": ["0.75rem", { lineHeight: "1rem" }],
      },
      boxShadow: {
        panel: "0 1px 2px rgba(23,32,42,0.04), 0 8px 24px -12px rgba(23,32,42,0.12)",
        lift: "0 2px 4px rgba(23,32,42,0.06), 0 18px 40px -18px rgba(23,32,42,0.28)",
      },
      borderRadius: {
        plate: "3px",
      },
      keyframes: {
        "board-in": {
          from: { opacity: "0", transform: "translateX(-8px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
        "dialog-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.985)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "toast-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "board-in": "board-in 420ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        shimmer: "shimmer 1.4s linear infinite",
        "dialog-in": "dialog-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        "fade-in": "fade-in 180ms ease-out both",
        "toast-in": "toast-in 200ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
      },
    },
  },
  plugins: [],
};
