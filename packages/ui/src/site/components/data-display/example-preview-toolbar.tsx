'use client';

import type { ComponentProps, ReactNode } from 'react';
import { MonitorIcon, SmartphoneIcon, TabletIcon, type LucideIcon } from 'lucide-react';

import { useAnimatedIcon } from '../../../../registry/bases/base-ui/hooks/use-animated-icon';
import { SunMoonIcon } from '../../../../registry/bases/base-ui/icons/lucide/sun-moon-icon';
import { createFamilyContext } from '../../../../registry/bases/base-ui/lib/family-context';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { Button } from '../../../../registry/bases/base-ui/ui/button';
import { Separator } from '../../../../registry/bases/base-ui/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '../../../../registry/bases/base-ui/ui/toggle-group';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../../../../registry/bases/base-ui/ui/tooltip';
import type { PageTheme } from '../../lib/view-params';

/** The width a docs preview draws its demo at. */
type ExamplePreviewDevice = 'desktop' | 'tablet' | 'mobile';

/** The frame's width per device; a desktop frame takes its stage's. */
const DEVICE_WIDTHS: Record<Exclude<ExamplePreviewDevice, 'desktop'>, number> = { tablet: 768, mobile: 375 };

const DEVICE_ICONS: Record<ExamplePreviewDevice, LucideIcon> = {
  desktop: MonitorIcon,
  tablet: TabletIcon,
  mobile: SmartphoneIcon,
};

interface ExamplePreviewToolbarChoice {
  device: ExamplePreviewDevice;
  /** The theme chosen; the toggle is unpressed and disabled while it is not known yet, before the page has hydrated. */
  theme: PageTheme | undefined;
  onDeviceChange(device: ExamplePreviewDevice): void;
  onThemeChange(theme: PageTheme): void;
}

const [ExamplePreviewToolbarProvider, useExamplePreviewToolbar] =
  createFamilyContext<ExamplePreviewToolbarChoice>('ExamplePreviewToolbar');

type ExamplePreviewToolbarProps = ComponentProps<'div'> & ExamplePreviewToolbarChoice;

/**
 * The controls over a docs preview or a view page: given no children, the width the demo is drawn at, then its
 * theme.
 */
function ExamplePreviewToolbar({
  device,
  theme,
  onDeviceChange,
  onThemeChange,
  className,
  children,
  ...props
}: ExamplePreviewToolbarProps): ReactNode {
  return (
    <ExamplePreviewToolbarProvider value={{ device, theme, onDeviceChange, onThemeChange }}>
      <TooltipProvider>
        <div data-slot="example-preview-toolbar" className={cn('flex items-center gap-1', className)} {...props}>
          {children ?? (
            <>
              <ExamplePreviewToolbarDevices>
                <ExamplePreviewToolbarDevice value="desktop">Desktop</ExamplePreviewToolbarDevice>
                <ExamplePreviewToolbarDevice value="tablet">Tablet</ExamplePreviewToolbarDevice>
                <ExamplePreviewToolbarDevice value="mobile">Mobile</ExamplePreviewToolbarDevice>
              </ExamplePreviewToolbarDevices>
              <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />
              <ExamplePreviewToolbarTheme>Toggle preview theme</ExamplePreviewToolbarTheme>
            </>
          )}
        </div>
      </TooltipProvider>
    </ExamplePreviewToolbarProvider>
  );
}

/** The choice of one device, a group named `Device`: pressing the pressed one keeps it, so one is always chosen. */
function ExamplePreviewToolbarDevices({ children }: { children: ReactNode }): ReactNode {
  const { device, onDeviceChange } = useExamplePreviewToolbar('ExamplePreviewToolbarDevices');
  return (
    <ToggleGroup
      data-slot="example-preview-toolbar-devices"
      aria-label="Device"
      spacing={0.5}
      value={[device]}
      onValueChange={(values) => {
        const picked = values.find((value) => value !== device);
        if (picked) onDeviceChange(picked as ExamplePreviewDevice);
      }}
    >
      {children}
    </ToggleGroup>
  );
}

interface ExamplePreviewToolbarDeviceProps {
  value: ExamplePreviewDevice;
  /** Names it, in its tooltip too. */
  children: string;
}

/** One device: an icon toggle named and tipped by its children. */
function ExamplePreviewToolbarDevice({ value, children }: ExamplePreviewToolbarDeviceProps): ReactNode {
  const Icon = DEVICE_ICONS[value];
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ToggleGroupItem data-slot="example-preview-toolbar-device" value={value} size="sm" aria-label={children}>
            <Icon aria-hidden />
          </ToggleGroupItem>
        }
      />
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The preview's theme toggle, drawn as the site header's `ModeSwitcher`: pressed while the demo is dark, named and
 * tipped by its children. Its icon plays on the button's hover or focus.
 */
function ExamplePreviewToolbarTheme({ children }: { children: string }): ReactNode {
  const { theme, onThemeChange } = useExamplePreviewToolbar('ExamplePreviewToolbarTheme');
  const icon = useAnimatedIcon();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            data-slot="example-preview-toolbar-theme"
            variant="ghost"
            size="icon-sm"
            aria-label={children}
            aria-pressed={theme === 'dark'}
            disabled={theme === undefined}
            onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
            {...icon.handlers}
          />
        }
      >
        <SunMoonIcon ref={icon.ref} aria-hidden />
      </TooltipTrigger>
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  );
}

export {
  DEVICE_WIDTHS,
  ExamplePreviewToolbar,
  ExamplePreviewToolbarDevices,
  ExamplePreviewToolbarDevice,
  ExamplePreviewToolbarTheme,
};
export type { ExamplePreviewDevice, ExamplePreviewToolbarProps };
