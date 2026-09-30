// web/src/features/dashboard/components/StatCard.tsx
import { useEffect, useRef, useState, type ElementType, type CSSProperties } from 'react';
import { ChevronRight } from 'lucide-react';
import { TONE_ICON_BOX, type Tone } from '../../../components/ui/tokens';

/**
 * PRO-polish devuelto tras la reversión anterior, más dos adiciones:
 *
 * 1) `onClick` opcional — el componente ya sabe comportarse como control
 *    interactivo (button, cursor, elevación, flecha, foco) para cuando en
 *    sesiones futuras se conecte la navegación al módulo correspondiente.
 *    Hoy nadie lo pasa (cero wiring), así que las 20 tarjetas del
 *    dashboard siguen siendo <div> no clickeables — el pulido de hover
 *    "vivo" (borde/sombra) se mantiene SIEMPRE, con o sin onClick; lo que
 *    solo aparece CON onClick es la elevación, la flecha y el cursor,
 *    porque prometerle al usuario que algo es clickeable sin serlo es
 *    justamente el tipo de affordance engañoso que hay que evitar.
 *
 * 2) Pulso de valor: useDashboardStats refresca cada 2 minutos — cuando
 *    `value` cambia de verdad (no en el montaje inicial), la tarjeta
 *    hace un pulso de anillo de 700ms. Comunica "esto se acaba de
 *    actualizar" sin necesidad de que el usuario compare números a ojo.
 */
interface StatCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    periodo?: string;
    icon: ElementType;
    tone?: Tone;
    alerta?: boolean;
    /** Opcional y sin uso todavía — preparado para navegación al módulo correspondiente en una sesión futura */
    onClick?: () => void;
}

export const StatCard = ({
    title, value, subtitle, periodo, icon: Icon, tone = 'brand', alerta = false, onClick,
}: StatCardProps) => {
    const interactive = !!onClick;

    const [isPulsing, setIsPulsing] = useState(false);
    const prevValueRef = useRef(value);

    useEffect(() => {
        if (prevValueRef.current !== value) {
            prevValueRef.current = value;
            setIsPulsing(true);
            const timeout = setTimeout(() => { setIsPulsing(false); }, 700);
            return () => { clearTimeout(timeout); };
        }
    }, [value]);

    const pulseStyle: CSSProperties = alerta
        ? { '--pulse-color': 'rgb(var(--warning) / 0.35)' } as CSSProperties
        : { '--pulse-color': 'rgb(var(--brand-primary) / 0.35)' } as CSSProperties;

    const Wrapper = interactive ? 'button' : 'div';

    const containerClassName = `
        group relative flex w-full items-start gap-4 rounded-xl border p-5 text-left shadow-sm
        transition-all duration-200 animate-fadeInScale
        bg-surface-main hover:shadow-md
        ${alerta ? 'border-rose-500/30 bg-rose-500/5' : 'border-ui-border hover:border-brand-primary/30'}
        ${isPulsing ? 'animate-valuePulse' : ''}
        ${interactive ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary' : ''}
    `.trim().replace(/\s+/g, ' ');

    return (
        <Wrapper
            type={interactive ? 'button' : undefined}
            onClick={onClick}
            style={pulseStyle}
            className={containerClassName}
        >
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${TONE_ICON_BOX[tone]}`}>
                <Icon className="h-5 w-5" aria-hidden />
            </div>

            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold uppercase tracking-wide text-text-muted">
                    {title}
                </p>
                <p className={`mt-0.5 text-2xl font-bold leading-none ${alerta ? 'text-rose-700 dark:text-rose-400' : 'text-text-main'}`}>
                    {value}
                </p>
                {subtitle && (
                    <p className="mt-1 text-xs text-text-muted line-clamp-2 text-pretty">{subtitle}</p>
                )}
                {periodo && (
                    <span className="mt-1.5 inline-block rounded bg-surface-muted px-1.5 py-0.5 text-xs font-medium text-text-muted">
                        {periodo}
                    </span>
                )}
            </div>

            {interactive && (
                <ChevronRight
                    className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-placeholder opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                    aria-hidden
                />
            )}
        </Wrapper>
    );
};