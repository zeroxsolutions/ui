import type { ReactNode } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/registry/bases/base-ui/ui/avatar';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/registry/bases/base-ui/ui/hover-card';

/** A link to @nextjs that shows its avatar, its bio and when it joined while hovered. */
function HoverCardDemo(): ReactNode {
  return (
    <HoverCard>
      <HoverCardTrigger render={<Button variant="link" />}>@nextjs</HoverCardTrigger>
      <HoverCardContent className="w-80">
        <div className="flex justify-between gap-4">
          <Avatar>
            <AvatarImage src="https://github.com/vercel.png" alt="Vercel" />
            <AvatarFallback>VC</AvatarFallback>
          </Avatar>
          <div className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-semibold">@nextjs</span>
            <p className="text-sm">The React Framework, created and maintained by @vercel.</p>
            <span className="text-muted-foreground text-xs">Joined December 2021</span>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

export { HoverCardDemo };
