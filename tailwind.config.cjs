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
          canvas: "#F7F5F2",
          ink: "#292631",
        },
      },
    },
  },
  plugins: [],
};
