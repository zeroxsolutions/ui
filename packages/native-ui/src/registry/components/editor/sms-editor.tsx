import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { View, type ViewProps } from 'react-native';
import type { DOMProps } from 'expo/dom';
import { measureSmsBody, type EditorProfile, type ProfileProblem } from '@zeroxsolutions/editor-core/profiles/index';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { hostProfileWordsOf } from '@/components/editor/web/editor/native/host-words';
import type { ContentRect } from '@/components/editor/web/editor/native/protocol';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import { BracesIcon } from '../../icons/lucide/braces-icon';
import { rehung } from '../../lib/editor-anchor';
import {
  useEditorBridge,
  type ContentConfig,
  type EditorBridge,
  type EditorContentBridgeProps,
  type EditorPanelName,
} from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { createFamilyContext } from '../../lib/family-context';
import { openLink } from '../../lib/open-link';
import { FieldDescription, FieldError } from '../../ui/field';
import { Icon } from '../../ui/icon';
import EditorContent from './editor-content';
import { EditorKeyboardDock } from './editor-keyboard-dock';
import { EditorPanels } from './editor-panels';
import { EditorToolbar, EditorToolbarTrigger } from './editor-toolbar';

/**
 * The WebView's own settings: iOS otherwise draws its form bar between the keyboard and the toolbar, and insets
 * the content under the screen's bars itself; the content grows with its body.
 */
const SMS_EDITOR_CONTENT_DOM = {
  hideKeyboardAccessoryView: true,
  contentInsetAdjustmentBehavior: 'never',
  matchContents: true,
} as const satisfies DOMProps;

/**
 * The panels the root draws: the slash menu, which offers the declared variables, and the variable menu the content
 * asks for after a typed `{{` or the toolbar's key opens. The web's root draws both menus itself, not its parts.
 */
const SMS_EDITOR_PANELS: readonly EditorPanelName[] = ['slash', 'variable'];

/** A panel the toolbar's key opened, hanging from `anchor` in the window. */
interface SmsEditorOpenPanel {
  name: EditorPanelName;
  anchor: ContentRect | null;
}

/** What the root hands the parts drawn inside it. */
interface SmsEditorState {
  bridge: EditorBridge;
  contentProps: EditorContentBridgeProps;
  config: ContentConfig;
  /** The view the content draws in, which the panels measure a request's rect from. */
  contentView: RefObject<View | null>;
  words: ProfileEditorMessages;
  profile: EditorProfile;
  readOnly: boolean;
  /** The body the meter measures: as the content last reported it, or the host's value before its first report. */
  body: string;
  /** Opens the panel a toolbar's key names, hanging from `anchor` in the window, over any the content asked for. */
  openPanel(panel: EditorPanelName, anchor: ContentRect | null): void;
  /** Hangs the open panel `panel` from `anchor`, where its key now stands; does nothing for any other. */
  rehangPanel(panel: EditorPanelName, anchor: ContentRect): void;
}

const [SmsEditorProvider, useSmsEditor] = createFamilyContext<SmsEditorState>('SmsEditor');

const smsEditorBodyOf = (snapshot: ContentSnapshot): string | null => snapshot.body;

interface SmsEditorProps extends Omit<ViewProps, 'children'> {
  /** The profile the body is checked and measured against, its declared variables among it. Read once. */
  profile: EditorProfile;
  /**
   * The body the editor shows. A host hands back what `onChange` gave it, and passes a different `value` only to
   * open another body; one that differs from the editor's replaces it, dropping the edits made since.
   */
  value: string;
  /** The editable surface's accessible name. */
  label: string;
  /**
   * The host's words, the rest staying English: the native chrome reads them as given, and the content reads its own
   * strings and its problems once, so new words need a new editor, as by a `key`.
   */
  messages?: Partial<ProfileEditorMessages>;
  /** Shows the body and its cost with no way to change it: no typing, no toolbar and no variable menu. */
  readOnly?: boolean;
  /** Called with the body as an edit changes it, at most once a frame; a value the host loaded is not reported. */
  onChange?(body: string): void;
  /** Called as the focus leaves the content; when to save is the host's. */
  onBlur?(): void;
  /** Called with the problems the content reports, on its first report and whenever the list changes. */
  onValidate?(problems: ProfileProblem[]): void;
  /**
   * The parts a host places among its own markup: `SmsEditorToolbar`, `SmsEditorContent`, `SmsEditorFooter` and
   * `SmsEditorMeter`. Given none, the editor draws its content, then its toolbar: under the content while the content
   * has no focus, and on the keyboard in an `EditorKeyboardDock` while it has, then the footer holding the meter.
   * Either way it opens the slash and variable menus the content and the toolbar ask for.
   */
  children?: ReactNode;
}

