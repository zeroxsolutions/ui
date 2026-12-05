'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { EyeIcon } from '@/registry/bases/base-ui/icons/lucide/eye-icon';
import { PencilLineIcon } from '@/registry/bases/base-ui/icons/lucide/pencil-line-icon';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/bases/base-ui/ui/tabs';
import { EditorTooltipProvider } from '../../document/ui/editor-tooltip';
import {
  Decoration,
  DecorationSet,
  Extension,
  Plugin,
  PluginKey,
  Selection,
  type ProseMirrorNode,
} from '@zeroxsolutions/editor-core/document/advanced';
import {
  EditorError,
  type DocJSON,
  type EditorFeature,
  type IEditor,
} from '@zeroxsolutions/editor-core/document/core/index';
import type { Block, BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';
import { createCodecRegistry } from '@zeroxsolutions/editor-core/document/serialize/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';
import {
  docProblems,
  fromEmailBlocks,
  toEmailBlocks,
  validate,
  type EditorEmailBlock,
  type EditorProfile,
  type ProfileProblem,
} from '@zeroxsolutions/editor-core/profiles/index';
import {
  sameBlockContent,
  type EmailBlockDefinition,
  type RenderedEmail,
  type DefaultLayoutProps,
  type RenderEmailInput,
} from '@zeroxsolutions/editor-core/template/email/index';
import { TriggerLayer } from '../../composer/triggers/trigger-layer';
import { presetsFeature } from '../../document/features/presets/presets-feature';
import { DocumentEditor } from '../../document/react/document-editor';
import { ChromeHostProvider, useChromeHost } from '../../native/chrome-host';
import { dismissBlockMenuRequest } from '../../native/snapshot/block-menu';
import { announceProblems } from '../../native/snapshot/problems';
import type { ChromeSource } from '../../native/chrome-source';
import type { ChromeRequest, EditorChrome, JSONValue } from '../../native/protocol';
import { useSlashRequests } from '../../native/use-slash-requests';
import { useVariableRequests } from '../../native/use-variable-requests';
import { BubbleMenu } from '../../document/ui/bubble-menu';
import { ChromeControl } from '../../document/ui/chrome-control';
import { EditorToolbar, type EditorToolbarProps } from '../../document/ui/editor-toolbar';
import { renderToReact } from '../../document/serialize/render-to-react';
import { documentContentVariants } from '../../document/react/document-content';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { SlashMenu } from '../../document/ui/slash-menu';
import { profileMessages, type ProfileEditorMessages } from '../messages';
import { ProblemMarker } from '../problem-marker';
import { caretNode, nextMarker, useFocusLeave } from '../problem-navigation';
import { refreshVariables, variableFeature } from '../variables/variable';
import { VariableMenu } from '../variables/variable-menu';
import { emailBlockFeature } from './email-block';
import { emailKit, emailUi, type EmailUi } from './email-kit';
import { emailPresetFits } from './email-presets';
import { UNLINK_ITEM_ID } from './marks';
import { carriesKey, contextOf, onEmailLinkRequest } from './kit-context';
import { EmailLinkPopover, emailLinkTargetRect } from './email-link-popover';
import { EmailPreview } from './email-preview';
import { storedUploadOf, type HostEditorUpload, type UploadLimits } from '../../document/uploads/upload';
import { problemDecorations, problemMarks, type ProblemMark } from './problem-decorations';

/** How long after an edit the problems are read again, at most, and how long after the last edit the preview is. */
const SETTLE_MS = 300;

/** What a preview's render takes besides the blocks and the variables, which the editor fills itself. */
type EmailEditorPreviewInput<LayoutProps = DefaultLayoutProps> = Omit<
  RenderEmailInput<LayoutProps>,
  'blocks' | 'variables' | 'variableTypes'
>;

/** The host's `createEmailRenderer` instance. */
interface EmailEditorRenderer<LayoutProps = DefaultLayoutProps> {
  render(input: RenderEmailInput<LayoutProps>): RenderedEmail;
}

/** The preview is drawn only with a renderer, and a renderer needs the subject, locale and layout it renders in. */
type EmailEditorRendererProps<LayoutProps = DefaultLayoutProps> =
  | { renderer?: undefined; previewInput?: undefined }
  | { renderer: EmailEditorRenderer<LayoutProps>; previewInput: EmailEditorPreviewInput<LayoutProps> };

/**
 * `value` is the document the editor shows. A host hands back what `onChange` gave it, calls `assignBlockIds`
 * after a save, and passes a different `value` only to open another document, or remounts the editor with a
 * `key`. A value whose content differs from the editor's replaces it, so a refetched copy fed back mid-edit
 * drops the edits made since.
 */
type EmailEditorProps<LayoutProps = DefaultLayoutProps> = EmailEditorBaseProps & EmailEditorRendererProps<LayoutProps>;

interface EmailEditorBaseProps {
  profile: EditorProfile;
  value: EditorEmailBlock[];
  /** The editable surface's accessible name. */
  label: string;
  /**
   * The host's words for any string the editor draws; the rest stay English. Build it once per locale: a new
   * object rebuilds the toolbar's and menus' items. A problem keeps the words it was marked with until the
   * problems are read again, after the next edit.
   */
  messages?: Partial<ProfileEditorMessages>;
  /** The sender's name the preview's inbox line shows above the subject. */
  sender?: string;
  /** Shows the document and its problems with no way to change it: no typing, toolbar or block menu. */
  readOnly?: boolean;
  /**
   * The product's own blocks, from `defineEmailBlock` or `defineBlock` with an email side: each is offered,
   * edited and exported. The profile names them too, through `emailProfile({ blocks })`, so the server's
   * `validate` reads them as the editor does. Read once: a change needs a remount.
   *
   * @throws {EditorError} `editor.profile.block_not_in_profile` for a block whose type the profile lacks, which
   * a block with no email side always is
   */
  blocks?: readonly (EmailBlockDefinition | Block)[];
  /**
   * Features of the host's own, each block in them with an email codec; a block from `defineEmailBlock` goes in
   * `blocks`. Read once: a change needs a remount.
   */
  features?: EditorFeature[];
  /**
   * Ready-made groups of blocks, from `definePreset` or `emailPreset`, offered in the slash menu, the "+" and an
   * `EditorPresetsPanel` given the same list. One is offered where the profile allows every kind it holds and
   * the export carries it; never in locked structure, and in a column only without a columns block, a hero or a
   * card. A click in the panel inserts at the top level, after the columns holding the caret. Read once: a change
   * needs a remount.
   *
   * @throws {EditorError} `editor.presets.duplicate_id` for two presets with one id
   */
  presets?: readonly BlockPreset[];
  /** The ids of the blocks the author may not remove. */
  required?: readonly string[];
  /** `locked` lets the author edit text and variables only; nothing is inserted, removed or restyled. */
  structure?: 'free' | 'locked';
  /**
   * Stores a file the author uploads and answers its web address. Given, every image field (the image block's, a
   * hero's, a card's, a product block's and each social icon's) has an Upload tab beside its Link tab, and an
   * image file pasted or dropped into the editor becomes an image block. The answered address is checked as a
   * typed one is, so an image block or a library block refuses an `http:` one. Whether it is given, and
   * `uploadLimits`, are read once: a change needs a remount; the latest callback is the one called.
   */
  upload?: HostEditorUpload;
  /** The image types an upload takes, within `image/*`, and the largest file, in bytes. */
  uploadLimits?: UploadLimits;
  className?: string;
  onChange?(blocks: EditorEmailBlock[]): void;
  /** The focus left the editor and the popups it opened; when to save is the host's. */
  onBlur?(): void;
  /** The problems, on mount and whenever the list changes. */
  onValidate?(problems: ProfileProblem[]): void;
  /** What the host draws beside a block, such as a translation's standing. */
  renderBlockAdornment?(id: string | null, key: string): ReactNode;
  onReady?(editor: IEditor): void;
  /**
   * Who draws the toolbar, the Edit and Preview tabs, the preview and the editor's menus and popovers: the editor
   * (`'web'`, the default), or a host (`'host'`), which `onChromeRequest` asks instead. The document, its
   * problems and the adornments are drawn either way.
   */
  chrome?: EditorChrome;
  /** Called with `chrome: 'host'` where the editor asks the host to open or close a panel, such as the slash menu. */
  onChromeRequest?(request: ChromeRequest): void;
  /**
   * Called once with `chrome: 'host'` as the editor is ready, with what its menus offer, the declared variables,
   * the blocks it last reported and its problems, which a host's chrome reads.
   */
  onChromeSource?(source: ChromeSource): void;
  /**
   * The parts a host places among its own markup: `EmailEditorToolbar`, `EmailEditorTabs`, `EmailEditorContent`,
   * `EmailEditorPreview` and `EmailEditorFooter`. Given none, the editor draws the toolbar and the tabs in one row,
   * then the content, the preview and the footer.
   */
  children?: ReactNode;
}

interface Row {
  id: string | null;
  key: string;
}

/** The top-level blocks and each lane's blocks, in document order. */
function rowsOf(blocks: readonly EditorEmailBlock[]): Row[] {
  return blocks.flatMap((block) => [
    { id: block.id, key: block.key },
    ...(block.lanes ?? []).flatMap((lane) => rowsOf(lane)),
  ]);
}

/** The blocks a render takes: a key stands in for the id of a block the host has not saved yet. */
function withIds(blocks: readonly EditorEmailBlock[]): RenderEmailInput<unknown>['blocks'] {
  return blocks.map(({ lanes, ...block }) => ({
    ...block,
    id: block.id ?? block.key,
    ...(lanes ? { lanes: lanes.map(withIds) } : {}),
  }));
}

interface Overlay {
  marks: readonly ProblemMark[];
  host(key: string): HTMLElement;
  label: string;
}

const overlayKey = new PluginKey('emailEditorOverlay');

/**
 * The problem decorations, the row before each block where its markers and the host's adornment are drawn, and
 * the surface's accessible name. `read` is a getter so a new set of problems needs no new plugin; a transaction
 * with this plugin's meta redraws.
 */
function overlayFeature(read: () => Overlay): EditorFeature {
  let drawn: { doc: ProseMirrorNode; overlay: Overlay; set: DecorationSet } | null = null;
  const plugin = new Plugin({
    key: overlayKey,
    props: {
      attributes: () => ({ 'aria-label': read().label }),
      decorations(state) {
        const overlay = read();
        if (drawn?.doc === state.doc && drawn.overlay === overlay) return drawn.set;
        const rows: Decoration[] = [];
        state.doc.descendants((node, pos) => {
          if (!carriesKey(node) || typeof node.attrs.key !== 'string') return true;
          rows.push(
            Decoration.widget(pos, overlay.host(node.attrs.key), {
              key: `email-row-${node.attrs.key}`,
              side: -1,
              ignoreSelection: true,
              // The host's controls take their own clicks and keys.
              stopEvent: () => true,
            }),
          );
          return true;
        });
        const set = DecorationSet.create(state.doc, [...rows, ...problemDecorations(state.doc, overlay.marks)]);
        drawn = { doc: state.doc, overlay, set };
        return set;
      },
    },
  });
  return {
    id: 'emailEditorOverlay',
    advanced: {
      engineExtensions: [Extension.create({ name: 'emailEditorOverlay', addProseMirrorPlugins: () => [plugin] })],
    },
  };
}

/**
 * The value with the keys of saved blocks left out: a saved block is known by its id, and a refetched copy may
 * carry no keys or other ones. A block not saved yet keeps its key, the only identity it has.
 */
function withoutSavedKeys(blocks: readonly EditorEmailBlock[]): unknown[] {
  return blocks.map(({ key, lanes, ...block }) => ({
    ...block,
    ...(block.id === null ? { key } : {}),
    ...(lanes ? { lanes: lanes.map(withoutSavedKeys) } : {}),
  }));
}

/**
 * The blocks as a `JSONValue`, in a copy a host cannot change in place. The type is asserted, not checked:
 * `JSON.parse` answers `any`, and what it parses is what `JSON.stringify` wrote, which is JSON whatever the blocks'
 * `unknown` fields hold.
 */
function jsonCopyOf(blocks: readonly EditorEmailBlock[]): JSONValue {
  return JSON.parse(JSON.stringify(blocks)) as JSONValue;
}

/** Whether two values hold the same content, saved blocks compared by id alone. */
function sameValue(left: readonly EditorEmailBlock[], right: readonly EditorEmailBlock[]): boolean {
  return sameBlockContent(withoutSavedKeys(left), withoutSavedKeys(right));
}

/** Which of the Edit and Preview tabs is open. */
type EmailEditorTab = 'edit' | 'preview';

/** The Edit and Preview tabs, which the editor draws while it has a renderer and draws its own chrome. */
interface EmailEditorTabsState {
  value: EmailEditorTab;
  select(value: EmailEditorTab): void;
}

/** What `EmailEditorContent` draws: the document as the server drew it, then the pane the editor moves into. */
interface EmailEditorContentState {
  doc: DocJSON;
  features: EditorFeature[];
  /** The element the editor renders into, once for the editor's life; null until hydration. */
  surface: HTMLElement | null;
  /** Called as a pane gives the surface up, before it leaves the document. */
  release(): void;
  /** Called once a pane holds the surface. */
  adopt(): void;
}

/** The rendered email the preview draws. */
interface EmailEditorRendered {
  html: string;
  subject: string;
  preheader: string;
  problems: string[];
}

/** What the root hands the parts drawn inside it. */
interface EmailEditorState {
  /** The facade, null until the editor is ready and again once it is torn down. */
  editor: IEditor | null;
  /** Whether the toolbar and the menus are drawn: the editor ready and writable, under the editor's own chrome. */
  menus: boolean;
  readOnly: boolean;
  text: ProfileEditorMessages;
  /** The profile's toolbar items, in the host's words. */
  toolbar: EmailUi['toolbar'];
  declarations: EditorProfile['variables'];
  /** Null without a renderer, and while a host draws the chrome. */
  tabs: EmailEditorTabsState | null;
  content: EmailEditorContentState;
  /** The last render, null until there is one. */
  rendered: EmailEditorRendered | null;
  sender: string | undefined;
  /** The problems no block holds, and the renderer's, which the footer lists. */
  problems: { unplaced: readonly string[]; rendered: readonly string[] };
}

const [EmailEditorProvider, useEmailEditor] = createFamilyContext<EmailEditorState>('EmailEditor');

/**
 * The email profile's editor: the document editor with `emailKit`'s blocks, marks and variables, the block menu,
 * each problem marked where it is, the host's adornment beside each block, and, with a renderer, the rendered
 * email under a Preview tab, at the editor's own width and in the scheme of the theme around it. Given no
 * children, the frame is the Document Editor's: the toolbar above the document, the Edit and Preview tabs at the
 * end of the toolbar's row, as a Mermaid block's switch sits, and the problems no block holds under the document.
 * Its parts read the editor from it wherever the host places them, such as the toolbar in a sticky header.
 * `value` loads whenever it differs from what the editor last reported, so a host hands back what `onChange`
 * gave it without moving the caret.
 */
function EmailEditor<LayoutProps = DefaultLayoutProps>({
  profile,
  value,
  label,
  messages,
  readOnly = false,
  features: hosted,
  blocks,
  presets,
  required = [],
  structure = 'free',
  upload,
  uploadLimits,
  renderer,
  previewInput,
  sender,
  className,
  onChange,
  onBlur,
  onValidate,
  renderBlockAdornment,
  onReady,
  chrome = 'web',
  onChromeRequest,
  onChromeSource,
  children,
}: EmailEditorProps<LayoutProps>): ReactNode {
  const idBase = useId();
  const text = useMemo(() => profileMessages(messages), [messages]);
  // The profile names the blocks too, so the server's `validate` reads them as the editor does.
  const [types] = useState(() => (blocks ?? []).map((definition) => definition.editor.type));
  // `extraKinds` names a kind but carries no field rules, so the profile must hold the definition itself.
  const missing = types.find((type) => !(profile.blocks ?? []).some((block) => block.type === type));
  if (missing !== undefined) {
    throw new EditorError(
      'editor.profile.block_not_in_profile',
      `Block "${missing}" is in \`blocks\` but not in the profile; pass it to emailProfile({ blocks }) too.`,
    );
  }
  const live = useRef({
    profile,
    required,
    structure,
    renderer,
    previewInput,
    text,
    upload,
    onChange,
    onValidate,
    onBlur,
    onChromeSource,
    onChromeRequest,
  });
  live.current = {
    profile,
    required,
    structure,
    renderer,
    previewInput,
    text,
    upload,
    onChange,
    onValidate,
    onBlur,
    onChromeSource,
    onChromeRequest,
  };

  const hosts = useRef(new Map<string, HTMLElement>());
  const host = useCallback((key: string) => {
    let element = hosts.current.get(key);
    if (!element) {
      element = document.createElement('div');
      element.contentEditable = 'false';
      element.dataset.slot = 'email-editor-block-row';
      element.dataset.key = key;
      element.className = 'not-prose flex items-center justify-end gap-1 empty:hidden';
      hosts.current.set(key, element);
    }
    return element;
  }, []);
  const overlay = useRef<Overlay>({ marks: [], host, label });

  const [setup] = useState(() => {
    const extra = [
      ...(blocks ?? []).map((definition) => emailBlockFeature(definition, { messages: () => live.current.text })),
      ...(hosted ?? []),
    ];
    const codecs = extra.flatMap((feature) => feature.codecs ?? []);
    const declarations = () => live.current.profile.variables;
    const variables = variableFeature(declarations);
    const kit = emailKit(profile, extra, {
      declarations,
      variables,
      required: () => live.current.required,
      structure: () => live.current.structure,
      messages: () => live.current.text,
      uploads: upload
        ? {
            upload: (file, options) => storedUploadOf(live.current.upload ?? upload)(file, options),
            limits: uploadLimits ?? {},
          }
        : undefined,
    });
    const offered = presets?.length
      ? [
          presetsFeature(presets, {
            fits: emailPresetFits(() => live.current.profile),
            group: live.current.text.presetsGroup,
          }),
        ]
      : [];
    const features = [...kit, ...offered, overlayFeature(() => overlay.current)];
    return { codecs, variables, features, profile, ui: collectUiContributions(features) };
  });
  // The editor reads its content once, on mount; a later value loads through setContent below.
  const [initialContent] = useState(() => fromEmailBlocks(value, setup.codecs));

  // Made after hydration, as the server draws no editor.
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const element = document.createElement('div');
    element.dataset.slot = 'email-editor-surface';
    setSurface(element);
  }, []);
  const [tab, setTab] = useState<EmailEditorTab>('edit');

  // What held the focus in the editor as its pane gave it up: moving the surface drops the focus, and the
  // author typing as the host moves the content keeps typing.
  const held = useRef<HTMLElement | null>(null);

  const [editor, setEditor] = useState<IEditor | null>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [marks, setMarks] = useState<ProblemMark[]>([]);
  const [unplaced, setUnplaced] = useState<string[]>([]);
  const [preview, setPreview] = useState<EmailEditorRendered | null>(null);

  // What the editor last reported, and the value it last loaded: a value with the same content as either is no news.
  const reported = useRef<EditorEmailBlock[] | null>(null);
  const loaded = useRef(value);
  const loading = useRef(false);
  const validated = useRef<ProfileProblem[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The profile's kinds decide what folds into a paragraph; read live, as the checks read the profile.
  const exportBlocks = useCallback(
    (from: IEditor) => toEmailBlocks(from.getJSON(), setup.codecs, { kinds: live.current.profile.kinds }),
    [setup],
  );

  const check = useCallback(
    (from: IEditor) => {
      if (from.status === 'destroyed') return;
      // What the export cannot carry is named on the document's own nodes, before they fold into email blocks.
      const problems = [
        ...validate(exportBlocks(from), live.current.profile),
        ...docProblems(from.getJSON(), { kinds: live.current.profile.kinds }),
      ];
      if (validated.current !== null && sameBlockContent(validated.current, problems)) return;
      validated.current = problems;
      const placed = problemMarks(problems, idBase, live.current.text.problem);
      overlay.current = { ...overlay.current, marks: placed.marks };
      setMarks(placed.marks);
      setUnplaced(placed.unplaced);
      const engine = contextOf(from)?.engine;
      engine?.view.dispatch(engine.state.tr.setMeta(overlayKey, true));
      live.current.onValidate?.(problems);
      announceProblems(from);
    },
    [exportBlocks, idBase],
  );

  const draw = useCallback(
    (from: IEditor) => {
      if (from.status === 'destroyed') return;
      const { profile: current, renderer: render, previewInput: input } = live.current;
      if (!render || !input) {
        setPreview(null);
        return;
      }
      const variables = Object.fromEntries(
        current.variables.flatMap(({ name, sampleValue }) => (sampleValue === undefined ? [] : [[name, sampleValue]])),
      );
      const variableTypes = Object.fromEntries(current.variables.map(({ name, type }) => [name, type]));
      const blocks = exportBlocks(from);
      const rendered = render.render({ ...input, blocks: withIds(blocks), variables, variableTypes });
      const places = new Map(rowsOf(blocks).map((row, index) => [row.id ?? row.key, index + 1]));
      const problems = rendered.problems.map((problem) =>
        live.current.text.renderProblem(problem, problem.blockId === null ? undefined : places.get(problem.blockId)),
      );
      setPreview({ html: rendered.html, subject: rendered.subject, preheader: rendered.preheader, problems });
    },
    [exportBlocks],
  );

  // Each edit's problems show within SETTLE_MS, however fast the author types; the preview waits for a pause.
  const schedule = useCallback(
    (from: IEditor) => {
      if (timer.current === null) {
        timer.current = setTimeout(() => {
          timer.current = null;
          check(from);
        }, SETTLE_MS);
      }
      if (previewTimer.current !== null) clearTimeout(previewTimer.current);
      previewTimer.current = setTimeout(() => {
        previewTimer.current = null;
        draw(from);
      }, SETTLE_MS);
    },
    [check, draw],
  );
  useEffect(
    () => () => {
      for (const pending of [timer, previewTimer]) if (pending.current !== null) clearTimeout(pending.current);
    },
    [],
  );

  const syncRows = useCallback((blocks: readonly EditorEmailBlock[]) => {
    const next = rowsOf(blocks);
    setRows((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
    const keys = new Set(next.map((row) => row.key));
    for (const key of hosts.current.keys()) if (!keys.has(key)) hosts.current.delete(key);
  }, []);

  useEffect(() => {
    if (!editor) return;
    const blocks = exportBlocks(editor);
    reported.current = blocks;
    syncRows(blocks);
    check(editor);
    draw(editor);
    return editor.onChange(() => {
      if (loading.current) return;
      const next = exportBlocks(editor);
      syncRows(next);
      if (reported.current !== null && sameBlockContent(reported.current, next)) return;
      reported.current = next;
      live.current.onChange?.(next);
      schedule(editor);
    });
  }, [editor, exportBlocks, schedule, check, draw, syncRows]);

  // A value from outside loads; the one the editor reported, handed back, does not.
  useEffect(() => {
    if (!editor) return;
    if (sameValue(value, loaded.current)) return;
    if (reported.current !== null && sameValue(value, reported.current)) return;
    loaded.current = value;
    loading.current = true;
    try {
      editor.setContent(fromEmailBlocks(value, setup.codecs));
    } finally {
      loading.current = false;
    }
    const blocks = exportBlocks(editor);
    reported.current = blocks;
    syncRows(blocks);
    schedule(editor);
  }, [editor, value, setup, exportBlocks, schedule, syncRows]);

  // Chips read the declarations again; the problems and the preview follow the profile and the renderer.
  // The mount already read them, so only a change runs again; a host may build them anew on every render.
  const read = useRef({ profile, renderer, previewInput });
  useEffect(() => {
    const before = read.current;
    if (
      sameBlockContent(before.profile, profile) &&
      before.renderer === renderer &&
      sameBlockContent(before.previewInput ?? null, previewInput ?? null)
    ) {
      return;
    }
    read.current = { profile, renderer, previewInput };
    if (!editor) return;
    if (!sameBlockContent(before.profile.variables, profile.variables)) refreshVariables(editor);
    schedule(editor);
  }, [editor, profile, renderer, previewInput, schedule]);

  // The engine reads the name off the overlay when it draws, which a new label alone does not cause.
  useEffect(() => {
    if (overlay.current.label === label) return;
    overlay.current = { ...overlay.current, label };
    const engine = editor && contextOf(editor)?.engine;
    engine?.view.dispatch(engine.state.tr.setMeta(overlayKey, true));
  }, [editor, label]);

  const variables = useMemo(
    () => ({ ...setup.variables.token, emptyText: text.noVariables }),
    [setup, text.noVariables],
  );
  const items = useMemo(() => {
    const narrowed = emailUi(setup.ui, setup.profile, text);
    // The features were built once; the presets' heading follows the host's words.
    const slash = narrowed.slash.map((item) =>
      item.command === 'insertPreset' ? { ...item, group: text.presetsGroup } : item,
    );
    return { ...narrowed, slash };
  }, [setup, text]);

  const focus = useFocusLeave(() => live.current.onBlur?.());

  // F8 and Shift+F8 reach the next and the previous problem, as in VS Code; Escape on one goes back to its block.
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!editor || !root) return;
    const target = event.target as Element;
    const marker = target.closest('[data-slot=problem-marker]');
    if (event.key === 'Escape' && marker) {
      const key = marker.closest<HTMLElement>('[data-slot=email-editor-block-row]')?.dataset.key;
      if (key !== undefined && returnTo(editor, key)) event.preventDefault();
      return;
    }
    if (event.key !== 'F8' || !(marker || target.closest('[contenteditable=true]'))) return;
    const markers = [...root.querySelectorAll<HTMLElement>('[data-slot=problem-marker]')];
    if (markers.length === 0) return;
    event.preventDefault();
    const from = marker ?? caretNode() ?? target;
    const next = nextMarker(markers, from, event.shiftKey);
    next.focus();
  };

  const slashItems = useRef(items.slash);
  slashItems.current = items.slash;
  useEffect(() => {
    if (!editor || chrome !== 'host') return;
    live.current.onChromeSource?.({
      slash: () => slashItems.current,
      blockMenu: () => setup.ui.blockMenu,
      variables: () => live.current.profile.variables,
      value: () => (reported.current === null ? null : jsonCopyOf(reported.current)),
      problems: () => validated.current ?? [],
    });
  }, [editor, chrome, setup]);

  // Locked structure moves, inserts and removes nothing, so a host is never asked for the block menu, whose every
  // item would be refused.
  const hostRequest = useCallback(
    (request: ChromeRequest) => {
      if (request.type === 'block-menu' && live.current.structure === 'locked') {
        if (editor) dismissBlockMenuRequest(editor);
        return;
      }
      live.current.onChromeRequest?.(request);
    },
    [editor],
  );

  const locked = structure === 'locked';
  const editing = editor !== null && !readOnly;
  const menus = editing && chrome === 'web';
  useSlashRequests(editing && chrome === 'host' && !locked ? editor : null, onChromeRequest, text.slashSearch);
  // Locked structure still lets the author edit variables.
  useVariableRequests(editing && chrome === 'host' ? editor : null, onChromeRequest, setup.variables.token);

  // Where the editor draws its own chrome, `EmailLinkPopover` answers the kit's `editEmailLink`; a host answers it
  // with `applyLink`.
  useEffect(() => {
    if (!editor || chrome !== 'host') return;
    return onEmailLinkRequest(editor, (target) => {
      // A button the view has not drawn yet hangs the panel from the content instead, so the host still opens it.
      const drawn =
        emailLinkTargetRect(editor, target) ?? contextOf(editor)?.engine.view.dom.getBoundingClientRect() ?? null;
      const { top, left, bottom, right } = drawn ?? { top: 0, left: 0, bottom: 0, right: 0 };
      live.current.onChromeRequest?.({
        type: 'link',
        href: target.kind === 'button' || target.linked ? target.href : null,
        target: target.kind,
        problems: target.reason,
        rect: { x: left, y: top, width: right - left, height: bottom - top },
      });
    });
  }, [editor, chrome]);
  const marksOf = (row: Row) => marks.filter((mark) => mark.block === (row.id ?? row.key));

  const tabs: EmailEditorTabsState | null =
    renderer && chrome === 'web'
      ? {
          value: tab,
          select: setTab,
        }
      : null;
  const content: EmailEditorContentState = {
    doc: initialContent,
    features: setup.features,
    surface,
    release: () => {
      const active = document.activeElement;
      held.current = surface && active instanceof HTMLElement && surface.contains(active) ? active : null;
    },
    adopt: () => {
      const element = held.current;
      held.current = null;
      if (!element?.isConnected) return;
      const view = editor && contextOf(editor)?.engine.view;
      // The view puts its own selection back as it takes the focus; a bare focus() would let the browser place it.
      if (view?.dom === element) view.focus();
      else element.focus({ preventScroll: true });
    },
  };
  const state: EmailEditorState = {
    editor,
    menus,
    readOnly,
    text,
    toolbar: items.toolbar,
    declarations: profile.variables,
    tabs,
    content,
    rendered: preview,
    sender,
    problems: { unplaced, rendered: (renderer && preview?.problems) || [] },
  };
  // The one Tabs root the list and the panels share, wherever a host places them; the tabs are the root's state.
  const tabbed = (parts: ReactNode) => (
    <Tabs value={tab} onValueChange={(value: EmailEditorTab) => setTab(value)}>
      {parts}
    </Tabs>
  );

  return (
    <div
      ref={setRoot}
      data-slot="email-editor"
      className={cn('relative flex w-full flex-col gap-3', className)}
      {...focus}
      onKeyDownCapture={keyDown}
    >
      <ChromeHostProvider chrome={chrome} request={onChromeRequest && hostRequest}>
        <EmailEditorProvider value={state}>
          {children !== undefined ? (
            tabbed(children)
          ) : (
            <>
              {tabs ? (
                tabbed(
                  <>
                    <div data-slot="email-editor-bar" className="flex items-center gap-3">
                      <EmailEditorToolbar className="min-w-0 self-start" />
                      <EmailEditorTabs className="ms-auto shrink-0" />
                    </div>
                    <EmailEditorContent />
                    <EmailEditorPreview />
                  </>,
                )
              ) : (
                <>
                  <EmailEditorToolbar className="min-w-0 self-start" />
                  <EmailEditorContent />
                </>
              )}
              <EmailEditorFooter />
            </>
          )}
        </EmailEditorProvider>
        {surface &&
          createPortal(
            <DocumentEditor
              features={setup.features}
              content={initialContent}
              editable={!readOnly}
              chrome={chrome}
              blockMenuLabel={text.blockActions}
              gripLabel={text.blockHandle}
              onReady={(ready) => {
                setEditor(ready);
                onReady?.(ready);
              }}
            />,
            surface,
          )}
        {menus && <TriggerLayer editor={editor} triggers={[variables]} />}
        {menus && !locked && (
          <SlashMenu editor={editor} items={items.slash} placeholder={text.slashSearch} emptyText={text.slashEmpty} />
        )}
        {menus && (
          <EmailEditorBubbleMenu
            editor={editor}
            items={items.bubble}
            container={root}
            label={text.selectionFormatting}
          />
        )}
        {menus && <EmailLinkPopover editor={editor} messages={text} />}
        <EditorTooltipProvider>
          {rows.map((row) =>
            createPortal(
              <>
                {marksOf(row).map((mark) => (
                  <ProblemMarker key={mark.id} id={mark.id} messages={mark.messages} label={text.problemMarker} />
                ))}
                {renderBlockAdornment && (
                  <span data-slot="email-editor-block-adornment" className="contents">
                    {renderBlockAdornment(row.id, row.key)}
                  </span>
                )}
              </>,
              host(row.key),
              row.key,
            ),
          )}
        </EditorTooltipProvider>
      </ChromeHostProvider>
    </div>
  );
}

