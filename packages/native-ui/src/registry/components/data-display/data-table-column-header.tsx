import type { Column, RowData, TableFeatures } from '@tanstack/react-table';
import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import { ArrowDownIcon } from '../../icons/lucide/arrow-down-icon';
import { ArrowUpIcon } from '../../icons/lucide/arrow-up-icon';
import { ChevronsUpDownIcon } from '../../icons/lucide/chevrons-up-down-icon';
import { EyeOffIcon } from '../../icons/lucide/eye-off-icon';
import { iconTrigger, usePlayOnReach, type AnimatedIconProps, type IconHandle } from '../../lib/icon-motion';
import { asText } from '../../lib/text-children';
import { cn } from '../../lib/utils';
import { Button } from '../../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../ui/dropdown-menu';
import { Icon } from '../../ui/icon';

interface DataTableColumnHeaderContextValue {
  // One context holds a column of any features, row and value type, and a column type is invariant in each of them.
  column: unknown;
}

const DataTableColumnHeaderContext = createContext<DataTableColumnHeaderContextValue | null>(null);

/**
 * The column the surrounding header holds, typed with every feature's APIs; the parts call only sorting and
 * visibility.
 * @throws {Error} when called outside a DataTableColumnHeader
 */
function useDataTableColumnHeader(): { column: Column<TableFeatures, RowData, unknown> } {
  const context = useContext(DataTableColumnHeaderContext);
  if (!context) throw new Error('DataTableColumnHeader parts must be used within <DataTableColumnHeader>');
  return { column: context.column as Column<TableFeatures, RowData, unknown> };
}

type DataTableColumnHeaderProps<TFeatures extends TableFeatures, TData extends RowData, TValue> = ComponentProps<
  typeof View
> & {
  /** The `@tanstack/react-table` column this header sorts and hides. */
  column: Column<TFeatures, TData, TValue>;
};

/**
 * A column's header, rendered from the column's `header`. It takes the `column` directly, since column defs live
 * outside the render tree, and hands it to its parts, which compose a column menu:
 *
 *   <DataTableColumnHeader column={column}>
 *     <DataTableColumnHeaderTrigger>Name</DataTableColumnHeaderTrigger>
 *     <DataTableColumnHeaderContent>
 *       <DataTableColumnHeaderSortAscending />
 *       <DataTableColumnHeaderSortDescending />
 *       <DropdownMenuSeparator />
 *       <DataTableColumnHeaderHide />
 *     </DataTableColumnHeaderContent>
 *   </DataTableColumnHeader>
 *
 * The trigger's button insets its title, so a header with a menu takes `className="-ml-2.5"` to line the title up
 * with the column's cells. A column that neither sorts nor hides takes its title as plain `children`, with no menu. The sort actions and
 * the trigger's sort icon call `rowSortingFeature`'s APIs and the hide action `columnVisibilityFeature`'s, so the
 * column's table registers the features its menu uses.
 */
function DataTableColumnHeader<TFeatures extends TableFeatures, TData extends RowData, TValue>({
  column,
  className,
  children,
  ...props
}: DataTableColumnHeaderProps<TFeatures, TData, TValue>): ReactNode {
  const value = useMemo(() => ({ column }), [column]);
  return (
    <DataTableColumnHeaderContext.Provider value={value}>
      <DropdownMenu>
        <View className={cn('flex-row items-center gap-2', className)} {...props}>
          {asText(children)}
        </View>
      </DropdownMenu>
    </DataTableColumnHeaderContext.Provider>
  );
}

type DataTableColumnHeaderTriggerProps = Omit<ComponentProps<typeof DropdownMenuTrigger>, 'asChild' | 'children'> & {
  /** The column's title. */
  children?: ReactNode;
};

/**
 * The ghost Button that opens the column menu, named by its `children`, the column's title, and followed by an
 * icon for the column's sort direction: up for ascending, down for descending, both ways while unsorted. The icon
 * plays when the trigger is pressed in or focused, after a caller's own `onPressIn` and `onFocus`, and once as a
 * new sort direction swaps it in.
 * @throws {Error} when rendered outside a DataTableColumnHeader
 */
function DataTableColumnHeaderTrigger({
  children,
  onPressIn,
  onFocus,
  ...props
}: DataTableColumnHeaderTriggerProps): ReactNode {
  const { column } = useDataTableColumnHeader();
  const sorted = column.getIsSorted();
  // Each direction is its own icon, so a sort chosen from the menu mounts a new one at rest; it plays as it appears.
  const icon = useRef<IconHandle>(null);
  usePlayOnReach(icon, sorted === 'asc');
  usePlayOnReach(icon, sorted === 'desc');
  usePlayOnReach(icon, sorted === false);
  const sortIcon = sorted === 'desc' ? ArrowDownIcon : sorted === 'asc' ? ArrowUpIcon : ChevronsUpDownIcon;
  return (
    <DropdownMenuTrigger asChild {...props}>
      <Button variant="ghost" {...iconTrigger([icon], { onPressIn, onFocus })}>
        {asText(children)}
        <Icon as={sortIcon} ref={icon} />
      </Button>
    </DropdownMenuTrigger>
  );
}