/**
 * The SMS profile's editor: the web SMS editor drawn in a DOM component, with a native toolbar, variable menus and
 * segment meter around it. Its parts read the editor from it wherever the host places them, such as the toolbar in a
 * screen header. `value` loads whenever it is not a body the editor reported, so a host hands back what `onChange`
 * gave it without moving the caret.
 *
 * Ruling (C1 I1 narrowing): of the web's props it omits `onReady`, whose `IEditor` does not cross the bridge, and
 * `chrome`, `onChromeRequest` and `onChromeSource`, which this root answers itself; `className` is the root view's.
 */
function SmsEditor({
  profile,
  value,
  label,
  messages,
  readOnly = false,
  onChange,
  onBlur,
  onValidate,
  children,
  ...props
}: SmsEditorProps): ReactNode {
  const bridge = useEditorBridge({ value, snapshotValue: smsEditorBodyOf });
  const callbacks = useRef({ onChange, onBlur, onValidate });
  callbacks.current = { onChange, onBlur, onValidate };
  const words = editorWordsOf(messages);
  const [builtProfile] = useState(profile);
  // The content reads its own strings once, as the email's does.
  const [builtMessages] = useState(() => hostProfileWordsOf(words));
  const config: ContentConfig = { profile: builtProfile, label, readOnly, messages: builtMessages };
  const contentView = useRef<View>(null);
  const [panel, setPanel] = useState<SmsEditorOpenPanel | null>(null);

  // The body the content last reported or loaded, and a host's value it is loading, whose report is no edit.
  const reported = useRef<string | null>(null);
  const loading = useRef<string | null>(null);
  const echoOf = bridge.contentProps.echoOf;
  useEffect(() => {
    if (echoOf === null && value !== reported.current) loading.current = value;
  }, [value, echoOf]);
  const focused = useRef(false);
  const validated = useRef<string | null>(null);

  const contentProps: EditorContentBridgeProps = {
    ...bridge.contentProps,
    onSnapshot: (snapshot) => {
      bridge.contentProps.onSnapshot(snapshot);
      const problems = JSON.stringify(snapshot.problems);
      if (validated.current !== problems) {
        validated.current = problems;
        callbacks.current.onValidate?.([...snapshot.problems]);
      }
      if (focused.current && !snapshot.focused) callbacks.current.onBlur?.();
      focused.current = snapshot.focused;
      const { body } = snapshot;
      if (body === null || body === reported.current) return;
      const first = reported.current === null;
      reported.current = body;
      if (first || body === loading.current) {
        loading.current = null;
        return;
      }
      callbacks.current.onChange?.(body);
    },
  };

  const state: SmsEditorState = {
    bridge,
    contentProps,
    config,
    contentView,
    words,
    profile: builtProfile,
    readOnly,
    body: bridge.snapshot?.body ?? value,
    openPanel: (name, anchor) => {
      bridge.dismissRequest();
      setPanel({ name, anchor });
    },
    rehangPanel: (name, anchor) => setPanel((open) => rehung(open, name, anchor)),
  };
  return (
    <View {...props}>
      <SmsEditorProvider value={state}>
        {children ?? (
          <>
            <SmsEditorContent />
            {bridge.snapshot?.focused ? (
              <EditorKeyboardDock>
                <SmsEditorProvider value={state}>
                  <SmsEditorToolbar />
                </SmsEditorProvider>
              </EditorKeyboardDock>
            ) : (
              <SmsEditorToolbar />
            )}
            <SmsEditorFooter>
              <SmsEditorMeter />
            </SmsEditorFooter>
          </>
        )}
      </SmsEditorProvider>
      {!readOnly && (
        <EditorPanels
          bridge={bridge}
          messages={messages}
          open={panel?.name ?? null}
          anchor={panel?.anchor ?? null}
          onOpenChange={(name) => setPanel(name === null ? null : { name, anchor: null })}
          contentView={contentView}
          panels={SMS_EDITOR_PANELS}
          // Both menus list variables, so neither says no block matches.
          emptyText={state.words.noVariables}
        />
      )}
    </View>
  );
}

