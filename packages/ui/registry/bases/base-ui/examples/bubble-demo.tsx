import type { ReactNode } from 'react';

import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from '@/registry/bases/base-ui/ui/bubble';

/** A short thread: own bubbles on the end side, a muted group with a reaction, and a reply with four reactions. */
function BubbleDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Bubble align="end">
        <BubbleContent>Hey there! what's up?</BubbleContent>
      </Bubble>
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>Hey! Want to see chat bubbles?</BubbleContent>
        </Bubble>
        <Bubble variant="muted">
          <BubbleContent>I can group messages, switch sides, and keep the whole thread easy to scan.</BubbleContent>
          <BubbleReactions role="img" aria-label="Reaction: thumbs up">
            <span>{'\u{1F44D}'}</span>
          </BubbleReactions>
        </Bubble>
      </BubbleGroup>
      <Bubble align="end">
        <BubbleContent>Sure. Hit me with your best demo.</BubbleContent>
      </Bubble>
      <Bubble variant="muted">
        <BubbleContent>Yes. You are reading a demo that is demoing itself. Very meta. Very on-brand.</BubbleContent>
        <BubbleReactions role="img" aria-label="Reactions: thumbs up, fire, eyes, and 2 more">
          <span>{'\u{1F44D}'}</span>
          <span>{'\u{1F525}'}</span>
          <span>{'\u{1F440}'}</span>
          <span>+2</span>
        </BubbleReactions>
      </Bubble>
    </div>
  );
}

export { BubbleDemo };
