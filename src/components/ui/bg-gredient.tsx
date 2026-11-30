import React from 'react';
import { cn } from '@/lib/utils';

export interface BgGradientProps {
  className?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientSize?: string;
  gradientPosition?: string;
  gradientStop?: string;
}

export const Component: React.FC<BgGradientProps> = ({
  className,
  gradientFrom = '#fff',
  gradientTo = '#63e',
  gradientSize = '125% 125%',
  gradientPosition = '50% 10%',
  gradientStop = '40%',
}) => {
  return (
    <div
      className={cn('absolute inset-0 w-full h-full -z-10 bg-white pointer-events-none', className)}
      style={{
        background: `radial-gradient(${gradientSize} at ${gradientPosition}, ${gradientFrom} ${gradientStop}, ${gradientTo} 100%)`,
      }}
    />
  );
};

export const BgGradient = Component;
