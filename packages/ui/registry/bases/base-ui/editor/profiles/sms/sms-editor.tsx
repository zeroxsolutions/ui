'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { EditorTooltipProvider } from '../../document/ui/editor-tooltip';
import {
  DecorationSet,
  Extension,
  Plugin,
  PluginKey,
  Selection,
  type EditorView,
  type ProseMirrorNode,
} from '@zeroxsolutions/editor-core/document/advanced';
import type { DocJSON, EditorFeature, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  fromSmsText,
  measureSmsBody,
  toSmsText,
  validate,
  type EditorProfile,
  type ProfileProblem,
} from '@zeroxsolutions/editor-core/profiles/index';
import { sameBlockContent } from '@zeroxsolutions/editor-core/template/email/index';
import { TriggerLayer } from '../../composer/triggers/trigger-layer';
import { DocumentEditor } from '../../document/react/document-editor';
import { EditorToolbar, type EditorToolbarProps } from '../../document/ui/editor-toolbar';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';
import { ChromeHostProvider } from '../../native/chrome-host';
import { announceProblems } from '../../native/snapshot/problems';
import type { ChromeSource } from '../../native/chrome-source';
import type { ChromeRequest, EditorChrome } from '../../native/protocol';
import { useSlashRequests } from '../../native/use-slash-requests';
import { useVariableRequests } from '../../native/use-variable-requests';
import { SlashMenu } from '../../document/ui/slash-menu';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { profileMessages, type ProfileEditorMessages } from '../messages';
import { ProblemMarker } from '../problem-marker';
import { caretNode, nextMarker, useFocusLeave } from '../problem-navigation';
import { refreshVariables, variableFeature } from '../variables/variable';
import { VariableMenu } from '../variables/variable-menu';
import { smsDecorations, smsMarks, type SmsMark } from './sms-problems';
import { smsKit, smsSlashItems } from './sms-kit';

/** How long after an edit the problems are read again, at most. */
const SETTLE_MS = 300;

interface SmsEditorProps {
  profile: EditorProfile;
  /**
   * The body the editor shows. A host hands back what `onChange` gave it, and passes a different `value` only to
   * open another body; one that differs from the editor's replaces it, dropping the edits made since.
   */
  value: string;
  /** The editable surface's accessible name. */
  label: string;
  /**
   * The host's words for any string the editor draws; the rest stay English. Build it once per locale: a new
   * object rebuilds the variable menus' words. A problem keeps the words it was marked with until the
   * problems are read again, after the next edit.
   */
  messages?: Partial<ProfileEditorMessages>;
  /** Shows the body, its problems and its cost with no way to change it: no typing and no variable menu. */
  readOnly?: boolean;
  className?: string;
  onChange?(body: string): void;
  /** The focus left the editor and the popups it opened; when to save is the host's. */
  onBlur?(): void;
  /** The problems, on mount and whenever the list changes. */
  onValidate?(problems: ProfileProblem[]): void;
  onReady?(editor: IEditor): void;
  /**
   * Who draws the toolbar, the variable menus and the meter: the editor (`'web'`, the default), or a host
   * (`'host'`), which `onChromeRequest` asks instead. The body and its problems are drawn either way.
   */
  chrome?: EditorChrome;
  /** Called with `chrome: 'host'` where the editor asks the host to open or close a panel, such as the slash menu. */
  onChromeRequest?(request: ChromeRequest): void;
  /**
   * Called once with `chrome: 'host'` as the editor is ready, with what its menus offer, the declared variables, the
   * body it last reported and its problems, which a host's chrome reads.
   */
  onChromeSource?(source: ChromeSource): void;
  /**
   * The parts a host places among its own markup: `SmsEditorToolbar`, `SmsEditorContent`, `SmsEditorFooter` and
   * `SmsEditorMeter`. Given none, the editor draws the toolbar, the content, then the footer holding the meter.
   * The editor mounts with `SmsEditorContent`, so a host places it.
   */
  children?: ReactNode;
}

/** What the root hands the parts drawn inside it. */
interface SmsEditorState {
  /** The facade, null until the editor is ready. */
  editor: IEditor | null;
  /** Whether the toolbar is drawn: the editor ready and writable, under the editor's own chrome. */
  menus: boolean;
  readOnly: boolean;
  chrome: EditorChrome;
  text: ProfileEditorMessages;
  profile: EditorProfile;
  /** The body as the editor holds it, which the meter measures. */
  body: string;
  /** What `SmsEditorContent` mounts the editor with. */
  content: {
    doc: DocJSON;
    features: EditorFeature[];
    ready(editor: IEditor): void;
  };
  /** The marked problems, and those no place holds, which the footer lists. */
  problems: { marks: readonly SmsMark[]; unplaced: readonly string[] };
}

