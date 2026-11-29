'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { useTheme } from 'next-themes';

import { useHydrated } from '../../../../registry/bases/base-ui/hooks/use-hydrated';
import { createFamilyContext } from '../../../../registry/bases/base-ui/lib/family-context';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { forceTheme } from '../../hooks/use-forced-theme';
import { viewPageScript, type PageTheme } from '../../lib/view-params';
import { ExampleFrame } from '../data-display/example-frame';
import { ExamplePreviewToolbar, type ExamplePreviewDevice } from '../data-display/example-preview-toolbar';
import { RegistryExample } from '../data-display/registry-example';
import { ScrollArea, ScrollBar } from '../../../../registry/bases/base-ui/ui/scroll-area';

interface ExampleViewContextValue {
  name: string;
  href: string;
  device: ExamplePreviewDevice;
  setDevice: (device: ExamplePreviewDevice) => void;
  /** The theme the page is drawn in, known once it has hydrated. */
  theme: PageTheme | undefined;
}

const [ExampleViewProvider, useExampleView] = createFamilyContext<ExampleViewContextValue>('ExampleView');

interface ExampleViewProps extends ComponentProps<'div'> {
  /** The demo's or block's name in the examples index. */
  name: string;
  /** This page's own address, which it frames itself at at a tablet's or a phone's width. */
  href: string;
  /** Its `ExampleViewControls`, where the page places them, and its `ExampleViewStage`. */
  children: ReactNode;
}

/**
 * One block or demo alone on the page's background, with no site chrome: what a docs frame shows, and what a
 * preview's full page button opens. `?theme=` draws the page in that theme.
 */
function ExampleView({ name, href, children, ...props }: ExampleViewProps): ReactNode {
  const hydrated = useHydrated();
  const { forcedTheme, resolvedTheme } = useTheme();
  const [device, setDevice] = useState<ExamplePreviewDevice>('desktop');
  const theme = hydrated ? ((forcedTheme ?? resolvedTheme) as PageTheme | undefined) : undefined;

  return (
    <ExampleViewProvider value={{ name, href, device, setDevice, theme }}>
      <div data-slot="example-view" {...props}>
        {/* The script's text is the same on the server and the client, so hydration keeps it as it is. */}
        <script dangerouslySetInnerHTML={{ __html: viewPageScript() }} />
        {children}
      </div>
    </ExampleViewProvider>
  );
}

/** The device and theme controls; under `?embed=1`, as a docs preview's frame loads the page, they stay hidden, as the preview has its own. */
function ExampleViewControls({ className, ...props }: ComponentProps<'div'>): ReactNode {
  const { device, setDevice, theme } = useExampleView('ExampleViewControls');
  return (
    <div
      data-slot="example-view-controls"
      className={cn('cn-example-view-controls bg-background/80 backdrop-blur in-data-embed:hidden', className)}
      {...props}
    >
      <ExamplePreviewToolbar device={device} theme={theme} onDeviceChange={setDevice} onThemeChange={forceTheme} />
    </div>
  );
}

/**
 * The demo, the page's `main`. At the desktop width it sits centred and at the top, padded as the docs stage pads
 * it; at a tablet's or a phone's the page frames itself, so the demo's breakpoints answer to that width. A frame
 * sized to the demo reads the demo's height off `[data-slot=example-view-stage]`. It is one viewport tall and scrolls
 * inside its own scroll area, so a frame shows the design system's scrollbars rather than the browser's.
 */
function ExampleViewStage(): ReactNode {
  const { name, href, device, theme } = useExampleView('ExampleViewStage');
  if (device !== 'desktop' && theme !== undefined) {
    return <ExampleFrame name={name} viewHref={href} device={device} theme={theme} className="h-svh" />;
  }
  return (
    <ScrollArea className="bg-background h-svh w-full">
      <main data-slot="example-view-stage" className="flex min-w-fit justify-center p-4 sm:p-10">
        <RegistryExample name={name} />
      </main>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}

export { ExampleView, ExampleViewControls, ExampleViewStage };
