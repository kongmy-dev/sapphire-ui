import { describe, expect, mock, test } from 'bun:test';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Avatar,
  HoverCard,
  Progress,
  RadioGroup,
  Separator,
  Toggle,
  ToggleGroup,
} from 'radix-ui';

describe('remaining Radix primitives used by the library', () => {
  test('Avatar shows its fallback while the image has not loaded', async () => {
    render(
      <Avatar.Root>
        <Avatar.Image src="https://example.test/face.png" alt="Portrait" />
        <Avatar.Fallback>KM</Avatar.Fallback>
      </Avatar.Root>,
    );

    expect(await screen.findByText('KM')).toBeDefined();
    expect(screen.queryByRole('img')).toBeNull();
  });

  test('HoverCard opens on keyboard focus', async () => {
    const user = userEvent.setup();
    render(
      <HoverCard.Root openDelay={0}>
        <HoverCard.Trigger href="#profile">Profile</HoverCard.Trigger>
        <HoverCard.Portal>
          <HoverCard.Content>Card body</HoverCard.Content>
        </HoverCard.Portal>
      </HoverCard.Root>,
    );
    expect(screen.queryByText('Card body')).toBeNull();

    await user.tab();

    expect(document.activeElement).toBe(
      screen.getByRole('link', { name: 'Profile' }),
    );
    expect(await screen.findByText('Card body')).toBeDefined();
  });

  test('Progress exposes its value', () => {
    render(
      <Progress.Root value={40} max={100} aria-label="Upload">
        <Progress.Indicator />
      </Progress.Root>,
    );

    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
    expect(bar.getAttribute('data-state')).toBe('loading');
  });

  test('RadioGroup selects the next radio with ArrowDown', async () => {
    const user = userEvent.setup();
    const onValueChange = mock();
    render(
      <RadioGroup.Root
        defaultValue="a"
        aria-label="Plan"
        onValueChange={onValueChange}
      >
        <RadioGroup.Item value="a" aria-label="Free">
          <RadioGroup.Indicator />
        </RadioGroup.Item>
        <RadioGroup.Item value="b" aria-label="Pro">
          <RadioGroup.Indicator />
        </RadioGroup.Item>
      </RadioGroup.Root>,
    );
    await user.tab();
    const free = screen.getByRole('radio', { name: 'Free' });
    const pro = screen.getByRole('radio', { name: 'Pro' });
    expect(document.activeElement).toBe(free);

    await user.keyboard('{ArrowDown>}');
    await waitFor(() => expect(pro.getAttribute('aria-checked')).toBe('true'));
    await user.keyboard('{/ArrowDown}');

    expect(free.getAttribute('aria-checked')).toBe('false');
    expect(document.activeElement).toBe(pro);
    expect(onValueChange).toHaveBeenCalledWith('b');
  });

  test('Separator exposes its orientation', () => {
    render(<Separator.Root orientation="vertical" />);

    expect(screen.getByRole('separator').getAttribute('aria-orientation')).toBe(
      'vertical',
    );
  });

  test('Toggle toggles with Space', async () => {
    const user = userEvent.setup();
    render(<Toggle.Root>Bold</Toggle.Root>);
    await user.tab();
    const toggle = screen.getByRole('button', { name: 'Bold' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');

    await user.keyboard(' ');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');

    await user.keyboard(' ');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });

  test('ToggleGroup moves with ArrowRight and selects with Space', async () => {
    const user = userEvent.setup();
    const onValueChange = mock();
    render(
      <ToggleGroup.Root
        type="single"
        aria-label="Alignment"
        onValueChange={onValueChange}
      >
        <ToggleGroup.Item value="left">Left</ToggleGroup.Item>
        <ToggleGroup.Item value="right">Right</ToggleGroup.Item>
      </ToggleGroup.Root>,
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('radio', { name: 'Left' }),
    );

    await user.keyboard('{ArrowRight}');
    const right = screen.getByRole('radio', { name: 'Right' });
    await waitFor(() => expect(document.activeElement).toBe(right));

    await user.keyboard(' ');
    expect(right.getAttribute('aria-checked')).toBe('true');
    expect(onValueChange).toHaveBeenCalledWith('right');
  });
});
