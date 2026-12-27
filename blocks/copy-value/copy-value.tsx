'use client';

import type { ComponentProps } from 'react';
import { Button } from '../../components/button/button.js';
import { useCopyToClipboard } from '../../hooks/use-copy-to-clipboard.js';
import { cn } from '../classes.js';

export type CopyValueProps = Omit<ComponentProps<'div'>, 'children'> & {
  value: string;
  displayValue?: string | undefined;
  label?: string | undefined;
  copyLabel?: string | undefined;
  copiedLabel?: string | undefined;
  resetMs?: number | undefined;
  onCopied?: ((value: string) => void) | undefined;
};

function CopyGlyph({ copied }: { copied: boolean }) {
  return copied ? (
    <svg
      aria-hidden="true"
      className="sp-copy-value-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      className="sp-copy-value-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function CopyValue({
  className,
  value,
  displayValue,
  label,
  copyLabel = 'Copy',
  copiedLabel = 'Copied',
  resetMs = 2000,
  onCopied,
  ...props
}: CopyValueProps) {
  const { isCopied, copy } = useCopyToClipboard({ resetMs });

  const handleCopy = async () => {
    const ok = await copy(value);
    if (ok) onCopied?.(value);
  };

  const actionLabel = label ? `${copyLabel} ${label}` : `${copyLabel} value`;

  return (
    <div
      {...props}
      data-slot="copy-value"
      data-copied={isCopied ? '' : undefined}
      className={cn('sp-copy-value', className)}
    >
      {label ? <span className="sp-copy-value-label">{label}</span> : null}
      <code className="sp-copy-value-code">{displayValue ?? value}</code>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        aria-live="polite"
        aria-label={isCopied ? copiedLabel : actionLabel}
        onClick={() => void handleCopy()}
      >
        <CopyGlyph copied={isCopied} />
        <span>{isCopied ? copiedLabel : copyLabel}</span>
      </Button>
    </div>
  );
}