/** The body itself, the web SMS editor's text drawn in a WebView, named by the root's `label`. */
function SmsEditorContent(): ReactNode {
  const { bridge, contentProps, config, contentView } = useSmsEditor('SmsEditorContent');
  // Android drops a view that only lays out its children, and a dropped view cannot be measured.
  return (
    <View ref={contentView} collapsable={false}>
      <EditorContent
        kind="sms"
        ref={bridge.contentRef}
        {...contentProps}
        config={config}
        onOpenLink={openLink}
        dom={SMS_EDITOR_CONTENT_DOM}
      />
    </View>
  );
}

type SmsEditorToolbarProps = Omit<ViewProps, 'children'>;

/**
 * The editor's toolbar, wherever the host places it: `EditorToolbar` holding the key that opens the variable menu,
 * hanging from the key on a tablet. It draws nothing until the content sends its first snapshot, or while the editor
 * is read-only.
 *
 * Ruling (C1 I1 narrowing): it takes none of the web's `items`, `end` and children, whose commands are the web
 * editor's and cannot run here, nor its `messages`: the toolbar is named in the root's words.
 */
function SmsEditorToolbar(props: SmsEditorToolbarProps): ReactNode {
  const { bridge, readOnly, words, openPanel, rehangPanel } = useSmsEditor('SmsEditorToolbar');
  const key = useRef<View>(null);
  if (bridge.snapshot === null || readOnly) return null;
  const press = () => {
    const measured = key.current;
    if (measured === null) {
      openPanel('variable', null);
      return;
    }
    measured.measureInWindow((x, y, width, height) => openPanel('variable', { x, y, width, height }));
  };
  return (
    <EditorToolbar label={words.formatting} {...props}>
      <EditorToolbarTrigger
        ref={key}
        label={words.variable}
        onPress={press}
        onLayout={() =>
          key.current?.measureInWindow((x, y, width, height) => rehangPanel('variable', { x, y, width, height }))
        }
      >
        <Icon as={BracesIcon} />
      </EditorToolbarTrigger>
    </EditorToolbar>
  );
}

/**
 * What the host draws under the body, such as the meter, as its children. It draws nothing given none. The web's
 * footer also lists the body's problems; this one does not draw them.
 */
function SmsEditorFooter({ children, ...props }: ViewProps): ReactNode {
  useSmsEditor('SmsEditorFooter');
  if (children === undefined) return null;
  return <View {...props}>{children}</View>;
}

/**
 * What the body costs a carrier, wherever the host places it: the units used of a segment's limit in its encoding,
 * and, past the segments the profile allows (1 by default), the message of the `sms-segment-exceeded` problem, both
 * in the root's words. TalkBack hears the count change through a polite live region; VoiceOver is told only as the
 * body goes over, since it announces nothing unasked and an announcement on every keystroke would talk over the
 * typing.
 */
function SmsEditorMeter(props: Omit<ViewProps, 'children'>): ReactNode {
  const { body, profile, words } = useSmsEditor('SmsEditorMeter');
  const { units, limit, encoding, segments } = measureSmsBody(body);
  const maxSegments = profile.maxSegments ?? 1;
  const exceeded = units > limit && segments > maxSegments;
  return (
    <View accessibilityLiveRegion="polite" {...props}>
      <FieldDescription>{words.smsMeter({ units, limit, encoding, segments, maxSegments })}</FieldDescription>
      {exceeded && <FieldError>{words.problem({ kind: 'sms-segment-exceeded', block: null })}</FieldError>}
    </View>
  );
}

export { SmsEditor, SmsEditorContent, SmsEditorFooter, SmsEditorMeter, SmsEditorToolbar };
export type { SmsEditorProps, SmsEditorToolbarProps };
