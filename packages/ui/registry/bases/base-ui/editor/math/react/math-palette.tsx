'use client';

import type { ReactElement, ReactNode } from 'react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/registry/bases/base-ui/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/bases/base-ui/ui/popover';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { SYMBOL_GROUPS, MATH_TEMPLATES } from '@zeroxsolutions/editor-core/math/core/index';

interface MathPaletteProps {
  /** Inserts a snippet at the caret; `caretOffset` lands the caret inside the template's first hole. */
  onInsert: (snippet: string, caretOffset?: number) => void;
  /** The element that opens the palette, given to `PopoverTrigger`'s `render`. */
  trigger: ReactElement;
  /** `false` where the trigger is not a native `<button>`, such as an input group's addon. Default `true`. */
  nativeButton?: boolean;
  /** Keeps the palette from opening, as while the source is read-only. */
  disabled?: boolean;
  className?: string;
}

/**
 * The symbol and template inserter: a searchable `Command` in a `Popover`, a group per symbol category and one of
 * templates. It stays open across inserts, so several symbols go in one after another, which is why it is not a
 * `Combobox`. The caller supplies the trigger and decides where an insert lands.
 */
function MathPalette({ onInsert, trigger, nativeButton = true, disabled, className }: MathPaletteProps): ReactNode {
  return (
    <Popover>
      <PopoverTrigger render={trigger} nativeButton={nativeButton} disabled={disabled} />
      <PopoverContent data-slot="math-palette" align="start" className={cn('cn-editor-menu', className)}>
        <Command>
          <CommandInput placeholder="Search symbols..." />
          <CommandList>
            <CommandEmpty>No symbols found.</CommandEmpty>
            {SYMBOL_GROUPS.map((group) => (
              <CommandGroup key={group.label} heading={group.label}>
                {group.symbols.map((symbol) => (
                  <CommandItem
                    key={symbol.latex}
                    // Search matches the name, the command, and the glyph.
                    value={`${symbol.label} ${symbol.latex} ${symbol.preview}`}
                    onSelect={() => onInsert(symbol.latex)}
                  >
                    <span aria-hidden className="w-5 text-center text-base">
                      {symbol.preview}
                    </span>
                    <span className="shrink-0">{symbol.label}</span>
                    <CommandShortcut title={symbol.latex} className="min-w-0 truncate">
                      {symbol.latex}
                    </CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
            <CommandGroup heading="Templates">
              {MATH_TEMPLATES.map((template) => (
                <CommandItem
                  key={template.label}
                  value={`${template.label} ${template.latex}`}
                  onSelect={() => onInsert(template.latex, template.caretOffset)}
                >
                  {/* A long source (a matrix, a cases block) is cut to one line beside its name rather than
                      wrapping under it, which read as a second entry; its title keeps it whole. */}
                  <span className="shrink-0">{template.label}</span>
                  <CommandShortcut title={template.latex} className="min-w-0 truncate">
                    {template.latex}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export { MathPalette };
export type { MathPaletteProps };
