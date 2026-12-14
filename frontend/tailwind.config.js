/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', '"Noto Sans Devanagari"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        devanagari: ['"Noto Sans Devanagari"', '"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        agri: {
          white: "#FFFFFF",
          alabaster: "#F7F7F5",
          black: "#0A0F0D",
          obsidian: "#0B120E",
          forest: "#132A1E",
          gray: "#646864",
          lightGray: "#F3F3F0",
          border: "#E6E6E1",
          darkBorder: "#1E2923",
          green: "#1B4332",
          leaf: "#2D5A27",
          softGreen: "#4A7C59",
          tintGreen: "#EAF3EC",
          mint: "#10B981",
          alert: "#C45A3C"
        }
      },
      letterSpacing: {
        tighter: "-0.04em",
        tight: "-0.02em",
      },
      boxShadow: {
        'brand-sm': '0 1px 2px rgba(10, 15, 13, 0.04)',
        'brand-md': '0 8px 24px -6px rgba(10, 15, 13, 0.07), 0 2px 6px -1px rgba(10, 15, 13, 0.03)',
        'brand-lg': '0 20px 50px -12px rgba(10, 15, 13, 0.14)',
        'brand-glow': '0 0 40px -10px rgba(16, 185, 129, 0.25)',
      }
    },
  },
  plugins: [],
}
