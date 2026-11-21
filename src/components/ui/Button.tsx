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
    sm: 'text-xs px-3 py-1.5 rounded-full tracking-wide',
    md: 'text-sm px-4 py-2 rounded-full tracking-wide',
    lg: 'text-base px-6 py-3 rounded-full tracking-wider',
    icon: 'p-2.5 rounded-full aspect-square',
  };

  const variantClasses = {
    primary:
      'bg-[#1A1A1A] text-white hover:bg-[#2C2D30] active:scale-95 shadow-sm',
    secondary:
      'bg-white/90 text-[#1A1A1A] hover:bg-white active:scale-95 border border-[#E7E5E4] shadow-sm',
    ghost:
      'bg-transparent text-white/80 hover:text-white hover:bg-white/10 active:scale-95',
    glass:
      'bg-black/40 text-white/90 hover:text-white hover:bg-black/60 backdrop-blur-md border border-white/10 active:scale-95 shadow-md',
    'glass-active':
      'bg-white text-black font-semibold backdrop-blur-md border border-white active:scale-95 shadow-lg',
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
