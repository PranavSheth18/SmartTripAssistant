/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  lightMode: ['class', '[data-theme="light"]'],
  theme: {
    extend: {},
  },
  plugins: [require("daisyui")],

  // 👇 Move `preferColorScheme` inside the daisyui object
  daisyui: {
    themes: ["light", "dark"],
    preferColorScheme: false, // 🚫 disables automatic system-based dark mode
  },
};