const [SmsEditorProvider, useSmsEditor] = createFamilyContext<SmsEditorState>('SmsEditor');

const overlayKey = new PluginKey('smsEditorOverlay');

/**
 * The problem decorations and the surface's accessible name. `read` and `label` are getters so a new set of marks
 * or a new name needs no new plugin; a transaction with this plugin's meta redraws. `view` is the engine's, which
 * the editor reaches the caret through.
 */
function overlayFeature(read: () => readonly SmsMark[], label: () => string) {
  let view: EditorView | null = null;
  let drawn: {
    doc: ProseMirrorNode;
    marks: readonly SmsMark[];
    set: DecorationSet;
  } | null = null;
  const plugin = new Plugin({
    key: overlayKey,
    view(editorView) {
      view = editorView;
      return {
        destroy() {
          view = null;
        },
      };
    },
    props: {
      attributes: () => ({ 'aria-label': label() }),
      decorations(state) {
        const marks = read();
        if (drawn?.doc === state.doc && drawn.marks === marks) return drawn.set;
        const set = DecorationSet.create(state.doc, smsDecorations(state.doc, marks));
        drawn = { doc: state.doc, marks, set };
        return set;
      },
    },
  });
  const feature: EditorFeature = {
    id: 'smsEditorOverlay',
    advanced: {
      engineExtensions: [
        Extension.create({
          name: 'smsEditorOverlay',
          addProseMirrorPlugins: () => [plugin],
        }),
      ],
    },
  };
  return {
    feature,
    redraw() {
      view?.dispatch(view.state.tr.setMeta(overlayKey, true));
    },
    /** Puts the caret at the start of what `mark` marks, and reports whether it did. */
    returnTo(mark: SmsMark): boolean {
      if (!view) return false;
      const first = smsDecorations(view.state.doc, [mark])[0];
      if (!first) return false;
      view.dispatch(view.state.tr.setSelection(Selection.near(view.state.doc.resolve(first.from))));
      view.focus();
      return true;
    },
  };
}

/**
 * The SMS profile's editor: the document editor with `smsKit`'s paragraphs and variables, each problem marked in
 * the text, a "/" menu of the declared variables, and the segment meter under it. Given no children, the frame is
 * the Document Editor's: the toolbar above the text and the footer under it. Its parts read the editor from it
 * wherever the host places them, such as the toolbar in a sticky header. `value` loads whenever it differs from
 * what the editor last reported, so a host hands back what `onChange` gave it without moving the caret.
 */
