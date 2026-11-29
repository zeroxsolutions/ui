'use client';

import { Suspense, type ComponentProps, type ReactNode } from 'react';

import { InstallCommand } from '@zeroxsolutions/ui/registry/bases/base-ui/components/data-display/install-command';
import { DEFAULT_COMPONENT_BASE } from '@zeroxsolutions/ui/site/constants/component-bases';
import { DEFAULT_PLATFORM_STYLE } from '@zeroxsolutions/ui/site/constants/platform-styles';
import { useCurrentStyle } from '@zeroxsolutions/ui/site/hooks/use-current-style';
import type { PlatformStyle } from '@zeroxsolutions/ui/site/types/platform';

type WebInitCommandProps = Omit<ComponentProps<typeof InstallCommand>, 'packages' | 'command' | 'args'>;

/** The command that writes a web app's `components.json` on Base UI, in the style the page shows. */
function WebInitCommand(props: WebInitCommandProps): ReactNode {
  return (
    // Until the search params are read on the client, a statically rendered page shows the default style.
    <Suspense fallback={<WebInitCommandInStyle {...props} style={DEFAULT_PLATFORM_STYLE.web} />}>
      <WebInitCommandFromUrl {...props} />
    </Suspense>
  );
}

function WebInitCommandFromUrl(props: WebInitCommandProps): ReactNode {
  return <WebInitCommandInStyle {...props} style={useCurrentStyle('web')} />;
}

function WebInitCommandInStyle({
  style,
  ...props
}: Omit<WebInitCommandProps, 'style'> & { style: PlatformStyle<'web'> }): ReactNode {
  return (
    <InstallCommand
      data-slot="web-init-command"
      packages={[]}
      command="init"
      args={['--base', DEFAULT_COMPONENT_BASE, '--preset', style]}
      {...props}
    />
  );
}

export { WebInitCommand };
