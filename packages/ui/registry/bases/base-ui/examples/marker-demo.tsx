import { GitBranch, Search } from 'lucide-react';
import type { ReactNode } from 'react';

import { Marker, MarkerContent, MarkerIcon } from '@/registry/bases/base-ui/ui/marker';
import { Spinner } from '@/registry/bases/base-ui/ui/spinner';

/** Four events in a conversation: a branch switch, a pending thought, a separator, and files explored. */
function MarkerDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Marker>
        <MarkerIcon>
          <GitBranch />
        </MarkerIcon>
        <MarkerContent>Switched to a new branch</MarkerContent>
      </Marker>
      <Marker role="status">
        <MarkerIcon>
          <Spinner />
        </MarkerIcon>
        <MarkerContent>Thinking...</MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>Conversation compacted</MarkerContent>
      </Marker>
      <Marker>
        <MarkerIcon>
          <Search />
        </MarkerIcon>
        <MarkerContent>Explored 4 files</MarkerContent>
      </Marker>
    </div>
  );
}

export { MarkerDemo };
