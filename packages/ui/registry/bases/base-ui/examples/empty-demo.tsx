import { FolderOpen } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/registry/bases/base-ui/ui/empty';

/** No projects yet: an icon, a title and a description over a create button and an import link. */
function EmptyDemo(): ReactNode {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderOpen />
        </EmptyMedia>
        <EmptyTitle>No projects yet</EmptyTitle>
        <EmptyDescription>Create your first project to start tracking work.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button>Create project</Button>
        <Button variant="link">Import a project</Button>
      </EmptyContent>
    </Empty>
  );
}

export { EmptyDemo };
