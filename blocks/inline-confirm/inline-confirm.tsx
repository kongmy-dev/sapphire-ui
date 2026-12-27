'use client';

import {
  type ComponentProps,
  type KeyboardEvent,
  type RefObject,
  useRef,
  useState,
} from 'react';
import { Button } from '../../components/button/button.js';
import { cn } from '../classes.js';

export type InlineConfirmProps = Omit<ComponentProps<'div'>, 'children'> & {
  triggerLabel: string;
  prompt?: string | undefined;
  confirmLabel?: string | undefined;
  cancelLabel?: string | undefined;
  destructive?: boolean | undefined;
  busy?: boolean | undefined;
  disabled?: boolean | undefined;
  onConfirm: () => void | Promise<void>;
};

type ArmedBarProps = {
  prompt?: string | undefined;
  triggerLabel: string;
  confirmLabel?: string | undefined;
  cancelLabel: string;
  destructive: boolean;
  busy: boolean;
  cancelRef: RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onConfirm: () => void;
};

function ArmedBar({
  prompt,
  triggerLabel,
  confirmLabel,
  cancelLabel,
  destructive,
  busy,
  cancelRef,
  onCancel,
  onConfirm,
}: ArmedBarProps) {
  return (
    <div
      role="group"
      aria-label={prompt ?? `Confirm ${triggerLabel}`}
      data-destructive={destructive ? '' : undefined}
      className="sp-inline-confirm-bar"
    >
      {prompt ? (
        <span className="sp-inline-confirm-prompt">{prompt}</span>
      ) : null}
      <Button
        ref={cancelRef}
        type="button"
        variant="ghost"
        size="xs"
        disabled={busy}
        onClick={onCancel}
      >
        {cancelLabel}
      </Button>
      <Button
        type="button"
        variant={destructive ? 'destructive' : 'primary'}
        size="xs"
        disabled={busy}
        loading={busy}
        onClick={onConfirm}
      >
        {confirmLabel ?? triggerLabel}
      </Button>
    </div>
  );
}

export function InlineConfirm({
  className,
  triggerLabel,
  prompt,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  disabled = false,
  onConfirm,
  ...props
}: InlineConfirmProps) {
  const [armed, setArmed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  const arm = () => {
    setArmed(true);
    queueMicrotask(() => cancelRef.current?.focus());
  };

  const disarm = () => {
    setArmed(false);
    queueMicrotask(() => triggerRef.current?.focus());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !busy) disarm();
  };

  const handleConfirm = async () => {
    await onConfirm();
    setArmed(false);
  };

  return (
    <div
      {...props}
      data-slot="inline-confirm"
      data-state={armed ? 'armed' : 'idle'}
      className={cn('sp-inline-confirm', className)}
      onKeyDown={handleKeyDown}
    >
      {armed ? (
        <ArmedBar
          prompt={prompt}
          triggerLabel={triggerLabel}
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          destructive={destructive}
          busy={busy}
          cancelRef={cancelRef}
          onCancel={disarm}
          onConfirm={() => void handleConfirm()}
        />
      ) : (
        <Button
          ref={triggerRef}
          type="button"
          variant={destructive ? 'destructive-outline' : 'outline'}
          size="sm"
          disabled={disabled || busy}
          onClick={arm}
        >
          {triggerLabel}
        </Button>
      )}
    </div>
  );
}
