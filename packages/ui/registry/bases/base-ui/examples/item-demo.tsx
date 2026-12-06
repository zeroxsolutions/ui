import { BadgeCheck, ChevronRight, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';

import { Avatar, AvatarFallback } from '@/registry/bases/base-ui/ui/avatar';
import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from '@/registry/bases/base-ui/ui/item';

/** An outlined item with an action, a muted item drawn as a button, and a group of two people. */
function ItemDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Item variant="outline">
        <ItemMedia variant="icon">
          <ShieldAlert />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Two-factor authentication</ItemTitle>
          <ItemDescription>Protect your account with a code from your phone.</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm" variant="outline">
            Enable
          </Button>
        </ItemActions>
      </Item>
      <Item variant="muted" size="sm" render={<button type="button" />}>
        <ItemMedia variant="icon">
          <BadgeCheck />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Your profile is verified</ItemTitle>
        </ItemContent>
        <ItemActions>
          <ChevronRight />
        </ItemActions>
      </Item>
      <ItemGroup>
        <Item size="sm">
          <ItemMedia>
            <Avatar>
              <AvatarFallback>A</AvatarFallback>
            </Avatar>
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Ana Silva</ItemTitle>
            <ItemDescription>Editor</ItemDescription>
          </ItemContent>
        </Item>
        <ItemSeparator />
        <Item size="sm">
          <ItemMedia>
            <Avatar>
              <AvatarFallback>B</AvatarFallback>
            </Avatar>
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Bao Tran</ItemTitle>
            <ItemDescription>Viewer</ItemDescription>
          </ItemContent>
        </Item>
      </ItemGroup>
    </div>
  );
}

export { ItemDemo };
