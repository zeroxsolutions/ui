import { useCallback, useEffect, useRef, useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import {
  DEFAULT_EDITOR_PRESETS_PANEL_MESSAGES,
  type EditorPresetsPanelMessages,
} from '@/components/editor/web/editor/document/features/presets/editor-presets-panel-messages';
import type { PresetSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { BridgeCommandArgs } from '@/components/editor/web/editor/native/protocol';
import { SearchIcon } from '../../icons/lucide/search-icon';
import type { EditorBridge } from '../../lib/editor-bridge';
import { editorPresetIconOf } from '../../lib/editor-preset-icons';
import { createFamilyContext } from '../../lib/family-context';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Icon } from '../../ui/icon';
import { InputGroup, InputGroupAddon, InputGroupInput, type InputGroupInputProps } from '../../ui/input-group';
import { ItemDescription, ItemTitle } from '../../ui/item';
import {
  EditorMenu,
  EditorMenuEmpty,
  EditorMenuItem,
  EditorMenuList,
  type EditorMenuItemProps,
  type EditorMenuListProps,
} from './editor-menu';
import { useEditorPanelAround } from './editor-panel';

/** More presets than this, and a panel given no parts offers a search over them, as the web's does. */
const EDITOR_PRESETS_PANEL_SEARCH_AFTER = 6;

interface EditorPresetsPanelProps extends ViewProps {
  /** The editor whose presets the panel lists and inserts. */
  bridge: EditorBridge;
  /** The host's words for any string the panel draws; the rest stay English. */
  messages?: Partial<EditorPresetsPanelMessages>;
  /** Called once a tap has inserted a preset. */
  onDone?(): void;
  /**
   * The parts a host places among its own markup. Given none, the panel draws `EditorPresetsPanelHeader`, then
   * `EditorPresetsPanelContent` holding `EditorPresetsPanelSearch`, once the content lists more than six presets,
   * and `EditorPresetsPanelList`.
   */
  children?: ReactNode;
}

/** What the root hands the parts drawn inside it. */
interface EditorPresetsPanelState {
  text: EditorPresetsPanelMessages;
  /** The presets the content lists for the search, each with whether a tap inserts it. */
  presets: readonly PresetSnapshot[];
  query: string;
  search(query: string): void;
  insert(id: string): void;
  /** Whether an EditorPanel holds the panel, drawing its surface and naming it in its header. */
  inPanel: boolean;
}

const [EditorPresetsPanelProvider, useEditorPresetsPanel] =
  createFamilyContext<EditorPresetsPanelState>('EditorPresetsPanel');

/**
 * The presets the editor can hold, as the content lists them: a tap inserts one at the top level, after the top-level
 * block holding the caret, and a preset the editor refuses there is listed with its tap refused and the reason read
 * to assistive tech. The content is told the panel is open while it is drawn, so it reads the presets only then, and
 * it filters them by the search, as the web's panel does. Drawn as a card where a host places it, such as beside the
 * editor, and as the surface of an EditorPanel that holds it.
 *
 * Ruling (C1 I1 narrowing): it takes the editor's `bridge` in place of the web's `editor` and `presets`, which the
 * content holds, and a preset is not dragged: native has no drop into the content.
 */
function EditorPresetsPanel({ bridge, messages, onDone, children, ...props }: EditorPresetsPanelProps): ReactNode {
  const text = { ...DEFAULT_EDITOR_PRESETS_PANEL_MESSAGES, ...messages };
  const inPanel = useEditorPanelAround();
  const { run } = bridge;
  const [query, setQuery] = useState('');
  // A search part clears its query as it goes, which must not open the panel again once it has closed.
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
    run('setPresetQuery', { query: '' } satisfies BridgeCommandArgs['setPresetQuery']);
    return () => {
      open.current = false;
      run('setPresetQuery', { query: null } satisfies BridgeCommandArgs['setPresetQuery']);
    };
  }, [run]);
  const search = useCallback(
    (next: string) => {
      setQuery(next);
      if (open.current) run('setPresetQuery', { query: next } satisfies BridgeCommandArgs['setPresetQuery']);
    },
    [run],
  );
  const presets = bridge.snapshot?.presets ?? [];
  // The content lists the presets only once it hears the panel is open, then fewer as the search narrows them.
  const [searchable, setSearchable] = useState(false);
  if (!searchable && presets.length > EDITOR_PRESETS_PANEL_SEARCH_AFTER) setSearchable(true);

  const state: EditorPresetsPanelState = {
    text,
    presets,
    query,
    search,
    insert: (id) => {
      run('insertPreset', { id, level: 'top' } satisfies BridgeCommandArgs['insertPreset']);
      onDone?.();
    },
    inPanel,
  };
  const parts = (
    <EditorPresetsPanelProvider value={state}>
      {children ?? (
        <>
          <EditorPresetsPanelHeader />
          <EditorPresetsPanelContent>
            {searchable && <EditorPresetsPanelSearch />}
            <EditorPresetsPanelList />
          </EditorPresetsPanelContent>
        </>
      )}
    </EditorPresetsPanelProvider>
  );
  if (inPanel) {
    return (
      <View role="region" aria-label={text.title} {...props}>
        {parts}
      </View>
    );
  }
  return (
    <Card size="sm" role="region" aria-label={text.title} {...props}>
      {parts}
    </Card>
  );
}