type EmailEditorToolbarProps = Omit<EditorToolbarProps, 'editor'>;

/**
 * The editor's formatting toolbar, wherever the host places it: `EditorToolbar` on this editor, drawing the
 * profile's marks, the link control and, past a rule, the variable menu, unless given `items`, `end` or children.
 * It draws nothing until the editor is ready, while it is read-only or on the Preview tab, or while a host draws
 * the chrome.
 */
function EmailEditorToolbar({ items, end, ...props }: EmailEditorToolbarProps): ReactNode {
  const { editor, menus, tabs, toolbar, declarations, text } = useEmailEditor('EmailEditorToolbar');
  // The editor is out of sight on the Preview tab, so its toolbar is too.
  if (!editor || !menus || tabs?.value === 'preview') return null;
  return (
    <EditorToolbar
      data-slot="email-editor-toolbar"
      messages={{ label: text.formatting }}
      {...props}
      editor={editor}
      items={items ?? toolbar}
      end={end ?? <VariableMenu editor={editor} declarations={declarations} messages={text} />}
    />
  );
}

type EmailEditorTabsProps = Omit<ComponentProps<typeof TabsList>, 'children'>;

/**
 * The Edit and Preview tabs, wherever the host places them: the open one shows `EmailEditorContent` or
 * `EmailEditorPreview` and hides the other. They draw nothing without a renderer, or while a host draws the chrome.
 */
