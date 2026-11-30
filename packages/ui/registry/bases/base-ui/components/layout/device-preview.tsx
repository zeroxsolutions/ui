'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { MonitorIcon, SmartphoneIcon, TabletIcon, type LucideIcon } from 'lucide-react';
import { useCallback, useRef, type ComponentProps, type ReactNode } from 'react';

import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { useControllableState } from '@/registry/bases/base-ui/hooks/use-controllable-state';
import { useHydrated } from '@/registry/bases/base-ui/hooks/use-hydrated';
import { useToolbarKeys } from '@/registry/bases/base-ui/hooks/use-toolbar-keys';
import { SunMoonIcon } from '@/registry/bases/base-ui/icons/lucide/sun-moon-icon';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { ScrollArea, ScrollBar } from '@/registry/bases/base-ui/ui/scroll-area';
import { Separator } from '@/registry/bases/base-ui/ui/separator';
import { Toggle } from '@/registry/bases/base-ui/ui/toggle';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/registry/bases/base-ui/ui/tooltip';

/** The width a demo is drawn at: the stage's, 768px or 375px. */
type DevicePreviewDeviceName = 'desktop' | 'tablet' | 'mobile';

type DevicePreviewThemeName = 'light' | 'dark';

const DEVICE_ICONS: Readonly<Record<DevicePreviewDeviceName, LucideIcon>> = {
  desktop: MonitorIcon,
  tablet: TabletIcon,
  mobile: SmartphoneIcon,
};

interface DevicePreviewContextValue {
  device: DevicePreviewDeviceName;
  setDevice: (device: DevicePreviewDeviceName) => void;
  theme: DevicePreviewThemeName | undefined;
  setTheme: ((theme: DevicePreviewThemeName) => void) | undefined;
}

const [DevicePreviewProvider, useDevicePreview] = createFamilyContext<DevicePreviewContextValue>('DevicePreview');

interface DevicePreviewProps extends ComponentProps<'div'> {
  /** The width the demo is drawn at; the preview keeps its own where omitted, starting at `desktop`. */
  device?: DevicePreviewDeviceName;
  /** Called with the width a reader picks. */
  onDeviceChange?: (device: DevicePreviewDeviceName) => void;
  /** The theme the host draws the demo in; `undefined` while it is not known. */
  theme?: DevicePreviewThemeName;
  /** Called with the theme a reader picks. With none, the toolbar offers no theme, as the host draws it. */
  onThemeChange?: (theme: DevicePreviewThemeName) => void;
}

/**
 * A component shown live over its source, in one frame on the card's ring and radius. Compose what it shows: a
 * `DevicePreviewToolbar`, a `DevicePreviewStage` holding the demo, then a `DevicePreviewCode`.
 *
 * A theme is a class above the page, which a part of the page cannot set aside, so the preview draws none itself: a
 * host that offers one takes `onThemeChange` and frames the demo in a page of its own.
 */
function DevicePreview({
  device,
  onDeviceChange,
  theme,
  onThemeChange,
  className,
  ...props
}: DevicePreviewProps): ReactNode {
  const [drawn, setDevice] = useControllableState<DevicePreviewDeviceName>({
    prop: device,
    defaultProp: 'desktop',
    onChange: onDeviceChange,
  });
  return (
    <DevicePreviewProvider value={{ device: drawn, setDevice, theme, setTheme: onThemeChange }}>
      <div
        data-slot="device-preview"
        data-device={drawn}
        className={cn('cn-device-preview flex flex-col overflow-hidden', className)}
        {...props}
      />
    </DevicePreviewProvider>
  );
}

interface DevicePreviewStageProps extends ComponentProps<typeof ScrollArea> {
  /** Where the demo sits on the cross axis; `center` when omitted. */
  align?: 'center' | 'start' | 'end';
}

/**
 * The area the demo sits in, at the device's width; a demo taller or wider than it scrolls inside. The width is the
 * demo's container's and not the window's, so a demo that answers the window's width is framed by the host instead.
 */
