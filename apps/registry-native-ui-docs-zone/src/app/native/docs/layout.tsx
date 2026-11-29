import type { ReactNode } from 'react';

import { NativeDocsLayoutPage } from '@zeroxsolutions/native-ui-docs-web/pages/native-docs-layout-page';
import { nativePageGroups } from '@/lib/native-source';

export default function NativeDocsLayout({ children }: { children: ReactNode }): ReactNode {
  const groups = { nativewind: nativePageGroups('nativewind'), uniwind: nativePageGroups('uniwind') };
  return <NativeDocsLayoutPage groups={groups}>{children}</NativeDocsLayoutPage>;
}
