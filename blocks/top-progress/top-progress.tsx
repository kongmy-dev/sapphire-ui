import type { ComponentProps } from 'react';
import { cn } from '../classes.js';

export type TopProgressProps = Omit<ComponentProps<'div'>, 'children'> & {
  active: boolean;
  label?: string | undefined;
};

export function TopProgress({
  className,
  active,
  label = 'Loading',
  ...props
}: TopProgressProps) {
  return (
    <div
      {...props}
      role="progressbar"
      aria-label={label}
      aria-busy={active || undefined}
      aria-hidden={active ? undefined : true}
      data-slot="top-progress"
      data-active={active ? '' : undefined}
      className={cn('sp-top-progress', className)}
    >
      <span className="sp-top-progress-bar" aria-hidden="true" />
    </div>
  );
}
