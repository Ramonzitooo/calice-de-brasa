import type { ButtonHTMLAttributes, HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { sound } from '../game/sound';

export type PixelVariant = 'gold' | 'obsidian' | 'emerald' | 'crimson';

interface PixelPanelProps extends HTMLAttributes<HTMLDivElement> {
  variant?: PixelVariant;
  ornate?: boolean;
  fret?: boolean;
  children: ReactNode;
}

const PANEL_VARIANT_CLASS: Record<PixelVariant, string> = {
  obsidian: 'pixel-panel',
  gold: 'pixel-panel-gold',
  emerald: 'pixel-panel-emerald',
  crimson: 'pixel-panel-crimson',
};

const CORNER_COLOR: Record<PixelVariant, { outer: string; inner: string }> = {
  gold: { outer: '#f59e0b', inner: '#fef08a' },
  obsidian: { outer: '#b07a3b', inner: '#e5be82' },
  emerald: { outer: '#10b981', inner: '#6ee7b7' },
  crimson: { outer: '#f43f5e', inner: '#fda4af' },
};

function MarajoaraCorner({
  position,
  variant,
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
  variant: PixelVariant;
}) {
  const { outer, inner } = CORNER_COLOR[variant];
  const posClass =
    position === 'tl'
      ? 'top-0 left-0'
      : position === 'tr'
        ? 'top-0 right-0 scale-x-[-1]'
        : position === 'bl'
          ? 'bottom-0 left-0 scale-y-[-1]'
          : 'bottom-0 right-0 scale-[-1]';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`pointer-events-none absolute z-20 h-4 w-4 ${posClass}`}
    >
      <rect x="0" y="0" width="12" height="2" fill={outer} />
      <rect x="0" y="2" width="2" height="10" fill={outer} />
      <rect x="2" y="2" width="2" height="2" fill={inner} />
      <rect x="4" y="2" width="4" height="2" fill={outer} />
      <rect x="2" y="4" width="2" height="4" fill={outer} />
      <rect x="6" y="6" width="2" height="2" fill={inner} />
    </svg>
  );
}

export function PixelPanel({
  variant = 'obsidian',
  ornate = true,
  fret = false,
  className = '',
  children,
  ...rest
}: PixelPanelProps) {
  return (
    <div className={`${PANEL_VARIANT_CLASS[variant]} ${className}`} {...rest}>
      {fret && (
        <>
          <div aria-hidden="true" className="marajoara-fret pointer-events-none absolute top-0 inset-x-0 z-10 opacity-70" />
          <div aria-hidden="true" className="marajoara-fret pointer-events-none absolute bottom-0 inset-x-0 z-10 opacity-70" />
        </>
      )}
      {ornate && (
        <>
          <MarajoaraCorner position="tl" variant={variant} />
          <MarajoaraCorner position="tr" variant={variant} />
          <MarajoaraCorner position="bl" variant={variant} />
          <MarajoaraCorner position="br" variant={variant} />
        </>
      )}
      {children}
    </div>
  );
}

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelVariant;
  size?: 'sm' | 'md' | 'lg';
  playClickSound?: boolean;
  children: ReactNode;
}

const BUTTON_VARIANT_CLASS: Record<PixelVariant, string> = {
  gold: 'pixel-btn-gold',
  obsidian: 'pixel-btn',
  emerald:
    'pixel-btn !bg-[#064e3b] !border-[#10b981] !text-emerald-100 hover:!bg-[#047857] hover:!border-[#6ee7b7]',
  crimson:
    'pixel-btn !bg-[#4c0519] !border-[#e11d48] !text-rose-100 hover:!bg-[#881337] hover:!border-[#fda4af]',
};

const BUTTON_SIZE_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-base',
};

export function PixelButton({
  variant = 'obsidian',
  size = 'md',
  playClickSound = true,
  className = '',
  onClick,
  disabled,
  children,
  type = 'button',
  ...rest
}: PixelButtonProps) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (playClickSound) {
      sound.playUiClick();
    }
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-2 font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${BUTTON_VARIANT_CLASS[variant]} ${BUTTON_SIZE_CLASS[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

interface PixelBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: PixelVariant;
  children: ReactNode;
}

const BADGE_VARIANT_CLASS: Record<PixelVariant, string> = {
  gold: 'border-[#c2781a] bg-[#2a1a07] text-amber-200 shadow-[inset_0_1px_0_rgba(253,224,71,0.28)]',
  obsidian:
    'border-[#5c4328] bg-[#120e0b] text-[#e8dcc8] shadow-[inset_0_1px_0_rgba(245,208,140,0.12)]',
  emerald:
    'border-[#0d9467] bg-[#06241b] text-emerald-200 shadow-[inset_0_1px_0_rgba(52,211,153,0.24)]',
  crimson:
    'border-[#c0264a] bg-[#2a0a13] text-rose-200 shadow-[inset_0_1px_0_rgba(251,113,133,0.24)]',
};

export function PixelBadge({
  variant = 'obsidian',
  className = '',
  children,
  ...rest
}: PixelBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border-2 px-2 py-0.5 text-[11px] font-bold tracking-wide ${BADGE_VARIANT_CLASS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
}
