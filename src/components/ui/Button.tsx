import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'glass' | 'glass-active';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed select-none cursor-pointer';

  const sizeClasses = {
    sm: 'text-xs px-3.5 py-1.5 rounded-full tracking-wide',
    md: 'text-sm px-4.5 py-2 rounded-full tracking-wide',
    lg: 'text-base px-6 py-3 rounded-full tracking-wider',
    icon: 'p-2.5 rounded-full aspect-square',
  };

  const variantClasses = {
    primary:
      'bg-[#18191B] text-white hover:bg-[#2C2D30] active:scale-95 shadow-sm',
    secondary:
      'bg-white text-[#18191B] hover:bg-stone-50 active:scale-95 border border-stone-200 shadow-sm',
    ghost:
      'bg-transparent text-stone-700 hover:text-black hover:bg-black/5 active:scale-95',
    glass:
      'bg-white/80 text-stone-800 hover:text-black hover:bg-white backdrop-blur-md border border-black/10 active:scale-95 shadow-sm',
    'glass-active':
      'bg-[#18191B] text-white font-semibold backdrop-blur-md active:scale-95 shadow-md',
  };

  return (
    <button
      className={cn(baseClasses, sizeClasses[size], variantClasses[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
};