function DevicePreviewStage({ align = 'center', className, children, ...props }: DevicePreviewStageProps): ReactNode {
  const { device } = useDevicePreview('DevicePreviewStage');
  return (
    <ScrollArea data-slot="device-preview-stage" className={cn('h-72', className)} {...props}>
      <div
        data-align={align}
        className="flex min-h-full min-w-fit justify-center p-4 data-[align=center]:items-center data-[align=end]:items-end data-[align=start]:items-start sm:p-10"
      >
        <div
          data-device={device}
          className="contents data-[device=mobile]:flex data-[device=mobile]:w-93.75 data-[device=mobile]:justify-center data-[device=tablet]:flex data-[device=tablet]:w-192 data-[device=tablet]:justify-center"
        >
          {children}
        </div>
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}

/**
 * The bar over the stage, a `toolbar` named `Preview` unless `aria-label` names it. It is one Tab stop, the control
 * focused last; the Left and Right arrows, Home and End move between its controls, a host's own buttons included.
 * Given no children it draws the three devices, and the theme's toggle where the root has `onThemeChange`.
 */
function DevicePreviewToolbar({
  className,
  children,
  ref,
  onFocus,
  onKeyDown,
  ...props
}: ComponentProps<'div'>): ReactNode {
  const { setTheme } = useDevicePreview('DevicePreviewToolbar');
  const toolbar = useRef<HTMLDivElement>(null);
  const { handlers } = useToolbarKeys(toolbar);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      toolbar.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
      return undefined;
    },
    [ref],
  );
  return (
    <TooltipProvider>
      <div
        data-slot="device-preview-toolbar"
        role="toolbar"
        aria-label="Preview"
        className={cn('border-foreground/10 flex items-center justify-end gap-1 border-b p-1.5', className)}
        {...props}
        ref={attach}
        onFocus={(event) => {
          onFocus?.(event);
          handlers.onFocus(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          handlers.onKeyDown(event);
        }}
      >
        {children ?? (
          <>
            <DevicePreviewItem value="desktop">Desktop</DevicePreviewItem>
            <DevicePreviewItem value="tablet">Tablet</DevicePreviewItem>
            <DevicePreviewItem value="mobile">Mobile</DevicePreviewItem>
            {setTheme ? (
              <>
                <Separator orientation="vertical" />
                <DevicePreviewTheme>Toggle preview theme</DevicePreviewTheme>
              </>
            ) : null}
          </>
        )}
      </div>
    </TooltipProvider>
  );
}

interface DevicePreviewItemProps extends Omit<ComponentProps<typeof Toggle>, 'value' | 'pressed'> {
  /** The device it draws the demo at. */
  value: DevicePreviewDeviceName;
}

/** The choice of one device, pressed while the demo is drawn at it; its children name it, in its tooltip too. */
function DevicePreviewItem({ value, children, onClick, ...props }: DevicePreviewItemProps): ReactNode {
  const { device, setDevice } = useDevicePreview('DevicePreviewItem');
  const Icon = DEVICE_ICONS[value];
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Toggle
            data-slot="device-preview-item"
            size="sm"
            pressed={device === value}
            onClick={(event) => {
              onClick?.(event);
              if (!event.defaultPrevented && device !== value) setDevice(value);
            }}
            {...props}
          />
        }
      >
        <Icon aria-hidden />
        <span className="sr-only">{children}</span>
      </TooltipTrigger>
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The preview's theme toggle, pressed while the host draws the demo dark, and disabled until the page has hydrated and
 * the root has a `theme`. Its children name it, in its tooltip too. Its icon plays on hover or focus.
 */
function DevicePreviewTheme({ children, disabled = false, ...props }: ComponentProps<typeof Button>): ReactNode {
  const { theme, setTheme } = useDevicePreview('DevicePreviewTheme');
  const known = useHydrated() && theme !== undefined;
  const icon = useAnimatedIcon();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            data-slot="device-preview-theme"
            variant="ghost"
            size="icon-sm"
            aria-pressed={known && theme === 'dark'}
            disabled={disabled || !known}
            {...mergeProps<typeof Button>(icon.handlers, props)}
            onClick={(event) => {
              props.onClick?.(event);
              if (!event.defaultPrevented) setTheme?.(theme === 'dark' ? 'light' : 'dark');
            }}
          />
        }
      >
        <SunMoonIcon ref={icon.ref} aria-hidden />
        <span className="sr-only">{children}</span>
      </TooltipTrigger>
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  );
}

/** A line under the stage naming what it shows, split from it by a rule. */
function DevicePreviewCaption({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="device-preview-caption"
      className={cn(
        'border-foreground/10 flex items-center justify-between gap-2 border-t px-4 py-3 text-sm',
        className,
      )}
      {...props}
    />
  );
}

/** The demo's source, such as a `CodeCard` with `variant="plain"`, split from the stage by a rule and scrolling past 384px. */
function DevicePreviewCode({ className, ...props }: ComponentProps<'div'>): ReactNode {
  return (
    <div
      data-slot="device-preview-code"
      className={cn(
        'bg-muted dark:bg-card border-foreground/10 border-t **:data-[slot=code-card-viewport]:max-h-96',
        className,
      )}
      {...props}
    />
  );
}

export {
  DevicePreview,
  DevicePreviewStage,
  DevicePreviewToolbar,
  DevicePreviewItem,
  DevicePreviewTheme,
  DevicePreviewCaption,
  DevicePreviewCode,
};
export type {
  DevicePreviewDeviceName,
  DevicePreviewThemeName,
  DevicePreviewProps,
  DevicePreviewStageProps,
  DevicePreviewItemProps,
};
