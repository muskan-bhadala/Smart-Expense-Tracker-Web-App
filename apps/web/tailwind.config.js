/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: { extend: { colors: { ink: "#172b4d", teal: "#0f766e" }, boxShadow: { soft: "0 12px 35px rgba(15, 23, 42, .07)" } } },
  plugins: []
};
