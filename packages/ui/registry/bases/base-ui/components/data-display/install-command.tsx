'use client';

import type { ComponentProps, ReactNode } from 'react';

import {
  CodeCard,
  CodeCardActions,
  CodeCardCode,
  CodeCardContent,
  CodeCardCopy,
} from '@/registry/bases/base-ui/components/data-display/code-card';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/bases/base-ui/ui/tabs';

/** How each package manager runs a package's command without installing it. */
const RUNNERS = {
  pnpm: 'pnpm dlx',
  npm: 'npx',
  yarn: 'yarn dlx',
  bun: 'bunx --bun',
} as const satisfies Record<string, string>;

type InstallCommandManager = keyof typeof RUNNERS;

const MANAGERS = Object.keys(RUNNERS) as InstallCommandManager[];

/** `argument` as a shell takes it whole: quoted where it holds a character a shell reads. */
function shellArgument(argument: string): string {
  return /^[\w@%+=:,./-]+$/.test(argument) ? argument : `'${argument.replaceAll("'", `'\\''`)}'`;
}

interface InstallCommandProps extends Omit<ComponentProps<typeof Tabs>, 'children' | 'defaultValue'> {
  /** The registry items the command names, by name or URL, in order; `init` may name none. */
  packages: readonly string[];
  /** `add` writes the items into an app, `init` sets one up for them. */
  command: 'add' | 'init';
  /** What follows the items, such as `['--preset', 'nova']`; nothing when omitted. */
  args?: readonly string[];
  /** The package manager shown first; `pnpm` when omitted. `value` and `onValueChange` hold it in the host instead. */
  defaultValue?: InstallCommandManager;
}

/**
 * The shadcn CLI command that adds items to an app or sets one up, under a tab per package manager, each with a
 * button that copies it.
 */
function InstallCommand({
  packages,
  command,
  args = [],
  defaultValue = 'pnpm',
  className,
  ...props
}: InstallCommandProps): ReactNode {
  return (
    <Tabs data-slot="install-command" defaultValue={defaultValue} className={cn('w-full', className)} {...props}>
      <TabsList variant="line" aria-label="Package manager">
        {MANAGERS.map((manager) => (
          <TabsTrigger key={manager} value={manager}>
            {manager}
          </TabsTrigger>
        ))}
      </TabsList>
      {MANAGERS.map((manager) => (
        <TabsContent key={manager} value={manager}>
          <CodeCard
            code={[RUNNERS[manager], 'shadcn@latest', command, ...[...packages, ...args].map(shellArgument)].join(' ')}
            language="bash"
          >
            <CodeCardActions>
              <CodeCardCopy variant="secondary" label="Copy command" />
            </CodeCardActions>
            <CodeCardContent>
              <CodeCardCode />
            </CodeCardContent>
          </CodeCard>
        </TabsContent>
      ))}
    </Tabs>
  );
}

export { InstallCommand };
export type { InstallCommandManager, InstallCommandProps };
