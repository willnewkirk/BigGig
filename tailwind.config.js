/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // BigGig brand palette — refine later
        brand: {
          DEFAULT: "#10B981", // emerald-500 — "profitable"
          bad: "#EF4444", // red-500 — "below target"
          ink: "#0F172A", // slate-900 — primary text
          muted: "#64748B", // slate-500 — secondary text
        },
      },
    },
  },
  plugins: [],
};
