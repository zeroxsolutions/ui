/**
 * A stand-in `EditorBridge` for the specs of the editor's panels, which read the bridge's snapshot and request and
 * run its commands, and need no content behind it.
 */
import type {
  BlockLayoutAtCaret,
  ContentSnapshot,
  PresetSnapshot,
} from '@/components/editor/web/editor/native/content-bridge';
import type { ChromeRequest, JSONValue } from '@/components/editor/web/editor/native/protocol';
import type { EditorBridge } from './editor-bridge';

/** The snapshot fields the content reports for an editor with no menu, preset, variable, block or address to offer. */
const EMPTY_SNAPSHOT_FIELDS = {
  slashItems: [],
  blockMenu: [],
  layout: null,
  presets: [],
  presetCount: 0,
  body: null,
  variables: [],
  blocks: null,
  problems: [],
  address: null,
} as const satisfies Pick<
  ContentSnapshot,
  | 'slashItems'
  | 'blockMenu'
  | 'layout'
  | 'presets'
  | 'presetCount'
  | 'body'
  | 'variables'
  | 'blocks'
  | 'problems'
  | 'address'
>;

/** What the stand-in reports at the caret, over an empty paragraph where nothing is active or runnable. */
interface FakeEditorBridgeState {
  active?: Record<string, boolean>;
  can?: Record<string, boolean>;
  link?: ContentSnapshot['link'];
  request?: ChromeRequest | null;
  /** The layout of the block the selection is in, which the layout panel lays out. */
  layout?: BlockLayoutAtCaret | null;
  /** The presets the open presets panel lists. */
  presets?: readonly PresetSnapshot[];
  /** How many presets the editor's features hold. Default: as many as `presets` lists. */
  presetCount?: number;
  /** The declared variables the open variable menu lists. */
  variables?: ContentSnapshot['variables'];
}

/** A bridge whose `run` records each command it is asked for in `runs`, as `[name, args]`. */
interface FakeEditorBridge extends EditorBridge {
  runs: [string, JSONValue | undefined][];
}

/** A bridge that holds one snapshot built from `state` and records the commands run on it. */
function fakeEditorBridge({
  active = {},
  can = {},
  link = { href: null },
  request = null,
  layout = null,
  presets = [],
  presetCount = presets.length,
  variables = [],
}: FakeEditorBridgeState = {}) {
  const runs: FakeEditorBridge['runs'] = [];
  const snapshot: ContentSnapshot = {
    revision: 1,
    doc: { type: 'doc', content: [{ type: 'paragraph' }] },
    deltas: [],
    selection: { from: 1, to: 1, empty: true },
    focused: true,
    active,
    can,
    toolbarItems: [],
    link,
    ...EMPTY_SNAPSHOT_FIELDS,
    layout,
    presets,
    presetCount,
    variables,
  };
  const bridge: FakeEditorBridge = {
    runs,
    contentRef: { current: null },
    snapshot,
    run: (name, args) => void runs.push([name, args]),
    can: (key) => can[key] ?? false,
    isActive: (key) => active[key] ?? false,
    request,
    dismissRequest: () => undefined,
    handedFiles: new Set(),
    contentProps: {
      value: null,
      echoOf: null,
      epoch: 1,
      style: 'vega',
      theme: 'light',
      onSnapshot: () => undefined,
      onRequest: () => undefined,
      onContentReady: () => undefined,
    },
  };
  return bridge;
}

export { EMPTY_SNAPSHOT_FIELDS, fakeEditorBridge };
export type { FakeEditorBridge, FakeEditorBridgeState };
