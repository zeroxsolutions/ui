/**
 * The native side of an editor drawn in a DOM component: the props `EditorContent` takes, the types the native
 * chrome reads, and `useEditorBridge`, which holds the content's last snapshot and request and decides which
 * value the content applies. The DOM file may export nothing but its component, so its types live here.
 */
import { useCallback, useEffect, useRef, useState, type Ref, type RefObject } from 'react';
import type { DOMImperativeFactory, DOMProps } from 'expo/dom';
import type { BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';
import type { DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import type { EditorEmailBlock, EditorProfile } from '@zeroxsolutions/editor-core/profiles/index';
import { CONTENT_STYLE } from '@/components/editor/web/content-style';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { UploadLimits } from '@/components/editor/web/editor/document/uploads/upload';
import type {
  BridgeCommandArgs,
  ChromeRequest,
  HostProfileWords,
  JSONValue,
  NativeFile,
  PastedFile,
} from '@/components/editor/web/editor/native/protocol';
import { useColorScheme } from './color-scheme';

/** Which web editor the content draws. */
type ContentKind = 'document' | 'email' | 'sms' | 'viewer';

/**
 * A value the content takes, which crosses the WebView as JSON: a document, an email's blocks or an SMS's body.
 * A document and an email's blocks are JSON too, though their attributes are typed wider than `JSONValue`.
 */
type ContentValue = JSONValue | DocJSON | EditorEmailBlock[];

/**
 * The web editor's standard features, by the name the content builds each one from with its default options. `presets`
 * offers the library's document presets, beside the app's own from `content-features.ts`; a preset is offered where the
 * features hold every block of it.
 */
type StandardFeatureName =
  | 'standard'
  | 'callout'
  | 'toggle'
  | 'link'
  | 'image'
  | 'table'
  | 'codeBlock'
  | 'mermaid'
  | 'math'
  | 'mention'
  | 'embed'
  | 'toggleHeading'
  | 'button'
  | 'columns'
  | 'bookmark'
  | 'file'
  | 'media'
  | 'tableOfContents'
  | 'presets';

/** What the content is built with: its features and profile are read once as it mounts, the rest as they change. */
interface ContentConfig {
  /** The standard features the document holds, before the host's own from `content-features.ts`. Default: none. */
  features?: StandardFeatureName[];
  /** Whether typing changes the document. Default: true. */
  editable?: boolean;
  blockMenuLabel?: string;
  gripLabel?: string;
  /** An email's or an SMS's profile, without the host's blocks, which the content adds. Default: the kind's own. */
  profile?: EditorProfile;
  /** The editable surface's accessible name. */
  label?: string;
  readOnly?: boolean;
  /**
   * Given, a document's image, file and media blocks upload through the host's `upload`, within these limits, and a
   * pasted or dropped file becomes the block that uploads it; absent, they take an address only. Read once.
   */
  uploads?: UploadLimits;
  /**
   * The host's words the content draws itself, from `hostProfileWordsOf`: an email's problems, image block and other
   * strings, and any editor's upload status, a pasted file's included. English where absent. Read once.
   */
  messages?: HostProfileWords;
  /** An email's blocks the author may not remove, by id. */
  required?: string[];
  /** An email's structure: `locked` lets the author edit text and variables only. Default: `free`. */
  structure?: 'free' | 'locked';
  /** An email's presets, each with no icon, offered in its slash menu and the presets panel. Default: none. */
  presets?: BlockPreset[];
}

/** What the email preview's DOM frame is given: the rendered email, its name, and the style and theme it is drawn in. */
interface EmailPreviewFrameContentProps {
  html: string;
  /** The frame's accessible name, in the host's words. */
  title: string;
  /** The style whose sheet draws the frame. */
  style: string;
  /** The scheme the email's own scheme queries are answered in. */
  theme: 'light' | 'dark';
  dom?: DOMProps;
}

/** The panels the native chrome opens, by the name a toolbar's `onOpen` and the panels' table share. */
type EditorPanelName =
  | 'slash'
  | 'block-menu'
  | 'block-type'
  | 'align'
  | 'color'
  | 'link'
  | 'layout'
  | 'upload'
  | 'address'
  | 'variable'
  | 'presets';

/**
 * What the content answers from native. A DOM component's handle takes JSON arguments only, so the bridge calls
 * `run(name, args ?? null)`, `uploadProgress(id, fraction)` and `uploadSettled(id, { url } or { error })`; the content
 * checks each argument, and ignores a call whose arguments are not those.
 */
interface EditorContentHandle extends DOMImperativeFactory {
  run(...args: JSONValue[]): void;
  uploadProgress(...args: JSONValue[]): void;
  uploadSettled(...args: JSONValue[]): void;
}

/** The props `useEditorBridge` keeps: everything `EditorContent` takes but `kind`, `config` and `dom`. */
interface EditorContentBridgeProps {
  /** The value the content applies: for a document or a viewer, what it opens with. */
  value: ContentValue;
  /** The revision of the snapshot `value` echoes, which an email or an SMS then leaves alone; null for a new value. */
  echoOf: number | null;
  /** Counts the content's ready calls; each sends every prop again. 0 until the content first says it is ready. */
  epoch: number;
  /** The style whose sheet draws the content. */
  style: string;
  theme: 'light' | 'dark';
  onSnapshot(snapshot: ContentSnapshot): void;
  onRequest(request: ChromeRequest): void;
  /** Called after the content mounts, and again after the system reloads its WebView. */
  onContentReady(): void;
}

interface EditorContentProps extends EditorContentBridgeProps {
  kind: ContentKind;
  config: ContentConfig;
  /**
   * Called as an upload begins, a retry included, with the store's `id` for it and the file: one the host's picker
   * chose by its `uri`, or a pasted or dropped one as its bytes in base64. Crosses as JSON the host checks.
   */
  onUploadBegin?(id: number, file: NativeFile | PastedFile): void;
  /** Called as the upload `id` stops in the content: a cancel, its block deleted, or the content unmounting. */
  onUploadCancel?(id: number): void;
  /**
   * Called with the address of a link tapped in a viewer, or in an editor that is not editable, which the content
   * does not follow itself. The address comes from the page, so the host checks it before opening it.
   */
  onOpenLink?(href: string): void | Promise<void>;
  ref?: Ref<EditorContentHandle>;
  dom?: DOMProps;
}

/** A native editor's hold on its content. */
interface EditorBridge {
  contentRef: RefObject<EditorContentHandle | null>;
  /** The content's last snapshot, null until the first. */
  snapshot: ContentSnapshot | null;
  /** Runs an editor-core command in the content; a call made before the content registers its handle is dropped. */
  run(name: string, args?: JSONValue): void;
  /** Whether the `CHROME_COMMANDS` entry `key` can run at the caret; false before the first snapshot. */
  can(key: string): boolean;
  /** Whether the `CHROME_COMMANDS` entry `key` already holds at the caret; false before the first snapshot. */
  isActive(key: string): boolean;
  /** The panel the content last asked for, until `dismissRequest`, which also tells the content it was closed. */
  request: ChromeRequest | null;
  dismissRequest(): void;
  /**
   * The addresses of the files the host's pickers handed the content to upload, the only ones a host's upload is
   * given; the same set for the editor's life.
   */
  handedFiles: Set<string>;
  contentProps: EditorContentBridgeProps;
}

interface EditorBridgeOptions {
  /** The host's value of an email or an SMS: the content applies it unless it echoes a snapshot. */
  value?: ContentValue;
  /** What a document opens with, sent as `value` once and never applied again. */
  initial?: ContentValue;
  /** The value a snapshot reports, which an echo of the host's is matched against. Default: its `doc`. */
  snapshotValue?(snapshot: ContentSnapshot): ContentValue;
}

/** A value the content reported, by the revision of the snapshot that carried it. */
interface ReportedValue {
  revision: number;
  value: ContentValue;
}

/** What the content shows after it reloads: its last reported value, while the host's value stays `hostValue`. */
interface RestoredValue {
  value: ContentValue;
  hostValue: ContentValue | undefined;
}

/** How many times the content said it was ready, and what it shows since it last reloaded. */
interface ReadyState {
  epoch: number;
  restored: RestoredValue | null;
}

/** The reported values kept for a host that never echoes one. */
const MAX_REPORTED = 256;

const docOf = (snapshot: ContentSnapshot): ContentValue => snapshot.doc;

/**
 * Holds an editor's content from native: its snapshots, its requests and the value it applies. A host's value
 * that is a value the content reported and the host has not yet acknowledged is an echo, matched by identity for
 * an object and by equality for a string; it is sent with that snapshot's `echoOf`, and the content leaves its
 * document alone. A value that matches nothing kept replaces the document, an older one the host restores
 * included. Each ready call of the content is answered with a new `epoch`; after a reload the content is sent its
 * last reported value, and its undo history and selection are gone.
 */
function useEditorBridge({ value, initial, snapshotValue = docOf }: EditorBridgeOptions): EditorBridge {
  const contentRef = useRef<EditorContentHandle | null>(null);
  const [handedFiles] = useState(() => new Set<string>());
  const [snapshot, setSnapshot] = useState<ContentSnapshot | null>(null);
  const [request, setRequest] = useState<ChromeRequest | null>(null);
  // The request as last sent or dismissed, which a dismiss in the tick a request arrives in reads before a render.
  const openRequest = useRef<ChromeRequest | null>(null);
  const [{ epoch, restored }, setReady] = useState<ReadyState>({ epoch: 0, restored: null });
  const reported = useRef<ReportedValue[]>([]);
  const latest = useRef<{
    snapshot: ContentSnapshot | null;
    value: ContentValue | undefined;
    snapshotValue: typeof snapshotValue;
  }>({ snapshot: null, value, snapshotValue });
  latest.current.value = value;
  latest.current.snapshotValue = snapshotValue;
  const style = CONTENT_STYLE;
  const theme = useColorScheme();

  let sent: ContentValue;
  let echoOf: number | null = null;
  if (restored !== null && Object.is(value, restored.hostValue)) {
    sent = restored.value;
  } else if (value === undefined) {
    sent = initial ?? null;
  } else {
    sent = value;
    echoOf = reported.current.findLast((entry) => Object.is(entry.value, value))?.revision ?? null;
  }

  // An echo of revision n acknowledges every value reported before it.
  useEffect(() => {
    if (echoOf !== null) reported.current = reported.current.filter((entry) => entry.revision >= echoOf);
  }, [echoOf]);

  const onSnapshot = useCallback((next: ContentSnapshot) => {
    latest.current.snapshot = next;
    reported.current = [
      ...reported.current.slice(1 - MAX_REPORTED),
      { revision: next.revision, value: latest.current.snapshotValue(next) },
    ];
    setSnapshot(next);
  }, []);

  const onContentReady = useCallback(() => {
    const last = latest.current.snapshot;
    // A reloaded content numbers its snapshots from 1 again, so no value reported before matches one after.
    reported.current = [];
    const restoring: RestoredValue | null =
      last === null ? null : { value: latest.current.snapshotValue(last), hostValue: latest.current.value };
    openRequest.current = null;
    setRequest(null);
    setReady((current) => ({
      epoch: current.epoch + 1,
      restored: current.epoch > 0 && restoring !== null ? restoring : current.restored,
    }));
  }, []);

  const run = useCallback((name: string, args?: JSONValue) => {
    const handle = contentRef.current;
    if (typeof handle?.run !== 'function') return;
    handle.run(name, args ?? null);
  }, []);

  const onRequest = useCallback((next: ChromeRequest) => {
    openRequest.current = next;
    setRequest(next);
  }, []);

  const dismissRequest = useCallback(() => {
    const open = openRequest.current;
    openRequest.current = null;
    if (open !== null) run('dismissRequest', { type: open.type } satisfies BridgeCommandArgs['dismissRequest']);
    setRequest(null);
  }, [run]);

  return {
    contentRef,
    snapshot,
    run,
    can: (key) => snapshot?.can[key] ?? false,
    isActive: (key) => snapshot?.active[key] ?? false,
    request,
    dismissRequest,
    handedFiles,
    contentProps: { value: sent, echoOf, epoch, style, theme, onSnapshot, onRequest, onContentReady },
  };
}

export { useEditorBridge };
export type {
  ContentConfig,
  ContentKind,
  ContentValue,
  EditorBridge,
  EditorBridgeOptions,
  EditorContentBridgeProps,
  EditorContentHandle,
  EditorContentProps,
  EditorPanelName,
  EmailPreviewFrameContentProps,
  StandardFeatureName,
};
