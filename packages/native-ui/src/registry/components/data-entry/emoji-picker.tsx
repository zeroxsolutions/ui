import { EMOJI_CATEGORIES, type EmojiDatum } from '@zeroxsolutions/fluent-emoji/catalog';
import { cva, type VariantProps } from 'class-variance-authority';
import { Search } from 'lucide-react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentPropsWithRef,
  type ComponentType,
  type ReactNode,
  type RefObject,
} from 'react';
import { FlatList, View } from 'react-native';
import { ClockIcon } from '../../icons/lucide/clock-icon';
import { CoffeeIcon } from '../../icons/lucide/coffee-icon';
import { DumbbellIcon } from '../../icons/lucide/dumbbell-icon';
import { FlagIcon } from '../../icons/lucide/flag-icon';
import { HashIcon } from '../../icons/lucide/hash-icon';
import { LeafIcon } from '../../icons/lucide/leaf-icon';
import { LightbulbIcon } from '../../icons/lucide/lightbulb-icon';
import { PlaneIcon } from '../../icons/lucide/plane-icon';
import { FaceSlightlySmilingIcon } from '../../icons/lucide/face-slightly-smiling-icon';
import {
  EMOJI_PICKER_COLUMNS,
  emojiPickerRows,
  type EmojiPickerRow,
  type EmojiPickerSection,
} from '../../lib/emoji-picker-rows';
import { FluentEmoji } from '../../lib/fluent-emoji';
import { iconTrigger, type AnimatedIconProps, type IconHandle } from '../../lib/icon-motion';
import { asText } from '../../lib/text-children';
import { cn } from '../../lib/utils';
import { Button } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { InputGroup, InputGroupAddon, InputGroupInput, type InputGroupInputProps } from '../../ui/input-group';
import { TextClassContext } from '../../ui/text';
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group';

/** The nav's glyph per category. */
const CATEGORY_ICONS: Record<string, ComponentType<AnimatedIconProps>> = {
  frequent: ClockIcon,
  smileys_people: FaceSlightlySmilingIcon,
  animals_nature: LeafIcon,
  food_drink: CoffeeIcon,
  travel_places: PlaneIcon,
  activities: DumbbellIcon,
  objects: LightbulbIcon,
  symbols: HashIcon,
  flags: FlagIcon,
};

// The list hands these heights to FlatList's getItemLayout, which is how the nav scrolls to a header that has
// not been drawn yet, so each row is drawn at exactly its height here whatever the engine's rem.
/** A cell row: the 32px icon button and a 2px gap. */
const CELL_ROW_PX = 34;
const HEADER_PX = 28;

const emojiPickerContentVariants = cva('', {
  variants: { size: { sm: 'h-40', md: 'h-60', lg: 'h-80' } },
});

const emojiPickerGroupLabelVariants = cva('', {
  variants: { surface: { background: 'bg-background', card: 'bg-card', popover: 'bg-popover' } },
});

/** The colour of the surface the picker sits on, which its headings are drawn in. */
type EmojiPickerSurface = NonNullable<VariantProps<typeof emojiPickerGroupLabelVariants>['surface']>;

interface EmojiPickerScroller {
  scrollToIndex: (index: number) => void;
}

/** The frequent row an `EmojiPickerFrequent` hands the root. */
interface EmojiPickerFrequentRow {
  name: string;
  emojis: readonly string[];
}

interface EmojiPickerContextValue {
  query: string;
  setQuery: (query: string) => void;
  select: (emoji: string) => void;
  /** The search matches, or null when nothing is searched. */
  results: EmojiDatum[] | null;
  navCategories: { id: string; name: string; disabled: boolean }[];
  active: string;
  scrollToCategory: (id: string) => void;
  rows: EmojiPickerRow[];
  headerIndices: number[];
  /** Set by a mounted EmojiPickerFrequent, and undefined without one. */
  setFrequent: (frequent: EmojiPickerFrequentRow | undefined) => void;
  /** Set by EmojiPickerContent while it is mounted, so the nav in a sibling subtree can scroll its list. */
  scrollerRef: RefObject<EmojiPickerScroller | null>;
  surface: EmojiPickerSurface;
}

