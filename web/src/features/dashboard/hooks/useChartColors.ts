// web/src/features/dashboard/hooks/useChartColors.ts
import { useTheme } from '../../../context/ThemeContext';

/**
 * Recharts consume colores como atributos SVG (stroke/fill), no como
 * className — no puede leer los tokens de Tailwind directamente. Esta
 * paleta espeja los valores de globals.css para cada tema; si cambian
 * los tokens allá, hay que actualizar los valores acá también.
 */
export const useChartColors = () => {
    const { esDark } = useTheme();

    return esDark
        ? {
            grid: '#3a3a2c',
            axisText: '#a8a890',
            tooltipBg: '#1e1e14',
            tooltipBorder: '#3c3c32',
            cursorFill: '#26261a',
            brand: '#ca8a04', // = rgb(202 138 4), --brand-primary en .dark de globals.css
        }
        : {
            grid: '#f1f5f9',
            axisText: '#94a3b8',
            tooltipBg: '#ffffff',
            tooltipBorder: '#e2e8f0',
            cursorFill: '#f8fafc',
            brand: '#d4ae00', // = rgb(212 174 0), --brand-primary en :root de globals.css
        };
};