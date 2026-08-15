/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          950: "#0a0a0f",
          900: "#111118",
          800: "#1a1a24",
          700: "#242432",
          600: "#303043"
        },
        accent: {
          500: "#00c896",
          400: "#2fd9ad"
        },
        danger: "#ff4757",
        warn: "#ffa502"
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"]
      }
    }
  },
  plugins: []
};