const EmojiPickerContext = createContext<EmojiPickerContextValue | null>(null);

function useEmojiPicker(): EmojiPickerContextValue {
  const context = useContext(EmojiPickerContext);
  if (!context) throw new Error('EmojiPicker parts must be used within <EmojiPicker>');
  return context;
}

type EmojiPickerProps = ComponentPropsWithRef<typeof View> & {
  /** Called with the chosen emoji glyph. */
  onSelect: (emoji: string) => void;
  /**
   * The surface the picker sits on, `background` (default), `card` or `popover`, whose colour the headings are
   * drawn in so the rows scrolling under them stay hidden.
   */
  surface?: EmojiPickerSurface;
};

/**
 * A searchable, categorized emoji list with an optional frequent row and a category nav, over the catalog of
 * `@zeroxsolutions/fluent-emoji` drawn in its Fluent 3D artwork. The list mounts only the rows near the screen,
 * so opening the catalog of about 1900 emoji draws one screenful and fetches only the artwork in view.
 *
 * The root owns the query, the active category and the rows, and stacks the parts the consumer composes in a
 * column:
 *
 *   <EmojiPicker onSelect={setEmoji}>
 *     <EmojiPickerFrequent emojis={recent}>Frequently used</EmojiPickerFrequent>
 *     <EmojiPickerSearch />
 *     <EmojiPickerContent>
 *       <EmojiPickerEmpty>
 *         <Empty><EmptyHeader><EmptyTitle>No emoji found</EmptyTitle></EmptyHeader></Empty>
 *       </EmojiPickerEmpty>
 *     </EmojiPickerContent>
 *     <EmojiPickerNav aria-label="Categories" />
 *   </EmojiPicker>
 */
function EmojiPicker({ onSelect, surface = 'background', className, ...props }: EmojiPickerProps): ReactNode {
  const [frequent, setFrequent] = useState<EmojiPickerFrequentRow>();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('smileys_people');

  const searched = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!searched) return null;
    return EMOJI_CATEGORIES.flatMap((category) => category.emojis.filter((emoji) => emoji.k.includes(searched)));
  }, [searched]);

  const sections = useMemo<EmojiPickerSection[]>(() => {
    const head =
      frequent && frequent.emojis.length > 0
        ? [{ id: 'frequent', name: frequent.name, emojis: frequent.emojis.map((e) => ({ e, n: e, k: '' })) }]
        : [];
    return [...head, ...EMOJI_CATEGORIES];
  }, [frequent]);

  const navCategories = useMemo(
    () => [
      ...(frequent ? [{ id: 'frequent', name: frequent.name, disabled: frequent.emojis.length === 0 }] : []),
      ...EMOJI_CATEGORIES.map((category) => ({ id: category.id, name: category.name, disabled: false })),
    ],
    [frequent],
  );

  const { rows, headerIndices } = useMemo(() => emojiPickerRows(sections, results), [sections, results]);
  const scrollerRef = useRef<EmojiPickerScroller | null>(null);

  const scrollToCategory = useCallback(
    (id: string) => {
      setActive(id);
      const index = rows.findIndex((row) => row.type === 'header' && row.id === id);
      if (index >= 0) scrollerRef.current?.scrollToIndex(index);
    },
    [rows],
  );

  const context = useMemo<EmojiPickerContextValue>(
    () => ({
      query,
      setQuery,
      select: onSelect,
      results,
      navCategories,
      active,
      scrollToCategory,
      rows,
      headerIndices,
      setFrequent,
      scrollerRef,
      surface,
    }),
    [query, onSelect, results, navCategories, active, scrollToCategory, rows, headerIndices, surface],
  );

  return (
    <EmojiPickerContext.Provider value={context}>
      <View className={cn('gap-2', className)} {...props} />
    </EmojiPickerContext.Provider>
  );
}

