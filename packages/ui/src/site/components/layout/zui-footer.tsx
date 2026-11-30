import type { ComponentProps, ReactNode } from 'react';

import { CenteredFooter } from '../../../../registry/bases/base-ui/components/layout/centered-footer';

/**
 * The footer of every zui docs site, which names what the items are composed from. Its children end the sentence
 * with what the platform's items stand on, a `ZuiFooterLink` each.
 */
function ZuiFooter({ children, ...props }: ComponentProps<typeof CenteredFooter>): ReactNode {
  return (
    <CenteredFooter data-slot="zui-footer" {...props}>
      Composed from <ZuiFooterLink href="https://ui.shadcn.com">shadcn/ui</ZuiFooterLink> primitives on {children}.
    </CenteredFooter>
  );
}

/** Another project's site, opened in a tab of its own. */
function ZuiFooterLink(props: ComponentProps<'a'>): ReactNode {
  return <a data-slot="zui-footer-link" target="_blank" rel="noreferrer" {...props} />;
}

export { ZuiFooter, ZuiFooterLink };
