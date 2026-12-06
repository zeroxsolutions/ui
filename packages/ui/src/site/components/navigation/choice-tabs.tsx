'use client';

import { Children, type ComponentProps, isValidElement, type ReactNode } from 'react';

import { Tabs } from '../../../../registry/bases/base-ui/ui/tabs';
import { usePlatformChoice } from '../../hooks/use-platform-choice';
import type { PlatformChoice } from '../../lib/platform-choice';
import type { NativeEngine } from '../../types/native-engine';
import { PlatformChoiceFromUrl } from './platform-choice-from-url';

interface ChoiceTabsProps extends Omit<ComponentProps<typeof Tabs>, 'value' | 'defaultValue' | 'onValueChange'> {
  /** The field of the page's choice the set selects, which each content part and trigger names as a prop. */
  field: keyof PlatformChoice;
  /** The family's name, which the error for a misplaced child names. */
  family: string;
  /** The root's `data-slot`, the family's own. */
  'data-slot': string;
  /** The list of triggers drawn for `values` where the children hold no list. */
  list(values: string[]): ReactNode;
}

/** Whether `node` is an element that names `field` as a prop, as a content part and a trigger do. */
function namesField(node: ReactNode, field: string): boolean {
  return isValidElement<Record<string, unknown>>(node) && typeof node.props[field] === 'string';
}

/**
 * The root of the platform and the engine tab families: a set of tabs that selects the page's choice of
 * `field`, or its first content part where it holds none for the choice, and writes the choice on a press,
 * moving every set on the page. Its children are content parts, each naming its `field`, and at most a list
 * of triggers; it draws the list itself where they hold none. Any other child throws, since the set would
 * otherwise draw no triggers for it. A part a server component passes reaches it as a lazy reference, never
 * as the part's own function, so the parts are told apart by their props.
 */
function ChoiceTabs({ field, family, list, children, ...props }: ChoiceTabsProps): ReactNode {
  const values: string[] = [];
  let listed = false;
  for (const part of Children.toArray(children)) {
    if (typeof part === 'string' && part.trim() === '') continue;
    if (namesField(part, field)) {
      values.push((part as { props: Record<string, string> }).props[field]);
    } else if (
      isValidElement<{ children?: ReactNode }>(part) &&
      Children.toArray(part.props.children).some((trigger) => namesField(trigger, field))
    ) {
      listed = true;
    } else {
      throw new Error(`${family}: a child names no ${field}; each child is a content part or a list of triggers`);
    }
  }
  const choice = usePlatformChoice();
  const chosen = choice[field];
  const value = values.includes(chosen) ? chosen : (values[0] ?? chosen);
  // An engine set is only ever read under React Native, but a React Native panel alone in its set shows while the
  // choice is still React, under which the URL keeps no engine; so an engine press chooses React Native too.
  const choiceOf = (next: string): Partial<PlatformChoice> =>
    field === 'engine'
      ? { platform: 'react-native', engine: next as NativeEngine }
      : ({ [field]: next } as Partial<PlatformChoice>);

  return (
    <>
      <PlatformChoiceFromUrl />
      <Tabs {...props} value={value} onValueChange={(next: string) => choice.choose(choiceOf(next))}>
        {listed ? null : list(values)}
        {children}
      </Tabs>
    </>
  );
}

export { ChoiceTabs };
