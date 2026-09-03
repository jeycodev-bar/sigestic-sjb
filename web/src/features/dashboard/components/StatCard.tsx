// // web/src/features/dashboard/components/StatCard.tsx
// import type { LucideIcon } from 'lucide-react';

// interface StatCardProps {
//     title: string;
//     value: string | number;
//     // Subtítulo secundario (ej: "24 operativos")
//     subtitle?: string;
//     // Contexto temporal explícito (ej: "Hoy", "Total histórico", "Acumulado")
//     periodo?: string;
//     icon: LucideIcon;
//     iconColor: string;
//     iconBg: string;
//     // Resalta la card si el valor es problemático
//     alerta?: boolean;
// }

// export const StatCard = ({
//     title,
//     value,
//     subtitle,
//     periodo,
//     icon: Icon,
//     iconColor,
//     iconBg,
//     alerta = false,
// }: StatCardProps) => (
//     <div className={`
//         bg-white rounded-xl border shadow-sm p-5 flex items-start gap-4
//         transition-all
//         ${alerta
//             ? 'border-red-200 bg-red-50/30'
//             : 'border-gray-200'
//         }
//     `}>
//         <div className={`h-11 w-11 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
//             <Icon className={`h-5 w-5 ${iconColor}`} />
//         </div>
//         <div className="min-w-0 flex-1">
//             <p className="text-xs font-medium text-gray-500 uppercase tracking-wide truncate">
//                 {title}
//             </p>
//             <p className={`text-2xl font-bold mt-0.5 leading-none ${alerta ? 'text-red-700' : 'text-gray-900'}`}>
//                 {value}
//             </p>
//             {/* Subtítulo descriptivo */}
//             {/* {subtitle && (
//                 <p className="text-xs text-gray-400 mt-1 truncate">{subtitle}</p>
//             )} */}
//             {/* Subtítulo descriptivo: Cambiamos truncate por line-clamp-2 y text-pretty */}
//             {subtitle && (
//                 <p className="text-xs text-gray-400 mt-1 line-clamp-2 text-pretty">
//                     {subtitle}
//                 </p>
//             )}
//             {/* Etiqueta de período — siempre visible, nunca ambigua */}
//             {periodo && (
//                 <span className="inline-block mt-1.5 text-xs font-medium text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
//                     {periodo}
//                 </span>
//             )}
//         </div>
//     </div>
// );





// web/src/features/dashboard/components/StatCard.tsx
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    periodo?: string;
    icon: LucideIcon;
    iconColor: string;
    iconBg: string;
    alerta?: boolean;
}

export const StatCard = ({
    title, value, subtitle, periodo, icon: Icon, iconColor, iconBg, alerta = false,
}: StatCardProps) => (
    <div className={`
        bg-surface-main rounded-xl border shadow-sm p-5 flex items-start gap-4 transition-all
        ${alerta ? 'border-rose-500/30 bg-rose-500/5' : 'border-ui-border'}
    `}>
        <div className={`h-11 w-11 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
            <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide truncate">
                {title}
            </p>
            <p className={`text-2xl font-bold mt-0.5 leading-none ${alerta ? 'text-rose-700 dark:text-rose-400' : 'text-text-main'}`}>
                {value}
            </p>
            {subtitle && (
                <p className="text-xs text-text-muted mt-1 line-clamp-2 text-pretty">{subtitle}</p>
            )}
            {periodo && (
                <span className="inline-block mt-1.5 text-xs font-medium text-text-muted bg-surface-muted px-1.5 py-0.5 rounded">
                    {periodo}
                </span>
            )}
        </div>
    </div>
);