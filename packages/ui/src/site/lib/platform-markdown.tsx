import { asMarkdown } from 'fumadocs-core/server';
import { Children, isValidElement, type ReactNode } from 'react';

import { DOCS_PLATFORM_LABELS } from '../constants/docs-platforms';
import { NATIVE_ENGINE_LABELS, NATIVE_ENGINES } from '../constants/native-engines';
import { DEFAULT_PLATFORM_STYLE } from '../constants/platform-styles';
import type { DocsPlatform } from '../types/docs-platform';
import type { NativeEngine } from '../types/native-engine';
import { nativeAddCommands, nativeComponentsJson } from './native-install';

interface PlatformTabProps {
  platform: DocsPlatform;
  children?: ReactNode;
}

interface EngineTabProps {
  engine: NativeEngine;
  children?: ReactNode;
}

/** The `props` of each of `children` that names `key`, in order. */
function tabsOf<Props extends object>(children: ReactNode, key: keyof Props): Props[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<Props>(child) && child.props[key] ? [child.props] : [],
  );
}

/**
 * The Markdown form of the MDX components a page's React Native content uses, for its `.md`, Copy page and
 * `llms.txt`, handed to `pageMarkdown`: every platform's tab and every engine's under a bold label, so the headings inside a tab keep the web page's outline,
 * since a Markdown reader has no tabs to press, with the install in the default style. Each one calls `asMarkdown()`,
 * without which `renderToMarkdown` prints the component back as its JSX.
 */
export function platformMarkdownComponents({ origin }: { origin: string }) {
  const style = DEFAULT_PLATFORM_STYLE.web;

  return {
    PlatformTabs: ({ children }: { children?: ReactNode }): ReactNode => {
      asMarkdown();
      return tabsOf<PlatformTabProps>(children, 'platform').map((tab) => [
        `\n**${DOCS_PLATFORM_LABELS[tab.platform]}**\n\n`,
        tab.children,
        '\n\n',
      ]);
    },
    PlatformTab: ({ children }: PlatformTabProps): ReactNode => {
      asMarkdown();
      return children;
    },
    EngineTabs: ({ children }: { children?: ReactNode }): ReactNode => {
      asMarkdown();
      return tabsOf<EngineTabProps>(children, 'engine').map((tab) => [
        `\n**${NATIVE_ENGINE_LABELS[tab.engine]}**\n\n`,
        tab.children,
        '\n\n',
      ]);
    },
    EngineTab: ({ children }: EngineTabProps): ReactNode => {
      asMarkdown();
      return children;
    },
    NativeAddCommand: ({ name }: { name: string }): ReactNode => {
      asMarkdown();
      return NATIVE_ENGINES.map((engine) => {
        const commands = nativeAddCommands(name, { engine, style, origin });
        return [
          `\n**${NATIVE_ENGINE_LABELS[engine]}**\n\n`,
          `\`\`\`bash\n${commands.registry}\n\`\`\`\n\n`,
          'Or by its URL, for an app without the `@zui` entry in `components.json`:\n\n',
          `\`\`\`bash\n${commands.url}\n\`\`\`\n\n`,
        ];
      });
    },
    ComponentsJson: ({ engine }: { engine: NativeEngine }): ReactNode => {
      asMarkdown();
      return `\n\`\`\`json title="components.json"\n${nativeComponentsJson({ engine, style, origin })}\n\`\`\`\n\n`;
    },
    // `code` is the demo's source, which `remarkNativeDemoSource` gives the element as the page compiles.
    NativeDemoSource: ({ name, code }: { name: string; code?: string }): ReactNode => {
      asMarkdown();
      if (code === undefined)
        throw new Error(`NativeDemoSource: "${name}" has no source; the page compiled without it`);
      return `\n\`\`\`tsx title="${name}.tsx"\n${code}\n\`\`\`\n\n`;
    },
  };
}