function EmailEditorTabs(props: EmailEditorTabsProps): ReactNode {
  const { tabs, text } = useEmailEditor('EmailEditorTabs');
  if (!tabs) return null;
  return (
    <TabsList data-slot="email-editor-tabs" {...props}>
      <ChromeControl
        icon={PencilLineIcon}
        render={(control) => <TabsTrigger value="edit" aria-label={text.editTab} {...control} />}
      />
      <ChromeControl
        icon={EyeIcon}
        render={(control) => <TabsTrigger value="preview" aria-label={text.previewTab} {...control} />}
      />
    </TabsList>
  );
}

/** A panel part's props: a `div`'s, which the part draws as a `TabsContent` under the tabs and a plain `div` without. */
type EmailEditorPanelProps = Omit<ComponentProps<'div'>, 'children'>;

/**
 * The document, wherever the host places it: drawn as the server drew it until the editor mounts, then the editor
 * itself. Under the tabs it is the Edit tab's panel, kept mounted behind the preview so the editor keeps its
 * document, selection and history.
 */
function EmailEditorContent(props: EmailEditorPanelProps): ReactNode {
  const { editor, readOnly, tabs, content } = useEmailEditor('EmailEditorContent');
  const drawn = (
    <>
      {editor === null && <EmailEditorStatic doc={content.doc} features={content.features} editable={!readOnly} />}
      <EmailEditorPane surface={content.surface} onRelease={content.release} onAdopt={content.adopt} />
    </>
  );
  if (!tabs) {
    return (
      <div data-slot="email-editor-content" {...props}>
        {drawn}
      </div>
    );
  }
  return (
    <TabsContent value="edit" keepMounted data-slot="email-editor-content" {...props}>
      {drawn}
    </TabsContent>
  );
}

