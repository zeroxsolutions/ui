import type { ReactNode } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/registry/bases/base-ui/ui/avatar';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from '@/registry/bases/base-ui/ui/bubble';
import { Marker, MarkerContent } from '@/registry/bases/base-ui/ui/marker';
import { Message, MessageAvatar, MessageContent, MessageFooter } from '@/registry/bases/base-ui/ui/message';

const me = 'https://ui.shadcn.com/avatars/10.png';
const rabbit = 'https://ui.shadcn.com/avatars/02.png';

function MessageDemoOwnAvatar(): ReactNode {
  return (
    <MessageAvatar>
      <Avatar>
        <AvatarImage src={me} alt="@me" />
        <AvatarFallback>ME</AvatarFallback>
      </Avatar>
    </MessageAvatar>
  );
}

function MessageDemoOtherAvatar(): ReactNode {
  return (
    <MessageAvatar>
      <Avatar>
        <AvatarImage src={rabbit} alt="@rabbit" />
        <AvatarFallback>R</AvatarFallback>
      </Avatar>
    </MessageAvatar>
  );
}

/** A Friday deploy argued in four messages, one delivered and one with a reaction, then a typing marker. */
function MessageDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Message align="end">
        <MessageDemoOwnAvatar />
        <MessageContent>
          <Bubble align="end">
            <BubbleContent>Deploying to prod real quick.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageDemoOtherAvatar />
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>It's 4:55 PM. On a Friday.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageDemoOwnAvatar />
        <MessageContent>
          <Bubble align="end">
            <BubbleContent>It's a one-line change.</BubbleContent>
          </Bubble>
          <MessageFooter>Delivered</MessageFooter>
        </MessageContent>
      </Message>
      <Message>
        <MessageDemoOtherAvatar />
        <MessageContent>
          <BubbleGroup>
            <Bubble variant="muted">
              <BubbleContent>{"It's always a one-line change \u{1F62D}."}</BubbleContent>
            </Bubble>
            <Bubble variant="muted">
              <BubbleContent>Alright, let me take a look.</BubbleContent>
              <BubbleReactions role="img" aria-label="Reactions: thumbs up">
                <span>{'\u{1F44D}'}</span>
              </BubbleReactions>
            </Bubble>
          </BubbleGroup>
        </MessageContent>
      </Message>
      <Marker role="status">
        <MarkerContent>
          <span className="font-medium">Oliver</span> is typing...
        </MarkerContent>
      </Marker>
    </div>
  );
}

export { MessageDemo };