/**
 * The panel's header; given no children, its title from the panel's words. An EditorPanel's header already names the
 * panel it holds, so there it draws nothing.
 */
function EditorPresetsPanelHeader({ children, ...props }: ComponentPropsWithRef<typeof CardHeader>): ReactNode {
  const { text, inPanel } = useEditorPresetsPanel('EditorPresetsPanelHeader');
  if (inPanel) return null;
  return <CardHeader {...props}>{children ?? <CardTitle>{text.title}</CardTitle>}</CardHeader>;
}

/** The panel's body, which holds the search above the list. */
function EditorPresetsPanelContent(props: ComponentPropsWithRef<typeof CardContent>): ReactNode {
  const { inPanel } = useEditorPresetsPanel('EditorPresetsPanelContent');
  return inPanel ? <View {...props} /> : <CardContent {...props} />;
}

/** The search the content filters the list by, over a preset's label and keywords. */
function EditorPresetsPanelSearch({
  onChangeText,
  ...props
}: Omit<InputGroupInputProps, 'value' | 'defaultValue'>): ReactNode {
  const { text, query, search } = useEditorPresetsPanel('EditorPresetsPanelSearch');
  // With no field left to clear it, a query would go on filtering the list.
  useEffect(() => () => search(''), [search]);
  return (
    <InputGroup>
      <InputGroupInput
        aria-label={text.search}
        placeholder={text.search}
        autoCorrect={false}
        {...props}
        value={query}
        onChangeText={(next) => {
          onChangeText?.(next);
          search(next);
        }}
      />
      <InputGroupAddon>
        <Icon as={SearchIcon} />
      </InputGroupAddon>
    </InputGroup>
  );
}

/**
 * The presets to pick from: given no children, an `EditorPresetsPanelItem` for each preset the content lists, or the
 * panel's words while it lists none.
 */
function EditorPresetsPanelList({ children, ...props }: EditorMenuListProps): ReactNode {
  const { text, presets } = useEditorPresetsPanel('EditorPresetsPanelList');
  return (
    <EditorMenu>
      {children === undefined && presets.length === 0 ? (
        <EditorMenuEmpty>{text.empty}</EditorMenuEmpty>
      ) : (
        <EditorMenuList aria-label={text.title} {...props}>
          {children ?? presets.map((preset) => <EditorPresetsPanelItem key={preset.id} preset={preset} />)}
        </EditorMenuList>
      )}
    </EditorMenu>
  );
}

interface EditorPresetsPanelItemProps extends Omit<EditorMenuItemProps, 'value'> {
  /** The preset the row inserts, one the content lists. */
  preset: PresetSnapshot;
}

/**
 * One preset: a tap inserts it after the top-level block holding the caret. A preset that does not fit there is
 * listed with its tap refused. Given no children, it draws the preset's label and description.
 */
function EditorPresetsPanelItem({ preset, children, onPress, ...props }: EditorPresetsPanelItemProps): ReactNode {
  const { text, insert } = useEditorPresetsPanel('EditorPresetsPanelItem');
  return (
    <EditorMenuItem
      icon={editorPresetIconOf(preset.id)}
      aria-label={preset.label}
      disabled={!preset.can}
      accessibilityHint={preset.can ? undefined : text.notAtCaret}
      {...props}
      value={preset.id}
      onPress={(event) => {
        onPress?.(event);
        if (preset.can) insert(preset.id);
      }}
    >
      {children ?? (
        <>
          <ItemTitle>{preset.label}</ItemTitle>
          {preset.description !== '' && <ItemDescription numberOfLines={1}>{preset.description}</ItemDescription>}
        </>
      )}
    </EditorMenuItem>
  );
}

export {
  EditorPresetsPanel,
  EditorPresetsPanelContent,
  EditorPresetsPanelHeader,
  EditorPresetsPanelItem,
  EditorPresetsPanelList,
  EditorPresetsPanelSearch,
};
export type { EditorPresetsPanelItemProps, EditorPresetsPanelProps };