function SmsEditor({
  profile,
  value,
  label,
  messages,
  readOnly = false,
  className,
  onChange,
  onBlur,
  onValidate,
  onReady,
  chrome = 'web',
  onChromeRequest,
  onChromeSource,
  children,
}: SmsEditorProps): ReactNode {
  const idBase = useId();
  const text = useMemo(() => profileMessages(messages), [messages]);
  const live = useRef({ profile, label, text, onChange, onValidate, onBlur, onChromeSource });
  live.current = { profile, label, text, onChange, onValidate, onBlur, onChromeSource };

  const marksRef = useRef<readonly SmsMark[]>([]);
  const unplacedRef = useRef<readonly string[]>([]);
  const [setup] = useState(() => {
    const variables = variableFeature(() => live.current.profile.variables);
    const overlay = overlayFeature(
      () => marksRef.current,
      () => live.current.label,
    );
    const features = [...smsKit(profile, { variables }), overlay.feature];
    return { variables, overlay, features, ui: collectUiContributions(features) };
  });

  const [editor, setEditor] = useState<IEditor | null>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [body, setBody] = useState(value);
  const [marks, setMarks] = useState<SmsMark[]>([]);
  const [unplaced, setUnplaced] = useState<string[]>([]);

  // What the editor last reported, and the value it last loaded: a value equal to either is no news.
  const reported = useRef<string | null>(null);
  const loaded = useRef(value);
  const loading = useRef(false);
  const validated = useRef<ProfileProblem[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const check = useCallback(
    (from: IEditor) => {
      if (from.status === 'destroyed') return;
      const text = toSmsText(from.getJSON());
      const problems = validate(text, live.current.profile);
      // The marks follow the body too, as a tail does when the problem stays the same.
      const placed = smsMarks(problems, text, live.current.profile, idBase, live.current.text.problem);
      if (
        !sameBlockContent(marksRef.current, placed.marks) ||
        !sameBlockContent(unplacedRef.current, placed.unplaced)
      ) {
        marksRef.current = placed.marks;
        unplacedRef.current = placed.unplaced;
        setMarks(placed.marks);
        setUnplaced(placed.unplaced);
        setup.overlay.redraw();
      }
      if (validated.current !== null && sameBlockContent(validated.current, problems)) return;
      validated.current = problems;
      live.current.onValidate?.(problems);
      announceProblems(from);
    },
    [idBase, setup],
  );

  // Each edit's problems show within SETTLE_MS, however fast the author types.
  const schedule = useCallback(
    (from: IEditor) => {
      if (timer.current !== null) return;
      timer.current = setTimeout(() => {
        timer.current = null;
        check(from);
      }, SETTLE_MS);
    },
    [check],
  );
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (!editor) return;
    const text = toSmsText(editor.getJSON());
    reported.current = text;
    setBody(text);
    check(editor);
    return editor.onChange(() => {
      if (loading.current) return;
      const next = toSmsText(editor.getJSON());
      setBody(next);
      if (reported.current === next) return;
      reported.current = next;
      live.current.onChange?.(next);
      schedule(editor);
    });
  }, [editor, schedule, check]);

  // A value from outside loads; the one the editor reported, handed back, does not.
  useEffect(() => {
    if (!editor) return;
    if (value === loaded.current || value === reported.current) return;
    loaded.current = value;
    loading.current = true;
    try {
      editor.setContent(fromSmsText(value));
    } finally {
      loading.current = false;
    }
    const text = toSmsText(editor.getJSON());
    reported.current = text;
    setBody(text);
    schedule(editor);
  }, [editor, value, schedule]);

  // Chips read the declarations again; the problems follow the profile. The mount already read them, so only a
  // change by value runs again: a host may build the profile anew on every render.
  const read = useRef(profile);
  useEffect(() => {
    const before = read.current;
    if (sameBlockContent(before, profile)) return;
    read.current = profile;
    if (!editor) return;
    if (!sameBlockContent(before.variables, profile.variables)) refreshVariables(editor);
    schedule(editor);
  }, [editor, profile, schedule]);

  // The engine reads the name when it draws, which a new label alone does not cause.
  const named = useRef(label);
  useEffect(() => {
    if (named.current === label) return;
    named.current = label;
    setup.overlay.redraw();
  }, [label, setup]);

  const variables = useMemo(
    () => ({ ...setup.variables.token, emptyText: text.noVariables }),
    [setup, text.noVariables],
  );

  const slash = useMemo(() => smsSlashItems(profile.variables, text), [profile.variables, text]);

  const focus = useFocusLeave(() => live.current.onBlur?.());

  // F8 and Shift+F8 reach the next and the previous problem, as in VS Code; Escape on one goes back to its text.
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!editor || !root) return;
    const target = event.target as Element;
    const marker = target.closest<HTMLElement>('[data-slot=problem-marker]');
    if (event.key === 'Escape' && marker) {
      const mark = marks.find((candidate) => candidate.id === marker.dataset.markId);
      if (mark && setup.overlay.returnTo(mark)) event.preventDefault();
      return;
    }
    if (event.key !== 'F8' || !(marker || target.closest('[contenteditable=true]'))) return;
    const markers = [...root.querySelectorAll<HTMLElement>('[data-slot=problem-marker]')];
    if (markers.length === 0) return;
    event.preventDefault();
    nextMarker(markers, marker ?? caretNode() ?? target, event.shiftKey).focus();
  };

  const slashItems = useRef(slash);
  slashItems.current = slash;
  useEffect(() => {
    if (!editor || chrome !== 'host') return;
    live.current.onChromeSource?.({
      slash: () => slashItems.current,
      blockMenu: () => setup.ui.blockMenu,
      variables: () => live.current.profile.variables,
      value: () => reported.current,
      problems: () => validated.current ?? [],
    });
  }, [editor, chrome, setup]);

  const editing = editor !== null && !readOnly;
  const menus = editing && chrome === 'web';
  useSlashRequests(editing && chrome === 'host' ? editor : null, onChromeRequest, text.slashSearch);
  useVariableRequests(editing && chrome === 'host' ? editor : null, onChromeRequest, setup.variables.token);
  const [initialContent] = useState(() => fromSmsText(value));
  const state: SmsEditorState = {
    editor,
    menus,
    readOnly,
    chrome,
    text,
    profile,
    body,
    content: {
      doc: initialContent,
      features: setup.features,
      ready: (ready) => {
        setEditor(ready);
        onReady?.(ready);
      },
    },
    problems: { marks, unplaced },
  };
  return (
    <div
      ref={setRoot}
      data-slot="sms-editor"
      className={cn('relative flex w-full flex-col gap-3', className)}
      {...focus}
      onKeyDownCapture={keyDown}
    >
      <ChromeHostProvider chrome={chrome} request={onChromeRequest}>
        <SmsEditorProvider value={state}>
          {children ?? (
            <>
              <SmsEditorToolbar className="min-w-0 self-start" />
              <SmsEditorContent />
              <SmsEditorFooter>
                <SmsEditorMeter />
              </SmsEditorFooter>
            </>
          )}
        </SmsEditorProvider>
      </ChromeHostProvider>
      {menus && <TriggerLayer editor={editor} triggers={[variables]} />}
      {menus && <SlashMenu editor={editor} items={slash} placeholder={text.slashSearch} emptyText={text.noVariables} />}
    </div>
  );
}

