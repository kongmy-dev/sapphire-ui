import type { ComponentProps } from 'react';
import { cn } from '../classes.js';

const tones = ['active', 'warning', 'error', 'info', 'muted'] as const;

export type StatusDotTone = (typeof tones)[number];

export type StatusDotProps = ComponentProps<'span'> & {
  tone?: StatusDotTone | null | undefined;
  pulse?: boolean | undefined;
};

export function StatusDot({
  className,
  tone = 'muted',
  pulse = false,
  children,
  ...props
}: StatusDotProps) {
  return (
    <span
      {...props}
      data-slot="status-dot"
      data-tone={tone ?? undefined}
      data-pulse={pulse ? '' : undefined}
      className={cn('sp-status-dot', className)}
    >
      <span className="sp-status-dot-indicator" aria-hidden="true" />
      {children}
    </span>
  );
}
