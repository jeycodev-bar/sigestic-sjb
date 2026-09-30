// web/src/components/ui/tokens.ts

/**
 * Vocabulario de tonos ÚNICO para todo el kit. Antes Badge, Button y
 * SelectableStatCard declaraban cada uno su propia unión de tonos, casi
 * pero no exactamente iguales (a Button le faltaban indigo/orange, a
 * SelectableStatCard le faltaban blue/orange) — eso obligaba a que, por
 * ejemplo, ESTADO_ACTIVO_CONFIG en Inventario tuviera un campo `statTone`
 * separado solo para poder pasarle el color a la tarjeta de estadística.
 * Con un solo `Tone` compartido, un config de dominio (`StatusConfigEntry`)
 * sirve para el Badge de una tabla, el botón de una fila Y la tarjeta de
 * estadística, sin duplicar el dato del color en ningún lado.
 */
export type Tone = 'brand' | 'neutral' | 'emerald' | 'rose' | 'blue' | 'amber' | 'indigo' | 'orange' | 'yellow';

/**
 * Mapeo compartido "tono → clases del chip de ícono" (bg tenue + texto).
 * Es lo único que SelectableStatCard y StatCard (dashboard) tienen en
 * común de verdad — un token de color, no un componente. Compartir esto
 * evita que "rose" signifique un rose distinto en cada tarjeta, sin
 * forzar a que ambos componentes sean el mismo componente.
 */
export const TONE_ICON_BOX: Record<Tone, string> = {
    brand: 'bg-brand-primary/10 text-brand-primary',
    neutral: 'bg-surface-muted text-text-muted',
    emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
    indigo: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400',
    blue: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
    orange: 'bg-orange-500/10 text-orange-700 dark:text-orange-400',
    yellow: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
};