type SmsEditorToolbarProps = Omit<EditorToolbarProps, 'editor'>;

/**
 * The editor's toolbar, wherever the host places it: `EditorToolbar` on this editor, drawing the variable menu
 * unless given `items`, `end` or children. It draws nothing until the editor is ready, while it is read-only or
 * while a host draws the chrome.
 */
function SmsEditorToolbar({ items, end, ...props }: SmsEditorToolbarProps): ReactNode {
  const { editor, menus, profile, text } = useSmsEditor('SmsEditorToolbar');
  if (!editor || !menus) return null;
  return (
    <EditorToolbar
      data-slot="sms-editor-toolbar"
      messages={{ label: text.formatting }}
      {...props}
      editor={editor}
      items={items ?? []}
      end={end ?? <VariableMenu editor={editor} declarations={profile.variables} messages={text} />}
    />
  );
}

/** A content part's props: a `div`'s, less what the editor owns of the document. */
type SmsEditorContentProps = Omit<ComponentProps<'div'>, 'children' | 'content' | 'onChange'>;

/**
 * The editable text, wherever the host places it. The editor is built as this part mounts, so a host that
 * places the toolbar, the footer or the meter places this too.
 */
function SmsEditorContent(props: SmsEditorContentProps): ReactNode {
  const { readOnly, chrome, content } = useSmsEditor('SmsEditorContent');
  return (
    <div data-slot="sms-editor-content" {...props}>
      <DocumentEditor
        features={content.features}
        content={content.doc}
        editable={!readOnly}
        chrome={chrome}
        onReady={content.ready}
      />
    </div>
  );
}

/**
 * The markers of the problems the text holds, `children` such as the meter, then the problems no place holds,
 * from the text's left edge: the editable text sits past the grip's gutter, the read-only text flush. It draws
 * nothing while it has none of them.
 */
function SmsEditorFooter({ className, children, ...props }: ComponentProps<'div'>): ReactNode {
  const { readOnly, text, problems } = useSmsEditor('SmsEditorFooter');
  if (problems.marks.length === 0 && problems.unplaced.length === 0 && children === undefined) return null;
  return (
    <div
      data-slot="sms-editor-footer"
      className={cn('flex flex-col gap-1 text-sm', !readOnly && 'editor-gutter', className)}
      {...props}
    >
      <EditorTooltipProvider>
        {problems.marks.length > 0 && (
          <div data-slot="sms-editor-problem-markers" className="flex flex-wrap items-center gap-1">
            {problems.marks.map((mark) => (
              <ProblemMarker
                key={mark.id}
                id={mark.id}
                messages={mark.messages}
                label={text.problemMarker}
                // The footer sits under the text.
                side="bottom"
              />
            ))}
          </div>
        )}
      </EditorTooltipProvider>
      {children}
      {problems.unplaced.length > 0 && (
        <ul data-slot="sms-editor-problems" className="text-destructive flex flex-col gap-1">
          {problems.unplaced.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * What the body costs a carrier, wherever the host places it: the units used of a segment's limit in its
 * encoding, and, past the limit the profile allows, the message of the `sms-segment-exceeded` problem, both in
 * the editor's words. A polite live region, so a screen reader hears the count change. It draws nothing while a
 * host draws the chrome, which draws the meter itself.
 */
function SmsEditorMeter({ className, ...props }: Omit<ComponentProps<'p'>, 'children'>): ReactNode {
  const { body, profile, text, chrome } = useSmsEditor('SmsEditorMeter');
  if (chrome === 'host') return null;
  const { units, limit, encoding, segments } = measureSmsBody(body);
  const maxSegments = profile.maxSegments ?? 1;
  const exceeded = units > limit && segments > maxSegments;
  return (
    <p
      data-slot="sms-editor-meter"
      data-problem={exceeded ? 'sms-segment-exceeded' : undefined}
      aria-live="polite"
      className={cn('text-muted-foreground text-sm tabular-nums', exceeded && 'text-destructive', className)}
      {...props}
    >
      <span data-slot="sms-editor-meter-count">{text.smsMeter({ units, limit, encoding, segments, maxSegments })}</span>
      {exceeded && (
        <span data-slot="sms-editor-meter-message"> {text.problem({ kind: 'sms-segment-exceeded', block: null })}</span>
      )}
    </p>
  );
}

export { SmsEditor, SmsEditorContent, SmsEditorFooter, SmsEditorMeter, SmsEditorToolbar };
export type { SmsEditorContentProps, SmsEditorProps, SmsEditorToolbarProps };
