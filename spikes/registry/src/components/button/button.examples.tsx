import { Button, buttonVariants } from './button';

export function ButtonExamples() {
  return (
    <div>
      {buttonVariants.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  );
}
