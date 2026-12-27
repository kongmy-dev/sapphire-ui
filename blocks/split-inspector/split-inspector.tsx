import type { ComponentProps } from 'react';
import { cn } from '../classes.js';

const ratios = ['default', 'wide-detail', 'equal'] as const;

export type SplitInspectorRatio = (typeof ratios)[number];

export type SplitInspectorProps = ComponentProps<'div'> & {
  ratio?: SplitInspectorRatio | undefined;
};

export function SplitInspector({
  className,
  ratio = 'default',
  ...props
}: SplitInspectorProps) {
  return (
    <div
      {...props}
      data-slot="split-inspector"
      data-ratio={ratio === 'default' ? undefined : ratio}
      className={cn('sp-split-inspector', className)}
    />
  );
}

export type SplitInspectorListProps = ComponentProps<'div'>;

export function SplitInspectorList({
  className,
  ...props
}: SplitInspectorListProps) {
  return (
    <div
      {...props}
      data-slot="split-inspector-list"
      className={cn('sp-split-inspector-list', className)}
    />
  );
}

export type SplitInspectorPaneProps = ComponentProps<'section'> & {
  sticky?: boolean | undefined;
};

export function SplitInspectorPane({
  className,
  sticky = false,
  ...props
}: SplitInspectorPaneProps) {
  return (
    <section
      {...props}
      data-slot="split-inspector-pane"
      data-sticky={sticky ? '' : undefined}
      className={cn('sp-split-inspector-pane', className)}
    />
  );
}
