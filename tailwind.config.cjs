/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        room: {
          purple: "#8C5BE8",
          pink: "#F4A4A9",
          yellow: "#FFD36E",
          mint: "#B9DDBE",
          "mint-strong": "#A6D4AD",
          lavender: "#F0E9FC",
          butter: "#FFF4D8",
          rose: "#FCEAEC",
          canvas: "#F7F5F2",
          ink: "#292631",
          muted: "#817E89",
          line: "#ECE9E5",
        },
      },
      boxShadow: {
        soft: "0 2px 10px rgba(41, 38, 49, 0.035)",
        card: "0 14px 40px rgba(70, 45, 114, 0.13)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};
