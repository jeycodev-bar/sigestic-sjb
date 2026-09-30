// web/src/components/ui/Button.tsx
import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ElementType } from 'react';
import { Loader2 } from 'lucide-react';
import type { Tone } from './tokens';

export type ButtonVariant = 'solid' | 'outline' | 'subtle' | 'ghost';
export type ButtonTone = Tone;
export type ButtonSize = 'sm' | 'md' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    tone?: ButtonTone;
    size?: ButtonSize;
    icon?: ElementType;
    iconPosition?: 'left' | 'right';
    isLoading?: boolean;
    responsiveWidth?: boolean;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
    sm: 'px-3.5 py-2 text-xs gap-1.5 rounded-lg',
    md: 'px-5 py-2.5 text-sm gap-2 rounded-xl',
    icon: 'h-9 w-9 justify-center rounded-lg',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    icon: 'h-4 w-4',
};

const SOLID_TONE: Record<ButtonTone, string> = {
    brand: 'bg-brand-primary text-white hover:brightness-105 hover:shadow-glow',
    neutral: 'bg-text-main text-white hover:brightness-110',
    emerald: 'bg-emerald-600 text-white hover:brightness-105',
    rose: 'bg-rose-600 text-white hover:brightness-105',
    blue: 'bg-blue-600 text-white hover:brightness-105',
    amber: 'bg-amber-600 text-white hover:brightness-105',
    indigo: 'bg-indigo-600 text-white hover:brightness-105',
    orange: 'bg-orange-600 text-white hover:brightness-105',
    yellow: 'bg-yellow-500 text-white hover:brightness-105',
};

const OUTLINE_TONE: Record<ButtonTone, string> = {
    brand: 'border border-brand-primary/30 text-brand-primary hover:bg-brand-primary/10',
    neutral: 'border border-ui-border text-text-muted hover:border-brand-primary/30 hover:bg-brand-primary/10 hover:text-brand-primary',
    emerald: 'border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10',
    rose: 'border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10',
    blue: 'border border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10',
    amber: 'border border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10',
    indigo: 'border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10',
    orange: 'border border-orange-500/30 text-orange-600 dark:text-orange-400 hover:bg-orange-500/10',
    yellow: 'border border-yellow-500/30 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-500/10',
};

const SUBTLE_TONE: Record<ButtonTone, string> = {
    brand: 'bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20',
    neutral: 'bg-surface-muted text-text-muted hover:bg-surface-hover',
    emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20',
    rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-500/20',
    blue: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 hover:bg-blue-500/20',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20',
    indigo: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-500/20',
    orange: 'bg-orange-500/10 text-orange-700 dark:text-orange-400 hover:bg-orange-500/20',
    yellow: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-500/20',
};

const GHOST_TONE: Record<ButtonTone, string> = {
    brand: 'text-brand-primary hover:bg-brand-primary/10',
    neutral: 'text-text-muted hover:bg-surface-hover hover:text-text-main',
    emerald: 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10',
    rose: 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10',
    blue: 'text-blue-600 dark:text-blue-400 hover:bg-blue-500/10',
    amber: 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/10',
    indigo: 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10',
    orange: 'text-orange-600 dark:text-orange-400 hover:bg-orange-500/10',
    yellow: 'text-yellow-600 dark:text-yellow-400 hover:bg-yellow-500/10',
};

const VARIANT_TONE_MAP: Record<ButtonVariant, Record<ButtonTone, string>> = {
    solid: SOLID_TONE,
    outline: OUTLINE_TONE,
    subtle: SUBTLE_TONE,
    ghost: GHOST_TONE,
};

const Icon = ({ component: Component, className }: { component: ElementType; className: string }) => (
    <Component className={className} aria-hidden />
);

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            variant = 'solid',
            tone = 'brand',
            size = 'md',
            icon,
            iconPosition = 'left',
            isLoading = false,
            responsiveWidth = false,
            disabled,
            className = '',
            children,
            type = 'button',
            ...rest
        },
        ref
    ) => {
        const toneClasses = VARIANT_TONE_MAP[variant][tone];
        // Boolean(disabled) en vez de `disabled || isLoading`: disabled es
        // boolean | undefined, y con `||` el linter no puede distinguir este
        // OR lógico de un patrón de valor-por-defecto. Boolean(disabled)
        // elimina el undefined del tipo sin cambiar el resultado en ningún
        // caso (undefined/false/true se comportan igual), y deja claro que
        // esto es una combinación de dos flags, no un fallback.
        const isDisabled = Boolean(disabled) || isLoading;

        return (
            <button
                ref={ref}
                type={type}
                disabled={isDisabled}
                className={`
                    inline-flex items-center font-medium
                    transition-all duration-200 shadow-sm
                    disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none
                    focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary
                    ${variant === 'ghost' ? 'shadow-none' : ''}
                    ${toneClasses}
                    ${SIZE_CLASSES[size]}
                    ${responsiveWidth ? 'w-full justify-center sm:w-auto' : ''}
                    ${className}
                `.trim().replace(/\s+/g, ' ')}
                {...rest}
            >
                {isLoading ? (
                    <Loader2 className={`${ICON_SIZE_CLASSES[size]} animate-spin`} aria-hidden />
                ) : (
                    icon && iconPosition === 'left' && <Icon component={icon} className={ICON_SIZE_CLASSES[size]} />
                )}
                {size !== 'icon' && children}
                {!isLoading && icon && iconPosition === 'right' && size !== 'icon' && (
                    <Icon component={icon} className={ICON_SIZE_CLASSES[size]} />
                )}
            </button>
        );
    }
);

Button.displayName = 'Button';