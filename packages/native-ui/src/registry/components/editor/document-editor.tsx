import { Fragment, useRef, useState, type ReactNode, type RefObject } from 'react';
import { View, type ViewProps } from 'react-native';
import type { DOMProps } from 'expo/dom';
import type { Delta, DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { EditorPresetsPanelMessages } from '@/components/editor/web/editor/document/features/presets/editor-presets-panel-messages';
import type { UploadLimits } from '@/components/editor/web/editor/document/uploads/upload';
import type { ContentRect, JSONValue } from '@/components/editor/web/editor/native/protocol';
import { DEFAULT_TOOLBAR_WORDS } from '@/components/editor/web/editor/native/toolbar-words';
import { useEditorLayout } from '../../hooks/use-editor-layout';
import {
  useEditorBridge,
  type ContentConfig,
  type EditorBridge,
  type EditorContentBridgeProps,
  type EditorContentProps,
  type EditorPanelName,
  type StandardFeatureName,
} from '../../lib/editor-bridge';
import { rehung } from '../../lib/editor-anchor';
import { createFamilyContext } from '../../lib/family-context';
import { openLink } from '../../lib/open-link';
import { EDITOR_TOOLBAR_CONTROLS } from '../../lib/editor-toolbar-controls';
import { useNativeUploads, type NativeUpload } from '../../lib/native-uploads';
import { Icon } from '../../ui/icon';
import EditorContent from './editor-content';
import { EditorKeyboardDock } from './editor-keyboard-dock';
import { EditorPanels } from './editor-panels';
import { EditorPresetsPanel } from './editor-presets-panel';
import { EditorToolbar, EditorToolbarItem, EditorToolbarSeparator, EditorToolbarTrigger } from './editor-toolbar';

/**
 * The WebView's own settings: iOS otherwise draws its form bar between the keyboard and the toolbar, and insets
 * the content under the screen's bars itself; the content grows with its document.
 */
const CONTENT_DOM = {
  hideKeyboardAccessoryView: true,
  contentInsetAdjustmentBehavior: 'never',
  matchContents: true,
} as const satisfies DOMProps;

/** What `onReady` hands the host. */
interface DocumentEditorHandle {
  /** Runs an editor-core command, such as `run('toggleMark', { name: 'bold' })`; dropped before the content is ready. */
  run(name: string, args?: JSONValue): void;
  /** Whether the `CHROME_COMMANDS` entry `key`, such as `toggleMark:bold`, can run at the caret. */
  can(key: string): boolean;
  /** The document as the content last reported it; null before its first snapshot. */
  getJSON(): DocJSON | null;
}

/** What the content is handed beside its value: the bridge's props and the upload calls the root answers. */
type DocumentEditorContentProps = EditorContentBridgeProps &
  Pick<EditorContentProps, 'onUploadBegin' | 'onUploadCancel'>;

/** What the root hands the parts drawn inside it. */
interface DocumentEditorState {
  bridge: EditorBridge;
  contentProps: DocumentEditorContentProps;
  config: ContentConfig;
  /** The view the content draws in, which the panels measure a request's rect from. */
  contentView: RefObject<View | null>;
  /** Opens the panel a toolbar's key names, hanging from `anchor` in the window, over any the content asked for. */
  openPanel(panel: EditorPanelName, anchor: ContentRect | null): void;
  /** Hangs the open panel `panel` from `anchor`, where its key now stands; does nothing for any other. */
  rehangPanel(panel: EditorPanelName, anchor: ContentRect): void;
  /** The panel a toolbar's key opened, and where it hangs; null with none open. */
  panel: DocumentEditorOpenPanel | null;
  /** Closes the panel a toolbar's key opened. */
  closePanel(): void;
}

/** A panel a toolbar's key opened, hanging from `anchor` in the window. */
interface DocumentEditorOpenPanel {
  name: EditorPanelName;
  anchor: ContentRect | null;
}

/**
 * Whether the root draws each panel itself: every one but the slash menu and the block menu, which are the
 * `DocumentEditorSlashMenu` and `DocumentEditorBlockMenu` parts', so a host that places its own parts decides whether
 * they are offered.
 */
const DOCUMENT_EDITOR_ROOT_DRAWS: Readonly<Record<EditorPanelName, boolean>> = {
  slash: false,
  'block-menu': false,
  'block-type': true,
  align: true,
  color: true,
  link: true,
  layout: true,
  upload: true,
  address: true,
  variable: true,
  presets: true,
};

const DOCUMENT_EDITOR_ROOT_PANELS = (Object.keys(DOCUMENT_EDITOR_ROOT_DRAWS) as EditorPanelName[]).filter(
  (name) => DOCUMENT_EDITOR_ROOT_DRAWS[name],
);

/** The panels the root draws as panels while what the web shows beside the editor fits beside it. */
const DOCUMENT_EDITOR_ROOT_PANELS_BESIDE = DOCUMENT_EDITOR_ROOT_PANELS.filter((name) => name !== 'presets');

/** The panel `DocumentEditorSlashMenu` draws. */
const DOCUMENT_EDITOR_SLASH_PANELS: readonly EditorPanelName[] = ['slash'];

/** The panel `DocumentEditorBlockMenu` draws. */
const DOCUMENT_EDITOR_BLOCK_MENU_PANELS: readonly EditorPanelName[] = ['block-menu'];

const [DocumentEditorProvider, useDocumentEditor] = createFamilyContext<DocumentEditorState>('DocumentEditor');

interface DocumentEditorProps extends Omit<ViewProps, 'children'> {
  /** The standard features the document holds, by name, before the app's own from `content-features.ts`. Read once. */
  features?: StandardFeatureName[];
  /** The document the editor opens with, read once. */
  content?: DocJSON;
  /** Whether typing changes the document. Default: true. */
  editable?: boolean;
  /** Called once, with the content's first snapshot, once the web editor is built. */
  onReady?(editor: DocumentEditorHandle): void;
  /** Called with each step-sized delta as the document changes; the deltas of one frame arrive together. */
  onChange?(delta: Delta): void;
  /** The block menu's accessible name, in the host's words. Default: `Block actions`. */
  blockMenuLabel?: string;
  /** The accessible name of the grip beside a block. Default: `Block handle`. */
  gripLabel?: string;
  /** The editable surface's accessible name, as a field's label names it. Unnamed when absent. */
  label?: string;
  /**
   * Stores a file the author chose or pasted and answers the web address it is read from: the native stand-in for
   * the web's `upload` option of the image, file and media features, whose blocks upload once it is given. The file
   * is the app's: a picked one at the picker's `uri`, a pasted one written to the app's cache first. Read once.
   */
  upload?: NativeUpload;
  /** The web's `accept` and `maxBytes` options of those features, `{ accept, maxBytes }`. Read once. */
  uploadLimits?: UploadLimits;
  /**
   * The host's words for the presets panel the editor opens, as the web's host passes them to the `EditorPresetsPanel`
   * it places: its title, search, what it says while it lists none, and why a preset does not go at the caret.
   */
  presetsPanelMessages?: Partial<EditorPresetsPanelMessages>;
  /**
   * The parts a host places: `DocumentEditorContent`, `DocumentEditorToolbar`, `DocumentEditorSlashMenu` and
   * `DocumentEditorBlockMenu`, among its own markup. Given none, the editor draws its content, then its toolbar: under
   * the content while the content has no focus, and on the keyboard in an `EditorKeyboardDock` while it has, and its
   * slash and block menus. Either way it opens the other panels its toolbar's keys and its content ask for. The
   * presets panel opens beside them, on the right, where the window fits it there: on a tablet in landscape.
   */
  children?: ReactNode;
}

/**
 * The Document Editor: the web editor drawn in a DOM component, whose bridge the root holds for its parts. As on
 * the web, `content` is read once and the host follows the document through `onChange` and `getJSON`. Given no
 * children, its root is shorter by the toolbar's height while the content has the focus, as the toolbar then rides
 * on the keyboard in the app's PortalHost, so what the host draws below the editor moves as the focus comes and
 * goes; a host that wants nothing to move places `DocumentEditorToolbar` itself.
 */
function DocumentEditor({
  features,
  content,
  editable,
  onReady,
  onChange,
  blockMenuLabel,
  gripLabel,
  label,
  upload,
  uploadLimits,
  presetsPanelMessages,
  children,
  ...props
}: DocumentEditorProps): ReactNode {
  const bridge = useEditorBridge({ initial: content });
  const callbacks = useRef({ onReady, onChange });
  callbacks.current = { onReady, onChange };
  const last = useRef<ContentSnapshot | null>(null);
  const readied = useRef(false);
  // The web builds its features once too; the rest the content applies as they change.
  const [builtFeatures] = useState(features);
  const [builtUploads] = useState(upload === undefined ? undefined : (uploadLimits ?? {}));
  const config: ContentConfig = {
    features: builtFeatures,
    editable,
    blockMenuLabel,
    gripLabel,
    label,
    uploads: builtUploads,
  };
  const uploadProps = useNativeUploads(bridge, upload, builtUploads);
  const contentView = useRef<View>(null);
  const [panel, setPanel] = useState<DocumentEditorOpenPanel | null>(null);
  const { sideBySide } = useEditorLayout();
  const openPanel = (name: EditorPanelName, anchor: ContentRect | null) => {
    bridge.dismissRequest();
    // The presets beside the editor stay open after a tap, as the web's do, so their key closes them too.
    setPanel((open) => (sideBySide && name === 'presets' && open?.name === 'presets' ? null : { name, anchor }));
  };

  const contentProps: DocumentEditorContentProps = {
    ...bridge.contentProps,
    ...uploadProps,
    onSnapshot: (snapshot) => {
      last.current = snapshot;
      bridge.contentProps.onSnapshot(snapshot);
      // The content's bridge sends its first snapshot as it starts, once the web editor is built.
      if (!readied.current) {
        readied.current = true;
        callbacks.current.onReady?.({
          run: bridge.run,
          can: (key) => last.current?.can[key] ?? false,
          getJSON: () => last.current?.doc ?? null,
        });
      }
      for (const delta of snapshot.deltas) callbacks.current.onChange?.(delta);
    },
  };

  const state: DocumentEditorState = {
    bridge,
    contentProps,
    config,
    contentView,
    openPanel,
    rehangPanel: (name, anchor) => setPanel((open) => rehung(open, name, anchor)),
    panel,
    closePanel: () => setPanel(null),
  };
  // The row stays drawn with or without the presets, since a new parent would load the content's page again.
  return (
    <View {...props}>
      <View className="flex-row items-start">
        <View className="grow basis-2/3">
          <DocumentEditorProvider value={state}>
            {children ?? (
              <>
                <DocumentEditorContent />
                {bridge.snapshot?.focused ? (
                  <EditorKeyboardDock>
                    <DocumentEditorProvider value={state}>
                      <DocumentEditorToolbar />
                    </DocumentEditorProvider>
                  </EditorKeyboardDock>
                ) : (
                  <DocumentEditorToolbar />
                )}
                <DocumentEditorSlashMenu />
                <DocumentEditorBlockMenu />
              </>
            )}
          </DocumentEditorProvider>
        </View>
        {sideBySide && panel?.name === 'presets' && (
          <EditorPresetsPanel
            className="basis-1/3"
            bridge={bridge}
            messages={presetsPanelMessages}
            onDone={() => bridge.run('focus')}
          />
        )}
      </View>
      <EditorPanels
        bridge={bridge}
        open={panel?.name ?? null}
        anchor={panel?.anchor ?? null}
        onOpenChange={(name) => setPanel(name === null ? null : { name, anchor: null })}
        contentView={contentView}
        panels={sideBySide ? DOCUMENT_EDITOR_ROOT_PANELS_BESIDE : DOCUMENT_EDITOR_ROOT_PANELS}
        uploadLimits={builtUploads}
        presetsMessages={presetsPanelMessages}
      />
    </View>
  );
}

/** The document itself, the web editor's content drawn in a WebView. */
function DocumentEditorContent(): ReactNode {
  const { bridge, contentProps, config, contentView } = useDocumentEditor('DocumentEditorContent');
  // Android drops a view that only lays out its children, and a dropped view cannot be measured.
  return (
    <View ref={contentView} collapsable={false}>
      <EditorContent
        kind="document"
        ref={bridge.contentRef}
        {...contentProps}
        config={config}
        onOpenLink={openLink}
        dom={CONTENT_DOM}
      />
    </View>
  );
}

interface DocumentEditorToolbarProps extends Omit<ViewProps, 'children'> {
  /** Called with the panel a key of the toolbar opens, such as `slash`, as the editor opens it. */
  onOpen?(panel: EditorPanelName): void;
}

/**
 * The editor's formatting toolbar, wherever the host places it: `EditorToolbar` drawing the items the content
 * reports, in its order and words, each running its command in the content or opening its panel, which `onOpen`
 * hears. It draws nothing until the content sends its first snapshot.
 */
function DocumentEditorToolbar({ onOpen, ...props }: DocumentEditorToolbarProps): ReactNode {
  const { bridge, config } = useDocumentEditor('DocumentEditorToolbar');
  if (bridge.snapshot === null) return null;
  const controls: ReactNode[] = [];
  // A group opens after a rule only once a control is drawn before it and one of its own is drawn.
  let opensGroup = false;
  for (const item of bridge.snapshot.toolbarItems) {
    opensGroup ||= item.separatorBefore === true;
    const control = EDITOR_TOOLBAR_CONTROLS[item.id];
    if (control === undefined) continue;
    const icon = <Icon as={control.icon} />;
    controls.push(
      <Fragment key={item.id}>
        {opensGroup && controls.length > 0 && <EditorToolbarSeparator />}
        {'panel' in control ? (
          <DocumentEditorToolbarTrigger label={item.label} disabled={!item.can} panel={control.panel} onOpen={onOpen}>
            {icon}
          </DocumentEditorToolbarTrigger>
        ) : (
          <EditorToolbarItem item={item} onPress={() => bridge.run(control.command, control.args)}>
            {icon}
          </EditorToolbarItem>
        )}
      </Fragment>,
    );
    opensGroup = false;
  }
  return (
    <EditorToolbar label={DEFAULT_TOOLBAR_WORDS.formatting} disabled={config.editable === false} {...props}>
      {controls}
    </EditorToolbar>
  );
}

interface DocumentEditorToolbarTriggerProps {
  label: string;
  disabled: boolean;
  /** The panel it opens. */
  panel: EditorPanelName;
  onOpen?(panel: EditorPanelName): void;
  children: ReactNode;
}

/**
 * A key of the toolbar that opens `panel`, hanging from the key itself on a tablet: the key is measured in the
 * window as it is pressed, wherever the toolbar is placed.
 */
function DocumentEditorToolbarTrigger({
  label,
  disabled,
  panel,
  onOpen,
  children,
}: DocumentEditorToolbarTriggerProps): ReactNode {
  const { openPanel, rehangPanel } = useDocumentEditor('DocumentEditorToolbar');
  const key = useRef<View>(null);
  const press = () => {
    onOpen?.(panel);
    const measured = key.current;
    if (measured === null) {
      openPanel(panel, null);
      return;
    }
    measured.measureInWindow((x, y, width, height) => openPanel(panel, { x, y, width, height }));
  };
  const laidOut = () =>
    key.current?.measureInWindow((x, y, width, height) => rehangPanel(panel, { x, y, width, height }));
  return (
    <EditorToolbarTrigger ref={key} label={label} disabled={disabled} onPress={press} onLayout={laidOut}>
      {children}
    </EditorToolbarTrigger>
  );
}

interface DocumentEditorSlashMenuProps {
  /** What the menu says when no item matches the query. Default: `No matching blocks`. */
  emptyText?: string;
  /** The list's accessible name. Default: `Blocks`. */
  label?: string;
}

/**
 * The `/` insert menu in this editor: the shared slash menu panel, opened as the content asks for it after a typed
 * `/` or as the toolbar's slash key opens it, offering the features' slash items. A root given no children draws
 * it; a host that places its own parts places it too, or the editor offers no slash menu, as on the web. Of the web's
 * props it takes `emptyText` and `label` only: the content draws the `placeholder` ghost text itself, native cannot
 * run the command of an `items` entry, which the content's own items stand for, and the rest are the web popover's,
 * which the panel does not draw.
 */
function DocumentEditorSlashMenu({ emptyText, label }: DocumentEditorSlashMenuProps): ReactNode {
  const { bridge, panel, closePanel, contentView } = useDocumentEditor('DocumentEditorSlashMenu');
  const opened = panel?.name === 'slash' ? panel : null;
  return (
    <EditorPanels
      bridge={bridge}
      open={opened?.name ?? null}
      anchor={opened?.anchor ?? null}
      onOpenChange={() => {
        if (opened !== null) closePanel();
      }}
      contentView={contentView}
      panels={DOCUMENT_EDITOR_SLASH_PANELS}
      emptyText={emptyText}
      label={label}
    />
  );
}

/**
 * The block actions menu in this editor: the shared block menu panel, opened as the content asks for it after a tap
 * of the grip beside a block, offering the features' block menu items for that block. A root given no children draws
 * it; a host that places its own parts places it too, or a tap of the grip opens nothing, as on the web. It takes none
 * of the web's props: native cannot run the command of an `items` entry, which the content's own items stand for, and
 * the web's other props are its dropdown's, which the panel does not draw. Its list is named by the root's
 * `blockMenuLabel`.
 */
function DocumentEditorBlockMenu(): ReactNode {
  const { bridge, config, contentView } = useDocumentEditor('DocumentEditorBlockMenu');
  return (
    <EditorPanels
      bridge={bridge}
      open={null}
      anchor={null}
      onOpenChange={() => undefined}
      contentView={contentView}
      panels={DOCUMENT_EDITOR_BLOCK_MENU_PANELS}
      label={config.blockMenuLabel}
    />
  );
}

export {
  DocumentEditor,
  DocumentEditorBlockMenu,
  DocumentEditorContent,
  DocumentEditorSlashMenu,
  DocumentEditorToolbar,
};
export type { DocumentEditorHandle, DocumentEditorProps, DocumentEditorSlashMenuProps, DocumentEditorToolbarProps };
