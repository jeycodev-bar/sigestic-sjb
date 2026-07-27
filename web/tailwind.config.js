/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class', // <-- AÑADE ESTA LÍNEA AQUÍ
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Colores institucionales sugeridos (puedes cambiarlos)
        primary: '#001859', // Azul institucional

        secondary: '#4d1100',
      },
      backgroundImage: {
        /* =========================
          1. LINEAR GRADIENTS
        ========================= */
        'gradient-linear-primary': 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)', //calificado

        'gradient-linear-dark': 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)', //calificado

        'gradient-linear-accent':
          'linear-gradient(135deg, #9333ea 0%, #ec4899 100%)',

        'gradient-linear-soft':
          'linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 100%)',

        /* =========================
          2. RADIAL GRADIENTS
        ========================= */
        'gradient-radial-center': 'radial-gradient(circle at center, #3b82f6 0%, #1e3a8a 100%)', //calificado

        'gradient-radial-top': 'radial-gradient(circle at top, #000293, #0f172a)', //calificado

        'gradient-radial-soft': 'radial-gradient(circle, rgba(59,130,246,0.3), transparent)', //calificado

        /* =========================
          3. CONIC GRADIENTS
        ========================= */
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, #3b82f6, #9333ea, #ec4899, #3b82f6)',

        'gradient-conic-soft': 'conic-gradient(from 90deg, #0ea5e9, #22c55e, #eab308, #0ea5e9)',

        /* =========================
          4. MESH / COMPLEX (PRO LEVEL)
        ========================= */
        'gradient-border': 'linear-gradient(90deg, #3b82f6, #9333ea, #ec4899)', //calificado
        'gradient-wave': 'linear-gradient(90deg, #001331, #0025ac, #000564)',
      },
    },
  },
  plugins: [],
}