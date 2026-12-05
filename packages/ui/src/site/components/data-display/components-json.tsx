'use client';

import type { ReactNode } from 'react';

import { usePlatformChoice } from '../../hooks/use-platform-choice';
import { nativeComponentsJson } from '../../lib/native-install';
import type { NativeEngine } from '../../types/native-engine';
import { PlatformChoiceFromUrl } from '../navigation/platform-choice-from-url';

import {
  SourceCodeCard,
  SourceCodeCardActions,
  SourceCodeCardCode,
  SourceCodeCardContent,
  SourceCodeCardCopy,
  SourceCodeCardFile,
  SourceCodeCardHeader,
  SourceCodeCardLanguage,
  SourceCodeCardTitle,
} from './source-code-card';

interface ComponentsJsonProps {
  /** The engine whose `components.json` it is: NativeWind names its Tailwind 3 config, Uniwind's Tailwind 4 has none. */
  engine: NativeEngine;
  /** The origin the registry is served from, which the MDX components bind. */
  origin: string;
  /** The block's classes, such as its place in the page. */
  className?: string;
}

/** A React Native app's `components.json` for `engine`, its `style` in the style the page shows. */
function ComponentsJson({ engine, origin, className }: ComponentsJsonProps): ReactNode {
  const { style } = usePlatformChoice();
  return (
    <>
      <PlatformChoiceFromUrl />
      <SourceCodeCard
        data-slot="components-json"
        code={nativeComponentsJson({ engine, style, origin })}
        language="json"
        className={className}
      >
        <SourceCodeCardHeader>
          <SourceCodeCardTitle>
            <SourceCodeCardLanguage>json</SourceCodeCardLanguage>
            <SourceCodeCardFile>components.json</SourceCodeCardFile>
          </SourceCodeCardTitle>
          <SourceCodeCardActions>
            <SourceCodeCardCopy />
          </SourceCodeCardActions>
        </SourceCodeCardHeader>
        <SourceCodeCardContent>
          <SourceCodeCardCode />
        </SourceCodeCardContent>
      </SourceCodeCard>
    </>
  );
}

export { ComponentsJson };
