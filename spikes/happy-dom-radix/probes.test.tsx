import { describe, expect, mock, test } from 'bun:test';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Accordion,
  Checkbox,
  DropdownMenu,
  Popover,
  ScrollArea,
  Select,
  Slider,
  Switch,
  Tabs,
  Tooltip,
} from 'radix-ui';

describe('Radix primitives under bun test + happy-dom', () => {
  test('DropdownMenu opens with Enter and ArrowDown moves between items', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content>
            <DropdownMenu.Item>Edit</DropdownMenu.Item>
            <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
            <DropdownMenu.Item>Archive</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>,
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Actions' }),
    );
    expect(screen.queryByRole('menu')).toBeNull();

    await user.keyboard('{Enter}');

    const menu = await screen.findByRole('menu');
    const [edit, duplicate, archive] = within(menu).getAllByRole('menuitem');
    await waitFor(() => expect(document.activeElement).toBe(edit));
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(document.activeElement).toBe(duplicate));
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(document.activeElement).toBe(archive));
    await user.keyboard('{ArrowUp}');
    await waitFor(() => expect(document.activeElement).toBe(duplicate));
  });

  test('Select opens and choosing an option updates the value', async () => {
    const user = userEvent.setup();
    const onValueChange = mock();
    render(
      <Select.Root onValueChange={onValueChange}>
        <Select.Trigger aria-label="Fruit">
          <Select.Value placeholder="Pick one" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Content>
            <Select.Viewport>
              <Select.Item value="apple">
                <Select.ItemText>Apple</Select.ItemText>
              </Select.Item>
              <Select.Item value="banana">
                <Select.ItemText>Banana</Select.ItemText>
              </Select.Item>
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>,
    );
    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    expect(trigger.textContent).toBe('Pick one');

    await user.click(trigger);

    const listbox = await screen.findByRole('listbox');
    await user.click(within(listbox).getByRole('option', { name: 'Banana' }));
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(onValueChange).toHaveBeenCalledWith('banana');
    expect(trigger.textContent).toBe('Banana');
  });

  test('Popover opens and closes on Escape', async () => {
    const user = userEvent.setup();
    render(
      <Popover.Root>
        <Popover.Trigger>Details</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content aria-label="Details panel">
            Panel body
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Details' }));
    expect(
      await screen.findByRole('dialog', { name: 'Details panel' }),
    ).toBeDefined();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('Tooltip appears on keyboard focus', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip.Provider>
        <Tooltip.Root>
          <Tooltip.Trigger>Hover me</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content>Helpful hint</Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>,
    );
    expect(screen.queryByRole('tooltip')).toBeNull();

    await user.tab();

    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Hover me' }),
    );
    const tip = await screen.findByRole('tooltip');
    expect(tip.textContent).toBe('Helpful hint');
  });

  test('Tabs switch with ArrowRight', async () => {
    const user = userEvent.setup();
    render(
      <Tabs.Root defaultValue="one">
        <Tabs.List aria-label="Sections">
          <Tabs.Trigger value="one">One</Tabs.Trigger>
          <Tabs.Trigger value="two">Two</Tabs.Trigger>
          <Tabs.Trigger value="three">Three</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="one">First panel</Tabs.Content>
        <Tabs.Content value="two">Second panel</Tabs.Content>
        <Tabs.Content value="three">Third panel</Tabs.Content>
      </Tabs.Root>,
    );
    await user.tab();
    const one = screen.getByRole('tab', { name: 'One' });
    const two = screen.getByRole('tab', { name: 'Two' });
    expect(document.activeElement).toBe(one);
    expect(one.getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{ArrowRight}');

    await waitFor(() => expect(two.getAttribute('aria-selected')).toBe('true'));
    expect(one.getAttribute('aria-selected')).toBe('false');
    expect(document.activeElement).toBe(two);
    expect(screen.getByRole('tabpanel').textContent).toBe('Second panel');
  });

  test('Checkbox toggles with Space', async () => {
    const user = userEvent.setup();
    const onCheckedChange = mock();
    render(
      <Checkbox.Root
        aria-label="Accept terms"
        onCheckedChange={onCheckedChange}
      >
        <Checkbox.Indicator>x</Checkbox.Indicator>
      </Checkbox.Root>,
    );
    await user.tab();
    const box = screen.getByRole('checkbox', { name: 'Accept terms' });
    expect(document.activeElement).toBe(box);
    expect(box.getAttribute('aria-checked')).toBe('false');

    await user.keyboard(' ');
    expect(box.getAttribute('aria-checked')).toBe('true');
    await user.keyboard(' ');
    expect(box.getAttribute('aria-checked')).toBe('false');
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  test('Switch toggles with Space', async () => {
    const user = userEvent.setup();
    const onCheckedChange = mock();
    render(
      <Switch.Root aria-label="Notifications" onCheckedChange={onCheckedChange}>
        <Switch.Thumb />
      </Switch.Root>,
    );
    await user.tab();
    const toggle = screen.getByRole('switch', { name: 'Notifications' });
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('false');

    await user.keyboard(' ');
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    await user.keyboard(' ');
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  test('Slider moves with ArrowRight', async () => {
    const user = userEvent.setup();
    const onValueChange = mock();
    render(
      <Slider.Root
        defaultValue={[50]}
        max={100}
        step={1}
        onValueChange={onValueChange}
      >
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumb aria-label="Volume" />
      </Slider.Root>,
    );
    await user.tab();
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    expect(document.activeElement).toBe(thumb);
    expect(thumb.getAttribute('aria-valuenow')).toBe('50');

    await user.keyboard('{ArrowRight}');

    expect(thumb.getAttribute('aria-valuenow')).toBe('51');
    expect(onValueChange).toHaveBeenLastCalledWith([51]);
  });

  test('Accordion opens with Enter', async () => {
    const user = userEvent.setup();
    render(
      <Accordion.Root type="single" collapsible>
        <Accordion.Item value="a">
          <Accordion.Header>
            <Accordion.Trigger>Section A</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>Body A</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Header>
            <Accordion.Trigger>Section B</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>Body B</Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>,
    );
    await user.tab();
    const trigger = screen.getByRole('button', { name: 'Section A' });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Body A')).toBeNull();

    await user.keyboard('{Enter}');

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Body A')).toBeDefined();
    expect(screen.queryByText('Body B')).toBeNull();
  });

  test('ScrollArea renders its viewport', () => {
    const { container } = render(
      <ScrollArea.Root type="always" style={{ width: 200, height: 100 }}>
        <ScrollArea.Viewport>
          <p>Scrollable content</p>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical">
          <ScrollArea.Thumb />
        </ScrollArea.Scrollbar>
        <ScrollArea.Corner />
      </ScrollArea.Root>,
    );

    const viewport = container.querySelector(
      '[data-radix-scroll-area-viewport]',
    );
    expect(viewport).not.toBeNull();
    expect(viewport?.textContent).toBe('Scrollable content');
  });
});
