import type { ReactNode } from 'react';

import {
  SourceCodeCard,
  SourceCodeCardActions,
  SourceCodeCardCode,
  SourceCodeCardContent,
  SourceCodeCardCopy,
  SourceCodeCardFile,
  SourceCodeCardHeader,
  SourceCodeCardLanguage,
  SourceCodeCardLineNumbers,
  SourceCodeCardTitle,
} from './source-code-card';

interface NativeDemoSourceProps {
  /** A demo in native-ui's examples, such as `button-demo`. */
  name: string;
  /**
   * The demo's source, its language and its lines, packed by `packHighlightLines`, which `remarkNativeDemoSource`
   * and `rehypeDocsCode` set as the page compiles. A page that compiled without them throws.
   */
  code?: string;
  language?: string;
  lines?: string;
  /** The card's classes, such as its place in the page. */
  className?: string;
}

/** A React Native demo's source, as a code card titled with its file. */
function NativeDemoSource({ name, code, language = 'tsx', lines, className }: NativeDemoSourceProps): ReactNode {
  if (code === undefined) throw new Error(`NativeDemoSource: "${name}" has no source; the page compiled without it`);
  return (
    <SourceCodeCard
      data-slot="native-demo-source"
      code={code}
      language={language}
      lines={lines ?? 'null'}
      className={className}
    >
      <SourceCodeCardHeader>
        <SourceCodeCardTitle>
          <SourceCodeCardLanguage>{language}</SourceCodeCardLanguage>
          <SourceCodeCardFile>{`${name}.tsx`}</SourceCodeCardFile>
        </SourceCodeCardTitle>
        <SourceCodeCardActions>
          <SourceCodeCardCopy />
        </SourceCodeCardActions>
      </SourceCodeCardHeader>
      <SourceCodeCardContent>
        <SourceCodeCardLineNumbers />
        <SourceCodeCardCode />
      </SourceCodeCardContent>
    </SourceCodeCard>
  );
}

export { NativeDemoSource };
