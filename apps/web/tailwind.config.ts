import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "'Segoe UI'", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"]
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        muted: "hsl(var(--muted))",
        accent: "hsl(var(--accent))",
        success: "hsl(var(--success))",
        warning: "hsl(var(--warning))",
        danger: "hsl(var(--danger))",
        border: "hsl(var(--border))",
        card: "hsl(var(--card))"
      },
      boxShadow: {
        soft: "0 12px 40px -24px rgba(15, 23, 42, 0.45)",
        glass: "0 12px 30px -20px rgba(16, 185, 129, 0.35)"
      },
      borderRadius: {
        xl2: "1.4rem"
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0px)" }
        }
      },
      animation: {
        "fade-up": "fade-up 450ms ease"
      }
    }
  },
  plugins: []
};

export default config;
