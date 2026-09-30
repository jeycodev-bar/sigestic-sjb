// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        app: 'rgb(var(--bg-app) / <alpha-value>)',
        surface: {
          main: 'rgb(var(--surface-main) / <alpha-value>)',
          muted: 'rgb(var(--surface-muted) / <alpha-value>)',
          hover: 'rgb(var(--surface-hover) / <alpha-value>)',
          rowHover: 'rgb(var(--surface-row-hover) / <alpha-value>)', // nuevo — exclusivo para filas/listas pasivas
        },
        ui: {
          divider: 'rgb(var(--ui-divider) / <alpha-value>)',
          border: 'rgb(var(--ui-border) / <alpha-value>)',
        },
        text: {
          main: 'rgb(var(--text-main) / <alpha-value>)',
          muted: 'rgb(var(--text-muted) / <alpha-value>)',
          placeholder: 'rgb(var(--text-placeholder) / <alpha-value>)',
          'on-brand': 'rgb(var(--text-on-brand) / <alpha-value>)',
          'sidebar': 'rgb(var(--text-sidebar) / <alpha-value>)',
        },
        brand: {
          primary: 'rgb(var(--brand-primary) / <alpha-value>)',
          'primary-strong': 'rgb(var(--brand-primary-strong) / <alpha-value>)',
          'primary-soft': 'rgb(var(--brand-primary-soft) / <alpha-value>)',
          accent: 'rgb(var(--brand-accent) / <alpha-value>)',
          'accent-soft': 'rgb(var(--brand-accent-soft) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--warning) / <alpha-value>)',
          strong: 'rgb(var(--warning-strong) / <alpha-value>)',
          soft: 'rgb(var(--warning-soft) / <alpha-value>)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        elegant: '0 4px 20px rgba(0,0,0,0.25)',
        glow: 'var(--glow-primary)',
        glowAccent: 'var(--glow-accent)',
      },
      backgroundImage: {
        'gradient-app': 'var(--gradient-app)',
        'gradient-surface': 'var(--gradient-surface)',
        'gradient-menu': 'var(--gradient-menu)',
      },

      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInScale: {
          '0%': { opacity: '0', transform: 'scale(0.95) translateY(-4px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },

        fadeOut: {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        fadeOutScale: {
          '0%': { opacity: '1', transform: 'scale(1) translateY(0)' },
          '100%': { opacity: '0', transform: 'scale(0.95) translateY(-4px)' },
        },
        overlayShow: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },

        // NUEVO — pulso de anillo cuando un valor de StatCard cambia por
        // refetch en vivo. El color lo define la propia tarjeta vía
        // --pulse-color (inline style), así una tarjeta en alerta pulsa en
        // rose y el resto en dorado de marca, sin duplicar el keyframe.
        valuePulse: {
          '0%': { boxShadow: '0 0 0 0 var(--pulse-color)' },
          '70%': { boxShadow: '0 0 0 8px transparent' },
          '100%': { boxShadow: '0 0 0 0 transparent' },
        },

      },
      
      animation: {
        fadeIn: 'fadeIn 150ms ease-out',
        fadeInScale: 'fadeInScale 150ms ease-out',
        fadeOut: 'fadeOut 100ms ease-in',
        fadeOutScale: 'fadeOutScale 100ms ease-in',
        overlayShow: 'overlayShow 150ms ease-out',
        valuePulse: 'valuePulse 700ms ease-out', // NUEVO
      },


    },
  },
  plugins: [
    // require('tailwind-scrollbar')({ nocompatible: true }),
  ],
}