interface EmojiPickerFrequentProps {
  /** Emoji glyphs, most recent first. An empty list keeps the nav item, disabled, and drops the section. */
  emojis: readonly string[];
  /** The section's heading. A string, because a screen reader reads it as the nav item's name. */
  children: string;
}

/**
 * The frequent row, which the list draws first and the nav gives an item of its own, wherever in the picker it is
 * placed. The consumer owns the list and its persistence; the picker stores nothing. It draws no view itself, and
 * without it the picker has no frequent section and no nav item for one.
 */
function EmojiPickerFrequent({ emojis, children }: EmojiPickerFrequentProps): ReactNode {
  const { setFrequent } = useEmojiPicker();
  // A layout effect, so the list never paints without the row first.
  useLayoutEffect(() => {
    setFrequent({ name: children, emojis });
    return () => setFrequent(undefined);
  }, [children, emojis, setFrequent]);
  return null;
}

type EmojiPickerSearchProps = Omit<InputGroupInputProps, 'value' | 'defaultValue' | 'onChange' | 'onChangeText'>;

/**
 * The search field, bound to the picker's query, over InputGroup with a search icon before it. `placeholder`
 * defaults to `Search` and `aria-label` to `Search emoji`; `className` places the group. A query matches an
 * emoji whose catalog search text holds it, trimmed and in any case.
 */
function EmojiPickerSearch({
  className,
  placeholder = 'Search',
  'aria-label': ariaLabel = 'Search emoji',
  ...props
}: EmojiPickerSearchProps): ReactNode {
  const { query, setQuery } = useEmojiPicker();
  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <Icon as={Search} />
      </InputGroupAddon>
      <InputGroupInput
        value={query}
        onChangeText={setQuery}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        {...props}
      />
    </InputGroup>
  );
}

/**
 * A section heading, the frequent row's name or a category's, drawn as the preset's group labels in the colour of
 * the picker's `surface` (the page background outside a picker) so the rows scrolling under it stay hidden. A
 * string child is set in a Text.
 */
function EmojiPickerGroupLabel({ className, children, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  const surface = useContext(EmojiPickerContext)?.surface ?? 'background';
  return (
    <TextClassContext.Provider value="cn-combobox-label/text">
      {/* The row's height is fixed by the list's item layout, so the label centres itself in place of the style's
          vertical padding. */}
      <View
        className={cn('cn-combobox-label justify-center py-0', emojiPickerGroupLabelVariants({ surface }), className)}
        {...props}
      >
        {asText(children)}
      </View>
    </TextClassContext.Provider>
  );
}

type EmojiPickerContentProps = Omit<ComponentPropsWithRef<typeof View>, 'style'> & {
  /** The list's height: `sm`, `md` (default) or `lg`. */
  size?: VariantProps<typeof emojiPickerContentVariants>['size'];
};

/**
 * The scrolling list of emoji, eight to a row under a heading per category that sticks to the top while its
 * rows scroll under it, in a box of the `size` height placed by `className`. Only the rows near the screen
 * mount. `children` follow the rows, which is where an `EmojiPickerEmpty` goes. A new search starts the list
 * back at the top.
 */
function EmojiPickerContent({ className, children, size = 'md', ...props }: EmojiPickerContentProps): ReactNode {
  const { results, rows, headerIndices, scrollerRef } = useEmojiPicker();
  const listRef = useRef<FlatList<EmojiPickerRow>>(null);

  const offsets = useMemo(() => {
    let offset = 0;
    return rows.map((row) => {
      const top = offset;
      offset += row.type === 'header' ? HEADER_PX : CELL_ROW_PX;
      return top;
    });
  }, [rows]);

  useEffect(() => {
    scrollerRef.current = {
      scrollToIndex: (index) => listRef.current?.scrollToIndex({ index, animated: true }),
    };
    return () => {
      scrollerRef.current = null;
    };
  }, [scrollerRef]);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [results]);

  return (
    <View className={cn(emojiPickerContentVariants({ size }), className)} {...props}>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => row.key}
        getItemLayout={(_data, index) => ({
          length: rows[index]?.type === 'header' ? HEADER_PX : CELL_ROW_PX,
          offset: offsets[index] ?? 0,
          index,
        })}
        stickyHeaderIndices={headerIndices}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-3"
        renderItem={({ item }) =>
          item.type === 'header' ? (
            <EmojiPickerGroupLabel style={{ height: HEADER_PX }}>{item.name}</EmojiPickerGroupLabel>
          ) : (
            <View className="flex-row items-center" style={{ height: CELL_ROW_PX }}>
              {Array.from({ length: EMOJI_PICKER_COLUMNS }, (_, column) => (
                <View key={column} className="flex-1 items-center">
                  {item.emojis[column] && <EmojiPickerCell emoji={item.emojis[column]} />}
                </View>
              ))}
            </View>
          )
        }
        ListFooterComponent={<>{children}</>}
      />
    </View>
  );
}

