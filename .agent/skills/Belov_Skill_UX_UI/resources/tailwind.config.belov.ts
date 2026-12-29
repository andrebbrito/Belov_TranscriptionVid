/**
 * Belov Design System — FALLBACK Tailwind CSS v3 (tailwind.config.ts)
 * Use apenas em projetos que ainda não migraram para Tailwind v4.
 *
 * Requisitos:
 * 1) Manter no CSS global as MESMAS CSS Variables de resources/globals.css (Seções 1 e 3 + utilitários tom-*),
 *    trocando o cabeçalho v4 por:
 *      @tailwind base; @tailwind components; @tailwind utilities;
 *    e convertendo cada "@utility tom-x { ... }" em ".tom-x { ... }" dentro de "@layer utilities".
 * 2) Carregar Inter via next/font/google com variable "--font-inter".
 *
 * As classes geradas são idênticas às da v4 (bg-surface, text-muted, rounded-card, light:..., dark:...).
 * Fonte dos valores: identidade-visual-belov.md (Harness).
 */
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const v = (nome: string) => `var(--${nome})`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  // Tema controlado pela classe no <html> (.dark padrão nas telas logadas / .light)
  darkMode: ["class", ".dark"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: { DEFAULT: v("surface"), hover: v("surface-hover"), active: v("surface-active") },
        border: v("border"),
        main: v("text-main"),
        muted: v("text-muted"),
        primary: { DEFAULT: v("primary"), hover: v("primary-hover"), deep: v("primary-deep"), text: v("primary-text") },
        action: { DEFAULT: v("action"), hover: v("action-hover") },
        success: { DEFAULT: v("success"), text: v("success-text") },
        danger: { DEFAULT: v("danger"), text: v("danger-text") },
        warning: { DEFAULT: v("warning"), text: v("warning-text") },
        alert: { DEFAULT: v("alert"), text: v("alert-text") },
        login: {
          bg: v("login-bg"),
          card: v("login-card"),
          title: v("login-title"),
          text: v("login-text"),
          label: v("login-label"),
          muted: v("login-muted"),
          input: v("login-input-bg"),
          "input-border": v("login-input-border"),
          focus: v("login-focus"),
          btn: v("login-btn"),
          "btn-hover": v("login-btn-hover"),
          toggle: v("login-toggle-bg"),
          "toggle-fg": v("login-toggle-fg"),
          "toggle-border": v("login-toggle-border"),
          "brand-text": v("login-brand-text"),
          "brand-belov": v("login-brand-belov"),
        },
        "caps-lock": v("caps-lock"),
        belov: { DEFAULT: "#0F62AC", claro: "#4AA3E8" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
        "serif-italic": ["Georgia", "Playfair Display", "Times New Roman", "serif"],
      },
      borderRadius: {
        btn: "6px",
        input: "8px",
        card: "10px",
        panel: "12px",
        modal: "14px",
      },
      boxShadow: {
        card: v("shadow-card"),
        elevated: v("shadow-elevated"),
      },
      keyframes: {
        "pulse-soft": {
          "0%, 100%": { boxShadow: "0 0 0 0 color-mix(in srgb, var(--primary) 45%, transparent)" },
          "50%": { boxShadow: "0 0 0 6px transparent" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
        "fade-in": "fade-in 0.16s ease-out",
      },
    },
  },
  plugins: [
    // Variante "light:" equivalente a @custom-variant light da v4
    plugin(({ addVariant }) => {
      addVariant("light", "&:where(.light, .light *)");
    }),
  ],
};

export default config;
