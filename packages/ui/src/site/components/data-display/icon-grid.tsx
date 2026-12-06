'use client';

import { useInView } from 'motion/react';
import { Suspense, useRef, type ComponentProps, type ComponentType, type ReactNode, type Ref } from 'react';

import { type AnimatedIconHandle, useAnimatedIcon } from '../../../../registry/bases/base-ui/hooks/use-animated-icon';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { filterIconSets, type IconSet } from '../../lib/icon-sets';
import { useRegistryExample } from './registry-example';

/** One of the registry's animated icons, as a tile draws it. */
type AnimatedIcon = ComponentType<{ ref?: Ref<AnimatedIconHandle>; size?: number; 'aria-hidden'?: boolean }>;

interface IconGridProps extends Omit<ComponentProps<'div'>, 'children'> {
  sets: IconSet[];
  /** What the reader typed; the grid shows the icons whose glyph holds it. */
  query: string;
  /** The item name of the icon the reader picked, whose tile is marked current. */
  picked?: string;
  /** Called with the item name of the icon the reader picks. */
  onPick: (name: string) => void;
}

/**
 * A tile drawing one icon over its glyph's name, which picks the icon. The tile is the control that plays
 * the icon, on pointer enter and on focus. The icon is the one the registry examples provider holds under
 * its item name, a chunk of its own, which the tile draws once it first comes near the viewport: a grid
 * drawing every icon at once fetches every chunk and mounts every icon's motion before the reader has
 * scrolled, while the reader sees a screenful of them.
 */
interface IconGridTileProps {
  name: string;
  glyph: string;
  picked: boolean;
  onPick: (name: string) => void;
}

function IconGridTile({ name, glyph, picked, onPick }: IconGridTileProps) {
  // The provider's map types every entry as a component taking no props; an icon item takes its handle's ref.
  const Icon = useRegistryExample(name) as AnimatedIcon | undefined;
  const { ref, handlers } = useAnimatedIcon();
  const tile = useRef<HTMLButtonElement>(null);
  const near = useInView(tile, { once: true, margin: '200px 0px' });
  const placeholder = <span className="size-6" />;

  return (
    <button
      ref={tile}
      type="button"
      data-slot="icon-grid-tile"
      title={glyph}
      aria-current={picked ? 'true' : undefined}
      className="cn-icon-grid-tile hover:bg-muted aria-[current=true]:bg-muted aria-[current=true]:border-foreground flex h-full w-full flex-col items-center gap-2 border px-2 py-4 outline-none"
      onClick={() => onPick(name)}
      {...handlers}
    >
      {Icon && near ? (
        <Suspense fallback={placeholder}>
          <Icon ref={ref} size={24} aria-hidden />
        </Suspense>
      ) : (
        placeholder
      )}
      <span className="text-muted-foreground line-clamp-2 h-8 w-full font-mono text-xs wrap-break-word">{glyph}</span>
    </button>
  );
}

/** The web icons of `sets` whose glyph holds `query`, a grid of tiles per set under the set's name. */
function IconGrid({ sets, query, picked, onPick, className, ...props }: IconGridProps): ReactNode {
  return (
    <div data-slot="icon-grid" className={cn('flex flex-col gap-8', className)} {...props}>
      {filterIconSets(sets, query).map(({ set, icons }) => (
        <section key={set} aria-label={set} className="flex flex-col gap-3">
          <h2 className="font-mono text-sm font-medium">{set}</h2>
          <ul className="grid auto-rows-fr grid-cols-2 gap-2 sm:grid-cols-4">
            {icons.map(({ name, glyph }) => (
              <li key={name} className="flex">
                <IconGridTile name={name} glyph={glyph} picked={name === picked} onPick={onPick} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export { IconGrid };
