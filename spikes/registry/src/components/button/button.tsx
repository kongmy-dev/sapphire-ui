import type { ComponentProps } from 'react';
import './button.css';

export const buttonVariants = ['primary', 'secondary'] as const;

export type ButtonVariant = (typeof buttonVariants)[number];

export type ButtonProps = ComponentProps<'button'> & {
  readonly variant?: ButtonVariant;
};

export function Button({ variant = 'primary', ...props }: ButtonProps) {
  return <button className="sp-button" data-variant={variant} {...props} />;
}
