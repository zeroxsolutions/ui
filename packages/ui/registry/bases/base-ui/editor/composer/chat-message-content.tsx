import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { createCodecRegistry } from '@zeroxsolutions/editor-core/document/serialize/index';
import type { ChatMessagePayload } from '@zeroxsolutions/editor-core/composer/index';
import { renderToReact } from '../document/serialize/render-to-react';
import { defaultComposerTriggers, type ComposerTrigger } from './composer-triggers';

interface ChatMessageContentProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The message `ChatInput` sent; its `doc` is what is drawn. */
  message: ChatMessagePayload;
  /** The triggers whose codecs draw the pills; defaults to the shipped `@mention` and `/command`. */
  triggers?: ComposerTrigger[];
}

// The shipped triggers' codecs hold no state, so every message drawn on them shares one registry.
const defaultRegistry = createCodecRegistry(defaultComposerTriggers().map((trigger) => trigger.feature));

/**
 * A sent message's text, for a chat bubble: the payload's `doc` drawn through the codecs `ChatInput` edits with,
 * so each pill is the same component in both, and a leading `/command` sits inline as typed. It builds no editor,
 * so it draws on the server.
 */
function ChatMessageContent({ message, triggers, className, ...props }: ChatMessageContentProps): ReactNode {
  const registry = triggers ? createCodecRegistry(triggers.map((trigger) => trigger.feature)) : defaultRegistry;
  return (
    <div
      data-slot="chat-message-content"
      className={cn(
        'cn-editor-content chat-composer text-foreground inline-flex flex-wrap items-baseline gap-1.5 text-sm [&_p]:m-0 [&_p]:inline',
        className,
      )}
      {...props}
    >
      {renderToReact(message.doc, registry)}
    </div>
  );
}

export { ChatMessageContent };
export type { ChatMessageContentProps };