/**
 * The column menu, opening from the trigger's start edge; `children` are its actions.
 * @throws {Error} when rendered outside a DataTableColumnHeader
 */
function DataTableColumnHeaderContent({
  align = 'start',
  children,
  ...props
}: ComponentProps<typeof DropdownMenuContent>): ReactNode {
  const context = useDataTableColumnHeader();
  return (
    <DropdownMenuContent align={align} {...props}>
      {/* The menu is drawn in the app's PortalHost, which a context provided around the header does not reach. */}
      <DataTableColumnHeaderContext.Provider value={context}>{children}</DataTableColumnHeaderContext.Provider>
    </DropdownMenuContent>
  );
}

/** A column menu item's props: a DropdownMenuItem's, its children drawn in a Text where they are only text. */
type DataTableColumnHeaderItemProps = Omit<ComponentProps<typeof DropdownMenuItem>, 'children'> & {
  /** Replaces the item's default copy. */
  children?: ReactNode;
};

type DataTableColumnHeaderActionProps = DataTableColumnHeaderItemProps & {
  /** The leading icon. */
  icon: ComponentType<AnimatedIconProps>;
  /** What a press does to the column, unless the caller's `onPress` prevents it. */
  act: () => void;
};

/**
 * A column menu item with a leading icon, which runs the caller's `onPress` before its own action. The icon plays
 * when the item is pressed in or focused, after a caller's own `onPressIn` and `onFocus`.
 */
function DataTableColumnHeaderAction({
  icon,
  act,
  children,
  onPress,
  onPressIn,
  onFocus,
  ...props
}: DataTableColumnHeaderActionProps): ReactNode {
  const glyph = useRef<IconHandle>(null);
  return (
    <DropdownMenuItem
      onPress={(event) => {
        onPress?.(event);
        if (!event.isDefaultPrevented()) act();
      }}
      {...iconTrigger([glyph], { onPressIn, onFocus })}
      {...props}
    >
      <Icon as={icon} ref={glyph} />
      {asText(children)}
    </DropdownMenuItem>
  );
}

/**
 * Sorts the header's column ascending; `children` replace the default "Asc". A caller's `onPress` runs first,
 * and calling `event.preventDefault()` in it skips the sort.
 * @throws {Error} when rendered outside a DataTableColumnHeader
 */
function DataTableColumnHeaderSortAscending({ children, ...props }: DataTableColumnHeaderItemProps): ReactNode {
  const { column } = useDataTableColumnHeader();
  return (
    <DataTableColumnHeaderAction icon={ArrowUpIcon} act={() => column.toggleSorting(false)} {...props}>
      {children ?? 'Asc'}
    </DataTableColumnHeaderAction>
  );
}

/**
 * Sorts the header's column descending; `children` replace the default "Desc". A caller's `onPress` runs first,
 * and calling `event.preventDefault()` in it skips the sort.
 * @throws {Error} when rendered outside a DataTableColumnHeader
 */
function DataTableColumnHeaderSortDescending({ children, ...props }: DataTableColumnHeaderItemProps): ReactNode {
  const { column } = useDataTableColumnHeader();
  return (
    <DataTableColumnHeaderAction icon={ArrowDownIcon} act={() => column.toggleSorting(true)} {...props}>
      {children ?? 'Desc'}
    </DataTableColumnHeaderAction>
  );
}

/**
 * Hides the header's column; `children` replace the default "Hide". A caller's `onPress` runs first, and
 * calling `event.preventDefault()` in it skips the hide.
 * @throws {Error} when rendered outside a DataTableColumnHeader
 */
function DataTableColumnHeaderHide({ children, ...props }: DataTableColumnHeaderItemProps): ReactNode {
  const { column } = useDataTableColumnHeader();
  return (
    <DataTableColumnHeaderAction icon={EyeOffIcon} act={() => column.toggleVisibility(false)} {...props}>
      {children ?? 'Hide'}
    </DataTableColumnHeaderAction>
  );
}

export {
  DataTableColumnHeader,
  DataTableColumnHeaderTrigger,
  DataTableColumnHeaderContent,
  DataTableColumnHeaderSortAscending,
  DataTableColumnHeaderSortDescending,
  DataTableColumnHeaderHide,
};
export type { DataTableColumnHeaderProps, DataTableColumnHeaderTriggerProps, DataTableColumnHeaderItemProps };
