import React from 'react';
import { cn } from '@/utils/cn';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  showTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className,
  size = 'md',
  variant = 'dark',
  showTagline = false,
}) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="6"
          fill={variant === 'dark' ? '#0F2942' : '#FFFFFF'}
        />
        <rect
          x="8.5"
          y="7.5"
          width="19"
          height="21"
          rx="2"
          stroke={variant === 'dark' ? '#FFFFFF' : '#0F2942'}
          strokeWidth="2"
        />
        <path
          d="M12.5 13H23.5"
          stroke={variant === 'dark' ? '#93C5FD' : '#2563EB'}
          strokeWidth="2"
          strokeLinecap="square"
        />
        <path
          d="M12.5 18H18.5"
          stroke={variant === 'dark' ? '#93C5FD' : '#2563EB'}
          strokeWidth="2"
          strokeLinecap="square"
        />
        <path
          d="M19.5 22.5L21.5 24.5L25 20"
          stroke={variant === 'dark' ? '#34D399' : '#16A34A'}
          strokeWidth="2.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-bold tracking-tight',
            textClass,
            variant === 'dark' ? 'text-[#0F2942]' : 'text-white'
          )}
        >
          PROCTORA
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[10px] font-medium tracking-wider uppercase mt-0.5',
              variant === 'dark' ? 'text-slate-500' : 'text-slate-300'
            )}
          >
            Secure Assessments
          </span>
        )}
      </div>
    </div>
  );
};
