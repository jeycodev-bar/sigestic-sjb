// web/src/components/ui/PageHeader.tsx
import type { ElementType, ReactNode } from 'react';

/**
 * Las 6 páginas tenían headers con la misma intención (icono en caja de
 * color de marca + título + subtítulo + acción a la derecha) pero con
 * medidas distintas sin razón funcional: Usuarios usaba h-7 w-7 icon en
 * p-2.5 (caja ~44px) + text-3xl font-extrabold; el resto usaba h-5 w-5
 * icon en h-11 w-11 (caja 44px, coincide) + text-2xl font-bold. Se
 * estandariza a la variante mayoritaria (4 de 5 páginas) y se ofrece
 * `size="lg"` para quien necesite el énfasis mayor de forma explícita
 * en vez de accidental.
 */

interface PageHeaderProps {
    icon: ElementType;
    title: string;
    description?: string;
    actions?: ReactNode;
    size?: 'default' | 'lg';
}

export const PageHeader = ({ icon: Icon, title, description, actions, size = 'default' }: PageHeaderProps) => (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
            <div
                className={`flex shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm ${size === 'lg' ? 'h-12 w-12' : 'h-11 w-11'
                    }`}
            >
                <Icon className={size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'} aria-hidden />
            </div>
            <div>
                <h1
                    className={`font-bold tracking-tight text-text-main ${size === 'lg' ? 'text-3xl' : 'text-2xl'
                        }`}
                >
                    {title}
                </h1>
                {description && <p className="text-sm text-text-muted">{description}</p>}
            </div>
        </div>

        {actions && <div className="flex w-full items-center gap-3 sm:w-auto">{actions}</div>}
    </header>
);
