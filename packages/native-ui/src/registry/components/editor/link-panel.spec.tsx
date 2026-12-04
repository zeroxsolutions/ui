import { PortalHost } from '@rn-primitives/portal';
import { act, configure, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import type { ChromeRequest } from '@/components/editor/web/editor/native/protocol';
import { fakeEditorBridge } from '../../lib/editor-bridge.testing';
import { AppScreen, measureAt, windowOf } from '../../ui/overlay.testing';
import { EditorPanel, EditorPanelHeader, EditorPanelTitle } from './editor-panel';
import { LinkPanel } from './link-panel';

// Jest runs no Reanimated frame into the props a query reads, so the opacity an overlay's fade starts at hides it.
configure({ defaultIncludeHiddenElements: true });

const DECLARATIONS: readonly VariableDeclaration[] = [
  { name: 'url', type: 'url', label: 'Profile link' },
  { name: 'name', type: 'string' },
];

/** What an email asks for as the author opens Link on selected text with no link. */
const ON_TEXT: ChromeRequest = {
  type: 'link',
  href: null,
  target: 'text',
  problems: null,
  rect: { x: 0, y: 0, width: 40, height: 20 },
};

const address = () => screen.getByLabelText('Link');
/** `text` as userEvent types it: a brace opens a key's name there, and two stand for one. */
const literal = (text: string) => text.replace(/[{]/g, '{{');
const apply = () => screen.getByRole('button', { name: 'Apply' });

describe('LinkPanel', () => {
  it('link: applies a typed address and refuses one that is not a web address', async () => {
    const user = userEvent.setup();
    const document = fakeEditorBridge();
    const view = await render(<LinkPanel bridge={document} href={null} />);

    await user.type(address(), 'javascript:alert(1)');
    expect(screen.getByText('The link must be a web, mail or phone address, or a path in the site')).toBeOnTheScreen();
    await user.press(apply());
    expect(document.runs).toEqual([]);

    await user.clear(address());
    await user.type(address(), 'https://example.test/docs');
    await user.press(apply());
    expect(document.runs).toEqual([['setLink', { href: 'https://example.test/docs' }]]);

    const email = fakeEditorBridge({ request: ON_TEXT });
    await view.rerender(<LinkPanel key="email" bridge={email} href={null} declarations={DECLARATIONS} />);
    await user.type(address(), 'javascript:alert(1)');
    expect(
      screen.getByText('This link must start with https://, http://, mailto: or a link variable'),
    ).toBeOnTheScreen();
    await user.press(apply());
    await user.clear(address());
    await user.type(address(), literal('{{nope}}'));
    expect(screen.getByText('This variable is not declared: {{nope}}')).toBeOnTheScreen();
    await user.press(apply());
    expect(email.runs).toEqual([]);

    await user.clear(address());
    await user.type(address(), literal('{{url}}'));
    await user.press(apply());
    expect(email.runs).toEqual([['applyLink', { href: '{{url}}' }]]);
  });

  it.each(['http://example.test', 'https://example.test', 'mailto:ada@example.test', 'tel:+15550100', '/docs/start'])(
    "takes %s for a document's link",
    async (href) => {
      const user = userEvent.setup();
      const bridge = fakeEditorBridge();
      await render(<LinkPanel bridge={bridge} href={null} />);

      await user.type(address(), href);
      await user.press(apply());

      expect(bridge.runs).toEqual([['setLink', { href }]]);
    },
  );

  it('opens on the link at the caret and removes it', async () => {
    const user = userEvent.setup();
    const document = fakeEditorBridge({ link: { href: 'https://example.test' } });
    const view = await render(<LinkPanel bridge={document} href="https://example.test" />);
    expect(address()).toHaveDisplayValue('https://example.test');

    await user.press(screen.getByRole('button', { name: 'Remove link' }));
    expect(document.runs).toEqual([['unsetLink', undefined]]);

    const email = fakeEditorBridge({ request: { ...ON_TEXT, href: 'https://example.test' } });
    await view.rerender(
      <LinkPanel key="email" bridge={email} href="https://example.test" declarations={DECLARATIONS} />,
    );
    await user.press(screen.getByRole('button', { name: 'Remove link' }));
    expect(email.runs).toEqual([['applyLink', { href: null }]]);
  });

  it("offers no removal of a button's link, and none where the text has no link", async () => {
    const button = fakeEditorBridge({ request: { ...ON_TEXT, target: 'button', href: 'https://example.test' } });
    const view = await render(<LinkPanel bridge={button} href="https://example.test" declarations={DECLARATIONS} />);
    expect(screen.queryByRole('button', { name: 'Remove link' })).toBeNull();

    await view.rerender(<LinkPanel bridge={fakeEditorBridge()} href={null} />);
    expect(screen.queryByRole('button', { name: 'Remove link' })).toBeNull();
  });

  it('applies a declared link variable with one press, by its label', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: ON_TEXT });
    await render(<LinkPanel bridge={bridge} href={null} declarations={DECLARATIONS} />);

    expect(screen.queryByRole('button', { name: 'name' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Profile link' }));

    expect(bridge.runs).toEqual([['applyLink', { href: '{{url}}' }]]);
  });

  it('says why a link cannot change, and takes no address', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({
      request: { ...ON_TEXT, target: 'button', href: 'https://example.test', problems: 'The structure is locked' },
    });
    await render(<LinkPanel bridge={bridge} href="https://example.test" declarations={DECLARATIONS} />);

    expect(screen.getByText('The structure is locked')).toBeOnTheScreen();
    expect(address()).toBeDisabled();
    expect(apply()).toBeDisabled();
    await user.press(apply());
    expect(bridge.runs).toEqual([]);
  });

  it("takes an email's address for a link request, though the host passes no variables", async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ request: ON_TEXT });
    await render(<LinkPanel bridge={bridge} href={null} />);

    await user.type(address(), 'tel:+15550100');
    expect(
      screen.getByText('This link must start with https://, http://, mailto: or a link variable'),
    ).toBeOnTheScreen();
    await user.clear(address());
    await user.type(address(), 'https://example.test');
    await user.press(apply());

    expect(bridge.runs).toEqual([['applyLink', { href: 'https://example.test' }]]);
  });

  it('starts again from the new link when retargeted', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge();
    const view = await render(<LinkPanel bridge={bridge} href="https://one.example.test" />);
    await user.clear(address());
    await user.type(address(), 'https://typed.example.test');

    await view.rerender(<LinkPanel bridge={bridge} href="https://two.example.test" />);

    expect(address()).toHaveDisplayValue('https://two.example.test');
  });

  it('is done once a link is applied or removed, and not when an address is refused', async () => {
    const user = userEvent.setup();
    const onDone = jest.fn();
    await render(
      <LinkPanel
        bridge={fakeEditorBridge({ link: { href: 'https://example.test' } })}
        href="https://example.test"
        onDone={onDone}
      />,
    );

    await user.press(screen.getByRole('button', { name: 'Remove link' }));
    expect(onDone).toHaveBeenCalledTimes(1);

    await user.clear(address());
    await user.type(address(), 'javascript:alert(1)');
    await user.press(apply());
    expect(onDone).toHaveBeenCalledTimes(1);

    await user.clear(address());
    await user.type(address(), 'https://example.test/docs');
    await user.press(apply());
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  describe('in an EditorPanel', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
      measureAt(ON_TEXT.rect);
    });

    afterEach(async () => {
      // The panel is still drawn here, and follows the window as it changes.
      await act(async () => windowOf(750, 1334));
      jest.useRealTimers();
      jest.restoreAllMocks();
    });

    it("keeps an open panel's state when the layout switches", async () => {
      windowOf(375, 812);
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await render(
        <>
          <AppScreen />
          <EditorPanel open onOpenChange={() => undefined} anchor={ON_TEXT.rect}>
            <EditorPanelHeader>
              <EditorPanelTitle>Link</EditorPanelTitle>
            </EditorPanelHeader>
            <LinkPanel bridge={fakeEditorBridge()} href={null} />
          </EditorPanel>
          <PortalHost />
        </>,
      );
      await act(() => jest.advanceTimersByTimeAsync(600));
      // The panel's title names its dialog Link too, so the field is found by its hint.
      const field = () => screen.getByPlaceholderText('https://example.com');
      await user.type(field(), 'https://typed.example.test');
      // A sheet hides the screen behind it; the popover the wider window draws does not.
      expect(screen.getByTestId('app-screen')).toHaveProp('aria-hidden', true);

      await act(async () => windowOf(1024, 768));
      await act(() => jest.advanceTimersByTimeAsync(600));

      expect(screen.getByRole('heading', { name: 'Link' })).toBeOnTheScreen();
      expect(screen.getByTestId('app-screen')).toHaveProp('aria-hidden', false);
      expect(field()).toHaveDisplayValue('https://typed.example.test');
    });
  });
});
