'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { EditorContent } from '@tiptap/react';
import { ArrowUpIcon } from '@/registry/bases/base-ui/icons/lucide/arrow-up-icon';
import { InputGroup, InputGroupAddon, InputGroupButton } from '@/registry/bases/base-ui/ui/input-group';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { createDocumentEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import type { ChatMessagePayload } from '@zeroxsolutions/editor-core/composer/index';
import { docToPayload } from '@zeroxsolutions/editor-core/composer/index';
import { createNodeViewRenderer } from '../document/node-view-adapter';
import { ChromeControl } from '../document/ui/chrome-control';
import { COMPOSER_TOP_CONTENT, composerKit, inputMethodTook } from './composer-kit';
import { defaultComposerTriggers, type ComposerTrigger } from './composer-triggers';
import { TriggerLayer } from './triggers/trigger-layer';

interface ChatInputProps extends Omit<ComponentProps<typeof InputGroup>, 'onSubmit'> {
  /** The editable line's name, in a label hidden from sight and tied to the line. */
  label: string;
  /**
   * The trigger registry; defaults to the shipped `@mention` and `/command`. Adding a trigger is adding a
   * `ComposerTrigger` to this list. Read once, when the input mounts, so give it a stable array.
   */
  triggers?: ComposerTrigger[];
  /** Shown while the input is empty. Read once, when the input mounts. */
  placeholder?: string;
  /** Called with the message on Enter or Send; the input clears afterwards. An empty message sends nothing. */
  onSubmit(payload: ChatMessagePayload): void;
  /** Called once with the editor when it is ready. */
  onReady?(editor: IEditor): void;
  /**
   * The parts a host places among its own markup: `ChatInputContent`, `ChatInputActions` and `ChatInputSend`.
   * Given none, the input draws the editable line, then the actions holding Send.
   */
  children?: ReactNode;
}

/** What the root hands the parts drawn inside it. */
interface ChatInputState {
  /** The line's name, and the id of the label that draws it. */
  label: string;
  labelId: string;
  /** The engine `EditorContent` mounts, null until the editor is built. */
  engine: unknown;
  /** Sends the message the input holds, then clears it. */
  submit(): void;
}

const [ChatInputProvider, useChatInput] = createFamilyContext<ChatInputState>('ChatInput');

const EMPTY_DOC = { type: 'doc' as const, content: [{ type: 'paragraph' }] };

/**
 * The chat composer: one editable line that turns every registered trigger (an `@mention`, a leading `/command`,
 * any trigger the host adds) into a pill, and hands the host the message as a payload on Enter, where no trigger menu
 * takes it, or Send. Shift+Enter starts a new line. Each pill lives in the document, so `ChatMessageContent` draws a sent message through the same
 * codecs. The trigger menus open over the page wherever the parts are placed.
 */
function ChatInput({
  label,
  triggers,
  placeholder = 'Message...',
  onSubmit,
  onReady,
  className,
  children,
  ...props
}: ChatInputProps): ReactNode {
  const labelId = useId();
  const resolvedTriggers = useMemo(() => triggers ?? defaultComposerTriggers(), [triggers]);
  const tokens = useMemo(() => resolvedTriggers.map((trigger) => trigger.token), [resolvedTriggers]);

  // The engine stays `unknown` here, so no engine type reaches the input's props.
  const [engine, setEngine] = useState<unknown>(null);
  const [editor, setEditor] = useState<IEditor | null>(null);

  const editorRef = useRef<IEditor | null>(null);
  const callbacks = useRef({ onSubmit, onReady });
  callbacks.current = { onSubmit, onReady };
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;
  const buildRef = useRef({ placeholder, triggers: resolvedTriggers });
  buildRef.current = { placeholder, triggers: resolvedTriggers };

  useEffect(() => {
    const built = createDocumentEditor({
      features: [
        composerKit({ placeholder: buildRef.current.placeholder, labelledBy: labelId }),
        ...buildRef.current.triggers.map((trigger) => trigger.feature),
      ],
      topContent: COMPOSER_TOP_CONTENT,
      editable: true,
      nodeViewRenderer: createNodeViewRenderer(),
      element: document.createElement('div'),
      onEngine: (raw) => setEngine(raw),
    });
    editorRef.current = built;
    setEditor(built);
    callbacks.current.onReady?.(built);
    return () => {
      built.destroy();
      editorRef.current = null;
      setEditor(null);
      setEngine(null);
    };
  }, [labelId]);

  const submit = useCallback(() => {
    const current = editorRef.current;
    if (!current) return;
    const payload = docToPayload(current.getJSON(), tokensRef.current);
    // A pill counts as its literal text, so a message of pills alone still sends.
    if (!payload.text.trim()) return;
    callbacks.current.onSubmit(payload);
    current.setContent(EMPTY_DOC);
    current.focus();
  }, []);

  const state = useMemo<ChatInputState>(() => ({ label, labelId, engine, submit }), [label, labelId, engine, submit]);
  return (
    <InputGroup
      data-slot="chat-input"
      className={cn('cn-editor-composer items-center *:data-[slot=chat-input-content]:flex-1', className)}
      {...props}
    >
      <ChatInputProvider value={state}>
        {children ?? (
          <>
            <ChatInputContent />
            <ChatInputActions>
              <ChatInputSend />
            </ChatInputActions>
          </>
        )}
      </ChatInputProvider>
      {editor && <TriggerLayer editor={editor} triggers={tokens} />}
    </InputGroup>
  );
}

/** A content part's props: a `div`'s, less the children the editor draws. */
type ChatInputContentProps = Omit<ComponentProps<'div'>, 'children'>;

/**
 * The editable line, wherever the host places it. Enter sends from here, the one that ends an input method's
 * composition aside, and Shift+Enter is the engine's new line. A trigger's open menu drops Enter while its options
 * load and picks one with it once they have; where none matches, or their source failed, Enter sends.
 */
function ChatInputContent({ className, ref, ...props }: ChatInputContentProps): ReactNode {
  const { label, labelId, engine, submit } = useChatInput('ChatInputContent');
  const [line, setLine] = useState<HTMLDivElement | null>(null);
  const setRefs = useCallback(
    (element: HTMLDivElement | null) => {
      setLine(element);
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );
  // A listener on the line itself, not React's: a root hydrated on `document` runs React's capture handlers before
  // the trigger menus' own, and Enter would send the message under an open menu.
  useEffect(() => {
    if (!line) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Enter' || event.shiftKey || inputMethodTook(event)) return;
      event.preventDefault();
      event.stopPropagation();
      submit();
    };
    line.addEventListener('keydown', onKeyDown, true);
    return () => line.removeEventListener('keydown', onKeyDown, true);
  }, [line, submit]);
  return (
    <div
      data-slot="chat-input-content"
      className={cn(
        'cn-editor-content chat-composer [&_.ProseMirror]:text-foreground min-w-0 [&_.ProseMirror]:min-h-6 [&_.ProseMirror]:py-1 [&_.ProseMirror]:text-sm',
        className,
      )}
      {...props}
      ref={setRefs}
    >
      <label id={labelId} className="sr-only">
        {label}
      </label>
      <EditorContent editor={engine as never} />
    </div>
  );
}

/** The input's actions at the end of the line, such as Send and any control the host adds beside it. */
function ChatInputActions({ className, ...props }: ComponentProps<typeof InputGroupAddon>): ReactNode {
  useChatInput('ChatInputActions');
  return (
    <InputGroupAddon
      data-slot="chat-input-actions"
      align="inline-end"
      className={cn('cn-editor-composer-addon', className)}
      {...props}
    />
  );
}

/** Sends the message the input holds, as Enter does. It is named "Send" and draws an arrow unless told otherwise. */
function ChatInputSend({
  className,
  onClick,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  children,
  ...props
}: ComponentProps<typeof InputGroupButton>): ReactNode {
  const { submit } = useChatInput('ChatInputSend');
  return (
    <ChromeControl
      icon={ArrowUpIcon}
      render={({ children: icon, ...control }) => (
        <InputGroupButton
          data-slot="chat-input-send"
          size="icon-sm"
          aria-label="Send"
          className={className}
          {...props}
          onClick={(event) => {
            onClick?.(event);
            submit();
          }}
          onPointerEnter={(event) => {
            onPointerEnter?.(event);
            control.onPointerEnter(event);
          }}
          onPointerLeave={(event) => {
            onPointerLeave?.(event);
            control.onPointerLeave(event);
          }}
          onFocus={(event) => {
            onFocus?.(event);
            control.onFocus(event);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            control.onBlur(event);
          }}
        >
          {children ?? icon}
        </InputGroupButton>
      )}
    />
  );
}

export { ChatInput, ChatInputActions, ChatInputContent, ChatInputSend };
export type { ChatInputProps };
