import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#070806",
        surface: "#0b0d0a",
        panel: "#11130f",
        "panel-strong": "#171a14",
        foreground: "#f3f0e8",
        muted: "#a29d91",
        border: "#2c3027",
        "border-strong": "#464c3f",
        green: "#7bd88f",
        amber: "#e9c46a",
        red: "#ff6b5f",
        blue: "#8ab4f8"
      },
      boxShadow: {
        panel: "0 1px 0 rgba(255,255,255,0.03), 0 12px 36px rgba(0,0,0,0.18)"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "SFMono-Regular", "Consolas", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;