/**
 * The no-results state: draws its `children` (an Empty the consumer composes) only while a search matches
 * nothing. Place it in `EmojiPickerContent`.
 */
function EmojiPickerEmpty(props: ComponentPropsWithRef<typeof View>): ReactNode {
  const { results } = useEmojiPicker();
  if (!results || results.length > 0) return null;
  return <View {...props} />;
}

/**
 * The category nav, a single-choice ToggleGroup joined across the picker's width: one icon item per category,
 * named by the category, which scrolls the list to that category's heading. The active category stays chosen
 * when pressed again. An item's icon plays when the item is pressed in or focused. Give the group its own
 * `aria-label`. Hidden while searching.
 */
function EmojiPickerNav({
  className,
  ...props
}: Omit<ComponentProps<typeof ToggleGroup>, 'type' | 'value' | 'onValueChange' | 'children'>): ReactNode {
  const { results, navCategories, active, scrollToCategory } = useEmojiPicker();
  if (results) return null;
  return (
    <ToggleGroup
      type="single"
      spacing={0}
      className={cn('w-full', className)}
      value={active}
      onValueChange={(picked) => {
        if (picked && picked !== active) scrollToCategory(picked);
      }}
      {...props}
    >
      {navCategories.map((category) => (
        <EmojiPickerNavItem key={category.id} {...category} />
      ))}
    </ToggleGroup>
  );
}

/** One category of the nav, drawing the category's icon, which it plays when pressed in or focused. */
function EmojiPickerNavItem({ id, name, disabled }: { id: string; name: string; disabled: boolean }): ReactNode {
  const icon = useRef<IconHandle>(null);
  return (
    <ToggleGroupItem
      value={id}
      disabled={disabled}
      aria-label={name}
      // A toggle's minimum width and padding would push nine items past the picker; flex-1 shares it instead.
      className="min-w-0 flex-1 px-0"
      {...iconTrigger([icon], {})}
    >
      <Icon as={CATEGORY_ICONS[id] ?? FaceSlightlySmilingIcon} ref={icon} />
    </ToggleGroupItem>
  );
}

/** One emoji, a ghost icon button named by the emoji's name that hands its glyph to the picker's `onSelect`. */
function EmojiPickerCell({ emoji }: { emoji: EmojiDatum }): ReactNode {
  const { select } = useEmojiPicker();
  return (
    <Button size="icon" variant="ghost" aria-label={emoji.n} onPress={() => select(emoji.e)}>
      <FluentEmoji glyph={emoji.e} name={emoji.n} aria-hidden className="size-6" />
    </Button>
  );
}

export {
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerEmpty,
  EmojiPickerFrequent,
  EmojiPickerGroupLabel,
  EmojiPickerNav,
  EmojiPickerSearch,
};
export type {
  EmojiPickerContentProps,
  EmojiPickerFrequentProps,
  EmojiPickerProps,
  EmojiPickerSearchProps,
  EmojiPickerSurface,
};
