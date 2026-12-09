'use client';

import * as React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface StatCardProps {
  title: string;
  value: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: string;
  subtitle?: string;
  className?: string;
  valueClassName?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  className,
  valueClassName,
}: StatCardProps) {
  return (
    <Card className={cn('bg-md-surface-container-low border-0 rounded-lg shadow-none transition-shadow hover:shadow-xs', className)}>
      <CardContent className="p-6 sm:p-7 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-medium tracking-[0.009em] text-md-on-surface-variant">{title}</span>
          {Icon && <Icon className="h-6 w-6 text-md-primary shrink-0" />}
        </div>
        <div
          className={cn(
            'text-metric text-md-on-surface mt-3 sm:mt-4 tabular-nums leading-none',
            valueClassName
          )}
          style={{
            fontSize:
              typeof value === 'string' && value.length > 12
                ? 'clamp(2rem, 2.5vw, 2.625rem)'
                : 'var(--type-metric, 42px)',
          }}
        >
          {value}
        </div>
        {(trend || subtitle) && (
          <div className="text-sm text-md-on-surface-variant mt-2.5 flex items-center gap-1.5 flex-wrap">
            {trend && <span className="text-emerald-700 font-medium">{trend}</span>}
            {subtitle && <span>{subtitle}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