/**
 * The rendered email, wherever the host places it: the Preview tab's panel, drawn once the editor has rendered and
 * kept mounted behind the editor. It draws nothing without a renderer, or while a host draws the chrome.
 */
function EmailEditorPreview(props: EmailEditorPanelProps): ReactNode {
  const { tabs, rendered, sender, text } = useEmailEditor('EmailEditorPreview');
  if (!tabs) return null;
  return (
    <TabsContent value="preview" keepMounted data-slot="email-editor-preview" {...props}>
      {rendered && (
        <EmailPreview
          html={rendered.html}
          subject={rendered.subject}
          preheader={rendered.preheader}
          sender={sender}
          messages={text}
        />
      )}
    </TabsContent>
  );
}

/**
 * The problems no block holds and the renderer's, listed wherever the host places them, from the text's left
 * edge. It draws nothing while there are none, or while a host draws the chrome, which lists them itself.
 */
function EmailEditorFooter({ className, ...props }: Omit<ComponentProps<'div'>, 'children'>): ReactNode {
  const { readOnly, problems } = useEmailEditor('EmailEditorFooter');
  const { chrome } = useChromeHost();
  if (chrome === 'host' || (problems.unplaced.length === 0 && problems.rendered.length === 0)) return null;
  return (
    <div
      data-slot="email-editor-footer"
      className={cn('flex flex-col gap-1 text-sm', !readOnly && 'editor-gutter', className)}
      {...props}
    >
      {problems.unplaced.length > 0 && (
        <ul data-slot="email-editor-problems" className="text-destructive flex flex-col gap-1">
          {problems.unplaced.map((message, index) => (
            <li key={`${index}:${message}`}>{message}</li>
          ))}
        </ul>
      )}
      {problems.rendered.length > 0 && (
        <ul data-slot="email-editor-preview-problems" className="text-destructive flex flex-col gap-1">
          {problems.rendered.map((message, index) => (
            // The renderer reports a variable once per use, so two lines can read the same.
            <li key={`${index}:${message}`}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface EmailEditorStaticProps {
  doc: DocJSON;
  features: EditorFeature[];
  /** Leaves the editable surface's side gutter, where the block grips sit, so the text does not move as it mounts. */
  editable: boolean;
}

/**
 * The document the editor opens on, drawn from its JSON with no engine, in the editor's own frame. The server
 * draws no editor, and the engine mounts only after hydration, so without it the page shows nothing where
 * the document goes until the client has loaded and run the editor.
 */
function EmailEditorStatic({ doc, features, editable }: EmailEditorStaticProps): ReactNode {
  const registry = useMemo(() => createCodecRegistry(features), [features]);
  return (
    <div data-slot="email-editor-static" data-editor="document" className={documentContentVariants({ live: true })}>
      {/* The engine's own wrapper, which the document's rules in `styles.css` select. */}
      <div className={cn('ProseMirror', editable && 'editor-gutter')}>{renderToReact(doc, registry)}</div>
    </div>
  );
}

interface EmailEditorPaneProps {
  /** The element the editor renders into, once for the editor's life. */
  surface: HTMLElement | null;
  /** Called as the pane gives the surface up, before it leaves the document. */
  onRelease(): void;
  /** Called once the pane holds the surface. */
  onAdopt(): void;
}

/**
 * Where the editor is drawn, inside `EmailEditorContent`. The pane mounted last takes `surface`, so a content the
 * host moves takes the editor's DOM with it: rendered inside each pane, the editor would mount again and lose its
 * document, selection and history.
 */
function EmailEditorPane({ surface, onRelease, onAdopt }: EmailEditorPaneProps): ReactNode {
  const pane = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onRelease, onAdopt });
  handlers.current = { onRelease, onAdopt };
  // React runs a removed pane's cleanup while its DOM is still in the document, and the new pane's effect after.
  useLayoutEffect(() => {
    if (!surface) return;
    pane.current?.append(surface);
    handlers.current.onAdopt();
    return () => handlers.current.onRelease();
  }, [surface]);
  return <div ref={pane} data-slot="email-editor-pane" />;
}

interface EmailEditorBubbleMenuProps {
  editor: IEditor;
  items: EmailUi['bubble'];
  container: HTMLElement | null;
  /** The bubble's name, in the host's words. */
  label: string;
}

/** The selection bubble, offering to remove a link only while the selection is in one. */
function EmailEditorBubbleMenu({ editor, items, container, label }: EmailEditorBubbleMenuProps): ReactNode {
  const [inLink, setInLink] = useState(() => editor.isActive('emailLink'));
  // The engine's own events, not the DOM's `selectionchange`, which fires before the engine reads the selection.
  useEffect(() => {
    const update = () => setInLink(editor.isActive('emailLink'));
    const offSelection = editor.onSelectionUpdate(update);
    const offChange = editor.onChange(update);
    return () => {
      offSelection();
      offChange();
    };
  }, [editor]);
  const offered = items.filter((item) => inLink || item.id !== UNLINK_ITEM_ID);
  return (
    <BubbleMenu
      data-slot="email-editor-bubble-menu"
      editor={editor}
      items={offered}
      container={container}
      messages={{ label }}
    />
  );
}

/** Puts the caret at the start of the block keyed `key`, or picks the block when it holds no text. */
function returnTo(editor: IEditor, key: string): boolean {
  const engine = contextOf(editor)?.engine;
  if (!engine) return false;
  let found: number | undefined;
  engine.state.doc.descendants((node, pos) => {
    if (found === undefined && carriesKey(node) && node.attrs.key === key) found = pos;
    return found === undefined;
  });
  if (found === undefined) return false;
  const { doc, tr } = engine.state;
  engine.view.dispatch(tr.setSelection(Selection.near(doc.resolve(found + 1))));
  engine.view.focus();
  return true;
}

export { EmailEditor, EmailEditorContent, EmailEditorFooter, EmailEditorPreview, EmailEditorTabs, EmailEditorToolbar };
export type {
  EmailEditorPanelProps,
  EmailEditorPreviewInput,
  EmailEditorProps,
  EmailEditorRenderer,
  EmailEditorRendererProps,
  EmailEditorTabsProps,
  EmailEditorToolbarProps,
};
