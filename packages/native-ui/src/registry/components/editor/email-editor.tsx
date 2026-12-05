import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { View, type ViewProps } from 'react-native';
import type { DOMProps } from 'expo/dom';
import type { BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';
import type { EditorEmailBlock, EditorProfile, ProfileProblem } from '@zeroxsolutions/editor-core/profiles/index';
import type {
  DefaultLayoutProps,
  RenderedEmail,
  RenderEmailInput,
} from '@zeroxsolutions/editor-core/template/email/index';
import type { EditorPresetsPanelMessages } from '@/components/editor/web/editor/document/features/presets/editor-presets-panel-messages';
import type { UploadLimits } from '@/components/editor/web/editor/document/uploads/upload';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { hostProfileWordsOf } from '@/components/editor/web/editor/native/host-words';
import type { ContentRect } from '@/components/editor/web/editor/native/protocol';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import { BracesIcon } from '../../icons/lucide/braces-icon';
import { EyeIcon } from '../../icons/lucide/eye-icon';
import { LinkIcon } from '../../icons/lucide/link-icon';
import { PencilLineIcon } from '../../icons/lucide/pencil-line-icon';
import { useEditorLayout } from '../../hooks/use-editor-layout';
import { rehung } from '../../lib/editor-anchor';
import {
  useEditorBridge,
  type ContentConfig,
  type EditorBridge,
  type EditorContentProps,
  type EditorPanelName,
} from '../../lib/editor-bridge';
import { EDITOR_TOOLBAR_CONTROLS, type EditorToolbarControl } from '../../lib/editor-toolbar-controls';
import { editorWordsOf } from '../../lib/editor-words';
import { createFamilyContext } from '../../lib/family-context';
import { hostUploadWordsOf, useNativeUploads, type NativeUpload } from '../../lib/native-uploads';
import { openLink } from '../../lib/open-link';
import { FieldError } from '../../ui/field';
import { Icon } from '../../ui/icon';
import { Tabs, TabsList, TabsTrigger } from '../../ui/tabs';
import { Text } from '../../ui/text';
import EditorContent from './editor-content';
import { EditorKeyboardDock } from './editor-keyboard-dock';
import { EditorPanels } from './editor-panels';
import { EditorToolbar, EditorToolbarItem, EditorToolbarSeparator, EditorToolbarTrigger } from './editor-toolbar';
import { EmailPreview } from './email-preview';

/**
 * The WebView's own settings: iOS otherwise draws its form bar between the keyboard and the toolbar, and insets
 * the content under the screen's bars itself; the content grows with its document.
 */
const EMAIL_EDITOR_CONTENT_DOM = {
  hideKeyboardAccessoryView: true,
  contentInsetAdjustmentBehavior: 'never',
  matchContents: true,
} as const satisfies DOMProps;

/** How long after the last edit the preview renders again, as the web's preview waits for a pause. */
const EMAIL_EDITOR_SETTLE_MS = 300;

/**
 * The toolbar's items an email offers, of those the content reports, each named in the host's words: its marks, its
 * link, the settings of the block the selection is in, undo and redo, the slash menu and the presets. Its link opens on the
 * selection through the content, which asks for the link panel.
 */
const EMAIL_EDITOR_TOOLBAR: Readonly<
  Record<string, { control: EditorToolbarControl; label(words: ProfileEditorMessages): string }>
> = {
  bold: { control: EDITOR_TOOLBAR_CONTROLS.bold, label: (words) => words.bold },
  italic: { control: EDITOR_TOOLBAR_CONTROLS.italic, label: (words) => words.italic },
  underline: { control: EDITOR_TOOLBAR_CONTROLS.underline, label: (words) => words.underline },
  strike: { control: EDITOR_TOOLBAR_CONTROLS.strike, label: (words) => words.strikethrough },
  link: { control: { icon: LinkIcon, command: 'editEmailLink' }, label: (words) => words.link },
  layout: { control: EDITOR_TOOLBAR_CONTROLS.layout, label: (words) => words.blockSettings },
  undo: { control: EDITOR_TOOLBAR_CONTROLS.undo, label: (words) => words.undo },
  redo: { control: EDITOR_TOOLBAR_CONTROLS.redo, label: (words) => words.redo },
  slash: { control: EDITOR_TOOLBAR_CONTROLS.slash, label: (words) => words.slash },
  presets: { control: EDITOR_TOOLBAR_CONTROLS.presets, label: (words) => words.presets },
};

/** Which of the Edit and Preview tabs is open. */
type EmailEditorTab = 'edit' | 'preview';

/** What a preview's render takes besides the blocks and the variables, which the editor fills itself. */
type EmailEditorPreviewInput<LayoutProps = DefaultLayoutProps> = Omit<
  RenderEmailInput<LayoutProps>,
  'blocks' | 'variables' | 'variableTypes'
>;

/** The host's `createEmailRenderer` instance, which renders on the native side. */
interface EmailEditorRenderer<LayoutProps = DefaultLayoutProps> {
  render(input: RenderEmailInput<LayoutProps>): RenderedEmail;
}

/** The rendered email the preview draws, and the problems the render reported, in the host's words. */
interface EmailEditorRendered {
  html: string;
  subject: string;
  preheader: string;
  problems: string[];
}

/** A panel the toolbar's key opened, hanging from `anchor` in the window. */
interface EmailEditorOpenPanel {
  name: EditorPanelName;
  anchor: ContentRect | null;
}

/** What the content is handed beside its config. */
type EmailEditorContentProps = Omit<EditorContentProps, 'kind' | 'config' | 'ref' | 'dom'>;

/** What the root hands the parts drawn inside it. */
interface EmailEditorState {
  bridge: EditorBridge;
  contentProps: EmailEditorContentProps;
  config: ContentConfig;
  /** The view the content draws in, which the panels measure a request's rect from. */
  contentView: RefObject<View | null>;
  words: ProfileEditorMessages;
  readOnly: boolean;
  sender: string | undefined;
  /** Null without a renderer, and where the preview sits beside the editor. */
  tab: { value: EmailEditorTab; select(value: EmailEditorTab): void } | null;
  /** Whether the preview is drawn: with a renderer, beside the editor or on its tab. */
  previewShown: boolean;
  /** The last render, null until there is one. */
  rendered: EmailEditorRendered | null;
  /** The problems no block holds, in the host's words. */
  unplaced: readonly string[];
  /** Opens the panel a toolbar's key names, hanging from `anchor` in the window, over any the content asked for. */
  openPanel(panel: EditorPanelName, anchor: ContentRect | null): void;
  /** Hangs the open panel `panel` from `anchor`, where its key now stands; does nothing for any other. */
  rehangPanel(panel: EditorPanelName, anchor: ContentRect): void;
}

const [EmailEditorProvider, useEmailEditor] = createFamilyContext<EmailEditorState>('EmailEditor');

const emailEditorBlocksOf = (snapshot: ContentSnapshot): EditorEmailBlock[] | null => snapshot.blocks;

/** The blocks a render takes: a key stands in for the id of a block the host has not saved yet, as on the web. */
function emailEditorRenderBlocksOf(blocks: readonly EditorEmailBlock[]): RenderEmailInput<unknown>['blocks'] {
  return blocks.map(({ lanes, ...block }) => ({
    ...block,
    id: block.id ?? block.key,
    ...(lanes ? { lanes: lanes.map(emailEditorRenderBlocksOf) } : {}),
  }));
}

/** The top-level blocks and each lane's blocks, in document order, by the id a render problem names them by. */
function emailEditorPlacesOf(blocks: readonly EditorEmailBlock[]): string[] {
  return blocks.flatMap((block) => [block.id ?? block.key, ...(block.lanes ?? []).flatMap(emailEditorPlacesOf)]);
}

interface EmailEditorProps<LayoutProps = DefaultLayoutProps> extends Omit<ViewProps, 'children'> {
  /** The profile the email is checked against, its declared variables among it. Read once. */
  profile: EditorProfile;
  /**
   * The blocks the editor shows. A host hands back what `onChange` gave it, and passes a different `value` only to
   * open another email; one that differs from the editor's replaces it, dropping the edits made since.
   */
  value: EditorEmailBlock[];
  /** The editable surface's accessible name. */
  label: string;
  /**
   * The host's words, the rest staying English: the native chrome reads them as given, and the content reads its own
   * strings, its problems and its upload status once, so new words need a new editor, as by a `key`.
   */
  messages?: Partial<ProfileEditorMessages>;
  /** The sender's name the preview's inbox line shows above the subject. */
  sender?: string;
  /** Shows the email and its problems with no way to change it: no typing, no toolbar and no panel. */
  readOnly?: boolean;
  /** The ids of the blocks the author may not remove. */
  required?: readonly string[];
  /** `locked` lets the author edit text and variables only; nothing is inserted, removed or restyled. */
  structure?: 'free' | 'locked';
  /**
   * Ready-made groups of blocks, from `emailPreset`, offered in the slash menu and the presets panel where the profile
   * allows every kind one holds; never in locked structure. A preset's icon stays behind: the panel draws the
   * library's by its id, and one icon for every other. Read once.
   */
  presets?: readonly BlockPreset[];
  /**
   * The host's words for the presets panel the editor opens: its search, what it says while it lists none, and why a
   * preset does not go at the caret. The web's host passes them to the panel it places; here the editor places it.
   */
  presetsPanelMessages?: Partial<EditorPresetsPanelMessages>;
  /**
   * Stores a file the author chose or pasted and answers the web address it is read from: the native stand-in for
   * the web's `upload`. The file is the app's: a picked one at the picker's `uri`, a pasted one written to the app's
   * cache first. Whether it is given, and `uploadLimits`, are read once.
   */
  upload?: NativeUpload;
  /** The image types an upload takes, within `image/*`, and the largest file, in bytes. */
  uploadLimits?: UploadLimits;
  /** The host's `createEmailRenderer`, which renders the preview on the native side; no preview without it. */
  renderer?: EmailEditorRenderer<LayoutProps>;
  /** The subject, locale and layout the preview renders in, needed with a renderer. */
  previewInput?: EmailEditorPreviewInput<LayoutProps>;
  /** Called with the blocks as an edit changes them, at most once a frame; a value the host loaded is not reported. */
  onChange?(blocks: EditorEmailBlock[]): void;
  /** Called as the focus leaves the content; when to save is the host's. */
  onBlur?(): void;
  /** Called with the problems the content reports, on its first report and whenever the list changes. */
  onValidate?(problems: ProfileProblem[]): void;
  /**
   * The parts a host places among its own markup: `EmailEditorToolbar`, `EmailEditorTabs`, `EmailEditorContent`,
   * `EmailEditorPreview` and `EmailEditorFooter`. Given none, the editor draws the tabs over the content where the
   * preview does not fit beside it, the content, the toolbar (under the content while it has no focus, and on the
   * keyboard in an `EditorKeyboardDock` while it has), the footer, and the preview beside the content on a tablet in
   * landscape or on its tab. Either way it opens every panel the content and the toolbar ask for.
   */
  children?: ReactNode;
}

/**
 * The email profile's editor: the web email editor drawn in a DOM component, with a native toolbar, panels, footer
 * and preview around it. The preview is rendered on the native side by the host's renderer, from the blocks the
 * content reports, after a pause in the typing. Its parts read the editor from it wherever the host places them,
 * such as the toolbar in a screen header. `value` loads whenever it is not a value the editor reported, so a host
 * hands back what `onChange` gave it without moving the caret.
 *
 * Ruling (C1 I1 narrowing): of the web's props it omits `blocks` and `features`, which are the app's own, from
 * `content-features.ts`; `renderBlockAdornment`, whose
 * nodes would be drawn inside it; `onReady`, whose `IEditor` does not cross; and `chrome`, `onChromeRequest` and
 * `onChromeSource`, which this root answers itself. `upload` takes the app's file. `className` is the root view's.
 */
function EmailEditor<LayoutProps = DefaultLayoutProps>({
  profile,
  value,
  label,
  messages,
  sender,
  readOnly = false,
  required,
  structure,
  presets,
  presetsPanelMessages,
  upload,
  uploadLimits,
  renderer,
  previewInput,
  onChange,
  onBlur,
  onValidate,
  children,
  ...props
}: EmailEditorProps<LayoutProps>): ReactNode {
  const bridge = useEditorBridge({ value, snapshotValue: emailEditorBlocksOf });
  const callbacks = useRef({ onChange, onBlur, onValidate });
  callbacks.current = { onChange, onBlur, onValidate };
  const words = editorWordsOf(messages);
  const [built] = useState(() => {
    const uploads = upload === undefined ? undefined : (uploadLimits ?? {});
    return {
      profile,
      uploads,
      // A preset's icon is a component, which does not cross; the presets panel draws the library's by id.
      presets: presets?.map((preset) => ({ ...preset, icon: null })),
      messages: hostProfileWordsOf(
        words,
        uploads === undefined ? undefined : hostUploadWordsOf(words.uploads, uploads),
      ),
    };
  });
  const config: ContentConfig = {
    profile: built.profile,
    label,
    readOnly,
    required: required === undefined ? undefined : [...required],
    structure,
    presets: built.presets,
    uploads: built.uploads,
    messages: built.messages,
  };
  const uploadProps = useNativeUploads(bridge, upload, built.uploads);
  const contentView = useRef<View>(null);
  const [panel, setPanel] = useState<EmailEditorOpenPanel | null>(null);
  const [tab, setTab] = useState<EmailEditorTab>('edit');
  const { sideBySide } = useEditorLayout();

  // The blocks the content last reported or loaded, and a host's value it is loading, whose report is no edit.
  const reported = useRef<string | null>(null);
  const loading = useRef<string | null>(null);
  const echoOf = bridge.contentProps.echoOf;
  useEffect(() => {
    const loaded = JSON.stringify(value);
    if (echoOf === null && loaded !== reported.current) loading.current = loaded;
  }, [value, echoOf]);
  const focused = useRef(false);
  const validated = useRef<string | null>(null);

  const contentProps: EmailEditorContentProps = {
    ...bridge.contentProps,
    ...uploadProps,
    onSnapshot: (snapshot) => {
      bridge.contentProps.onSnapshot(snapshot);
      const problems = JSON.stringify(snapshot.problems);
      if (validated.current !== problems) {
        validated.current = problems;
        callbacks.current.onValidate?.([...snapshot.problems]);
      }
      if (focused.current && !snapshot.focused) callbacks.current.onBlur?.();
      focused.current = snapshot.focused;
      const { blocks } = snapshot;
      if (blocks === null) return;
      const json = JSON.stringify(blocks);
      if (json === reported.current) return;
      const first = reported.current === null;
      reported.current = json;
      if (first || json === loading.current) {
        loading.current = null;
        return;
      }
      callbacks.current.onChange?.(blocks);
    },
  };

  // The preview renders on the native side, from the blocks the content last reported, once the typing pauses.
  const blocks = bridge.snapshot?.blocks ?? null;
  const blocksJson = blocks === null ? null : JSON.stringify(blocks);
  const [rendered, setRendered] = useState<EmailEditorRendered | null>(null);
  const render = useRef({ renderer, previewInput, words });
  render.current = { renderer, previewInput, words };
  useEffect(() => {
    if (blocksJson === null || renderer === undefined) return;
    const timer = setTimeout(() => {
      const current = render.current;
      if (current.renderer === undefined || current.previewInput === undefined) return;
      const read = JSON.parse(blocksJson) as EditorEmailBlock[];
      const variables = Object.fromEntries(
        built.profile.variables.flatMap(({ name, sampleValue }) =>
          sampleValue === undefined ? [] : [[name, sampleValue]],
        ),
      );
      const variableTypes = Object.fromEntries(built.profile.variables.map(({ name, type }) => [name, type]));
      let output: RenderedEmail;
      try {
        output = current.renderer.render({
          ...current.previewInput,
          blocks: emailEditorRenderBlocksOf(read),
          variables,
          variableTypes,
        } as RenderEmailInput<LayoutProps>);
      } catch {
        // Thrown from a timer, the error would end the app in a release build; the last preview stays drawn.
        setRendered((last) => ({
          html: last?.html ?? '',
          subject: last?.subject ?? '',
          preheader: last?.preheader ?? '',
          problems: [current.words.previewFailed],
        }));
        return;
      }
      const places = new Map(emailEditorPlacesOf(read).map((id, index) => [id, index + 1]));
      setRendered({
        html: output.html,
        subject: output.subject,
        preheader: output.preheader,
        problems: output.problems.map((problem) =>
          current.words.renderProblem(problem, problem.blockId === null ? undefined : places.get(problem.blockId)),
        ),
      });
    }, EMAIL_EDITOR_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [blocksJson, renderer, built]);

  const tabbed = renderer !== undefined && !sideBySide;
  const state: EmailEditorState = {
    bridge,
    contentProps,
    config,
    contentView,
    words,
    readOnly,
    sender,
    tab: tabbed ? { value: tab, select: setTab } : null,
    previewShown: renderer !== undefined && (!tabbed || tab === 'preview'),
    rendered,
    unplaced: (bridge.snapshot?.problems ?? []).filter((problem) => problem.block === null).map(words.problem),
    openPanel: (name, anchor) => {
      bridge.dismissRequest();
      setPanel({ name, anchor });
    },
    rehangPanel: (name, anchor) => setPanel((open) => rehung(open, name, anchor)),
  };
  const editing = !tabbed || tab === 'edit';
  return (
    <View {...props}>
      <EmailEditorProvider value={state}>
        {children ?? (
          <>
            <EmailEditorTabs />
            <View className="flex-row items-start">
              <View className="grow basis-1/2">
                <EmailEditorContent />
                {editing &&
                  (bridge.snapshot?.focused ? (
                    <EditorKeyboardDock>
                      <EmailEditorProvider value={state}>
                        <EmailEditorToolbar />
                      </EmailEditorProvider>
                    </EditorKeyboardDock>
                  ) : (
                    <EmailEditorToolbar />
                  ))}
                {tabbed && <EmailEditorPreview />}
                <EmailEditorFooter />
              </View>
              {!tabbed && <EmailEditorPreview className="basis-1/2" />}
            </View>
          </>
        )}
      </EmailEditorProvider>
      {!readOnly && (
        <EditorPanels
          bridge={bridge}
          messages={messages}
          open={panel?.name ?? null}
          anchor={panel?.anchor ?? null}
          onOpenChange={(name) => setPanel(name === null ? null : { name, anchor: null })}
          contentView={contentView}
          uploadLimits={built.uploads}
          presetsMessages={presetsPanelMessages}
        />
      )}
    </View>
  );
}

/**
 * The email itself, the web email editor's document drawn in a WebView, named by the root's `label`. It stays drawn
 * behind the Preview tab, hidden, so the editor keeps its document, selection and history.
 */
function EmailEditorContent(): ReactNode {
  const { bridge, contentProps, config, contentView, tab } = useEmailEditor('EmailEditorContent');
  // Android drops a view that only lays out its children, and a dropped view cannot be measured.
  return (
    <View ref={contentView} collapsable={false} className={tab?.value === 'preview' ? 'hidden' : undefined}>
      <EditorContent
        kind="email"
        ref={bridge.contentRef}
        {...contentProps}
        config={config}
        onOpenLink={openLink}
        dom={EMAIL_EDITOR_CONTENT_DOM}
      />
    </View>
  );
}

type EmailEditorToolbarProps = Omit<ViewProps, 'children'>;

/**
 * The editor's toolbar, wherever the host places it: `EditorToolbar` drawing the email's items the content reports,
 * in its order and the root's words, then the key that opens the variable menu. It draws nothing until the content sends its
 * first snapshot, while the editor is read-only, or on the Preview tab.
 *
 * Ruling (C1 I1 narrowing): it takes none of the web's `items`, `end` and children, whose commands are the web
 * editor's and cannot run here, nor its `messages`: the toolbar is named in the root's words.
 */
function EmailEditorToolbar(props: EmailEditorToolbarProps): ReactNode {
  const { bridge, readOnly, words, tab, openPanel, rehangPanel } = useEmailEditor('EmailEditorToolbar');
  if (bridge.snapshot === null || readOnly || tab?.value === 'preview') return null;
  const controls: ReactNode[] = [];
  // A group opens after a rule only once a control is drawn before it and one of its own is drawn.
  let opensGroup = false;
  for (const item of bridge.snapshot.toolbarItems) {
    opensGroup ||= item.separatorBefore === true;
    const entry = EMAIL_EDITOR_TOOLBAR[item.id];
    if (entry === undefined) continue;
    const { control } = entry;
    const label = entry.label(words);
    const icon = <Icon as={control.icon} />;
    controls.push(
      <Fragment key={item.id}>
        {opensGroup && controls.length > 0 && <EditorToolbarSeparator />}
        {'panel' in control ? (
          <EmailEditorToolbarTrigger
            label={label}
            disabled={!item.can}
            panel={control.panel}
            onOpen={openPanel}
            onRehang={rehangPanel}
          >
            {icon}
          </EmailEditorToolbarTrigger>
        ) : (
          <EditorToolbarItem item={{ ...item, label }} onPress={() => bridge.run(control.command, control.args)}>
            {icon}
          </EditorToolbarItem>
        )}
      </Fragment>,
    );
    opensGroup = false;
  }
  return (
    <EditorToolbar label={words.formatting} {...props}>
      {controls}
      <EditorToolbarSeparator />
      <EmailEditorToolbarTrigger
        label={words.variable}
        disabled={false}
        panel="variable"
        onOpen={openPanel}
        onRehang={rehangPanel}
      >
        <Icon as={BracesIcon} />
      </EmailEditorToolbarTrigger>
    </EditorToolbar>
  );
}

interface EmailEditorToolbarTriggerProps {
  label: string;
  disabled: boolean;
  /** The panel it opens. */
  panel: EditorPanelName;
  onOpen(panel: EditorPanelName, anchor: ContentRect | null): void;
  /** Hangs `panel`, where it is open, from the key once the key is laid out again. */
  onRehang(panel: EditorPanelName, anchor: ContentRect): void;
  children: ReactNode;
}

/** A key of the toolbar that opens `panel`, hanging from the key itself on a tablet. */
function EmailEditorToolbarTrigger({
  label,
  disabled,
  panel,
  onOpen,
  onRehang,
  children,
}: EmailEditorToolbarTriggerProps) {
  const key = useRef<View>(null);
  const press = () => {
    const measured = key.current;
    if (measured === null) {
      onOpen(panel, null);
      return;
    }
    measured.measureInWindow((x, y, width, height) => onOpen(panel, { x, y, width, height }));
  };
  const laidOut = () => key.current?.measureInWindow((x, y, width, height) => onRehang(panel, { x, y, width, height }));
  return (
    <EditorToolbarTrigger ref={key} label={label} disabled={disabled} onPress={press} onLayout={laidOut}>
      {children}
    </EditorToolbarTrigger>
  );
}

type EmailEditorTabsProps = Omit<ViewProps, 'children'>;

/**
 * The Edit and Preview tabs, wherever the host places them: the open one shows `EmailEditorContent` or
 * `EmailEditorPreview` and hides the other. They draw nothing without a renderer, or where the preview sits beside
 * the editor, on a tablet in landscape.
 */
function EmailEditorTabs(props: EmailEditorTabsProps): ReactNode {
  const { tab, words } = useEmailEditor('EmailEditorTabs');
  if (tab === null) return null;
  return (
    <Tabs value={tab.value} onValueChange={(next) => tab.select(next === 'preview' ? 'preview' : 'edit')} {...props}>
      <TabsList>
        <TabsTrigger value="edit" aria-label={words.editTab}>
          <Icon as={PencilLineIcon} />
          <Text>{words.editTab}</Text>
        </TabsTrigger>
        <TabsTrigger value="preview" aria-label={words.previewTab}>
          <Icon as={EyeIcon} />
          <Text>{words.previewTab}</Text>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

/**
 * The rendered email, wherever the host places it: beside the editor on a tablet in landscape, else on the Preview
 * tab. It draws nothing without a renderer, before the first render, or on the Edit tab.
 */
function EmailEditorPreview(props: Omit<ViewProps, 'children'>): ReactNode {
  const { previewShown, rendered, sender, words } = useEmailEditor('EmailEditorPreview');
  if (!previewShown || rendered === null) return null;
  return (
    <EmailPreview
      html={rendered.html}
      subject={rendered.subject}
      preheader={rendered.preheader}
      sender={sender}
      messages={words}
      {...props}
    />
  );
}

/**
 * The problems no block holds and the renderer's, listed wherever the host places them. It draws nothing while there
 * are none.
 */
function EmailEditorFooter(props: Omit<ViewProps, 'children'>): ReactNode {
  const { unplaced, rendered } = useEmailEditor('EmailEditorFooter');
  const problems = [...unplaced, ...(rendered?.problems ?? [])];
  if (problems.length === 0) return null;
  return (
    <View {...props}>
      <FieldError errors={problems.map((message) => ({ message }))} />
    </View>
  );
}

export { EmailEditor, EmailEditorContent, EmailEditorFooter, EmailEditorPreview, EmailEditorTabs, EmailEditorToolbar };
export type {
  EmailEditorPreviewInput,
  EmailEditorProps,
  EmailEditorRenderer,
  EmailEditorTabsProps,
  EmailEditorToolbarProps,
};
