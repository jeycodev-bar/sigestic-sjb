// /** @type {import('tailwindcss').Config} */
// export default {
//   darkMode: 'class', // <-- AÑADE ESTA LÍNEA AQUÍ
//   content: [
//     "./index.html",
//     "./src/**/*.{js,ts,jsx,tsx}",
//   ],
//   theme: {
//     extend: {
//       colors: {
//         // Colores institucionales sugeridos (puedes cambiarlos)
//         primary: '#001859', // Azul institucional

//         secondary: '#4d1100',
//       },
//       backgroundImage: {
//         /* =========================
//           1. LINEAR GRADIENTS
//         ========================= */
//         'gradient-linear-primary': 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)', //calificado

//         'gradient-linear-dark': 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)', //calificado

//         'gradient-linear-accent':
//           'linear-gradient(135deg, #9333ea 0%, #ec4899 100%)',

//         'gradient-linear-soft':
//           'linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 100%)',

//         /* =========================
//           2. RADIAL GRADIENTS
//         ========================= */
//         'gradient-radial-center': 'radial-gradient(circle at center, #3b82f6 0%, #1e3a8a 100%)', //calificado

//         'gradient-radial-top': 'radial-gradient(circle at top, #000293, #0f172a)', //calificado

//         'gradient-radial-soft': 'radial-gradient(circle, rgba(59,130,246,0.3), transparent)', //calificado

//         /* =========================
//           3. CONIC GRADIENTS
//         ========================= */
//         'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, #3b82f6, #9333ea, #ec4899, #3b82f6)',

//         'gradient-conic-soft': 'conic-gradient(from 90deg, #0ea5e9, #22c55e, #eab308, #0ea5e9)',

//         /* =========================
//           4. MESH / COMPLEX (PRO LEVEL)
//         ========================= */
//         'gradient-border': 'linear-gradient(90deg, #3b82f6, #9333ea, #ec4899)', //calificado
//         'gradient-wave': 'linear-gradient(90deg, #001331, #0025ac, #000564)',
//       },
//     },
//   },
//   plugins: [],
// }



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
        // brand: {
        //   primary: 'rgb(var(--brand-primary) / <alpha-value>)',
        //   accent: 'rgb(var(--brand-accent) / <alpha-value>)',
        // }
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
        // elegant: '0 4px 20px rgba(110, 228, 255, 0.55)',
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
      },
      // animation: {
      //   fadeIn: 'fadeIn 150ms ease-out',
      //   fadeInScale: 'fadeInScale 150ms ease-out',
      // },
      animation: {
        fadeIn: 'fadeIn 150ms ease-out',
        fadeInScale: 'fadeInScale 150ms ease-out',
        fadeOut: 'fadeOut 100ms ease-in',
        fadeOutScale: 'fadeOutScale 100ms ease-in',
        overlayShow: 'overlayShow 150ms ease-out',
      },


    },
  },
  plugins: [
    // require('tailwind-scrollbar')({ nocompatible: true }),
  ],
}
