import type { ReactNode } from 'react';

import {
  ComponentPreview,
  ComponentPreviewCaption,
} from '@zeroxsolutions/ui/registry/bases/base-ui/components/layout/component-preview';
import { SourceCodeCard } from '@zeroxsolutions/ui/site/components/data-display/source-code-card';
import { HomeGrid } from '@zeroxsolutions/ui/site/components/general/home-grid';
import { HomeShader } from '@zeroxsolutions/ui/site/components/general/home-shader';
import { DEFAULT_NATIVE_ENGINE } from '@zeroxsolutions/ui/site/constants/native-engines';
import { buttonVariants } from '@zeroxsolutions/ui/registry/bases/base-ui/ui/button';

import { EngineTabs, EngineTabsItem } from '../components/data-display/engine-tabs';
import { NativePreviewFrame } from '../components/data-display/native-preview-frame';
import { NativeRegistryEntry } from '../components/data-display/native-registry-entry';
import { NativeEngineLink } from '../components/navigation/native-engine-link';
import { nativeComponentsRoute, nativeDocsPageRoute } from '../routes';

/** The components the native home page draws live, by registry name; each draws its `<name>-demo`. */
const NATIVE_HOME_ITEMS = ['button', 'card', 'input-otp', 'switch', 'password-input', 'tab-bar'];

/** The item the hero and the install steps add. */
const NATIVE_HOME_INSTALL_ITEM = 'password-input';

const NATIVE_HOME_INSTALL_COMMAND = `pnpm dlx shadcn@latest add @zui/${NATIVE_HOME_INSTALL_ITEM}`;

interface NativeHomePageProps {
  /** The native component page of the item `name`, under the default engine; `undefined` where none is written. */
  componentPage(name: string): { title: string; url: string } | undefined;
  /** The origin the registry is served from, which the `@zui` entry names. */
  origin: string;
}

/**
 * The native registry's home page: the hero, a few components live, and how an item installs. Throws
 * where a component it draws has no native page, so the link fails the build.
 */
function NativeHomePage({ componentPage, origin }: NativeHomePageProps): ReactNode {
  const items = NATIVE_HOME_ITEMS.map((name) => {
    const page = componentPage(name);
    if (!page) throw new Error(`NativeHomePage: "${name}" has no native component page`);
    return { name, ...page };
  });

  return (
    <div data-slot="native-home-page" className="flex flex-col gap-24 pb-24">
      <section className="relative isolate">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <HomeShader />
        </div>
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-6 pt-24 pb-16 text-center">
          <h1 className="animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-backwards text-4xl font-semibold tracking-tight text-balance delay-0 duration-200 ease-out motion-reduce:animate-none">
            Composed React Native components for shadcn, on NativeWind or Uniwind.
          </h1>
          <p className="animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-backwards text-muted-foreground text-lg text-pretty delay-75 duration-200 ease-out motion-reduce:animate-none">
            Add the @zui registry to your Expo app&apos;s components.json, then install any item with the shadcn CLI.
            The code it writes is yours.
          </p>
          <div className="animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-backwards flex flex-wrap justify-center gap-3 delay-150 duration-200 ease-out motion-reduce:animate-none">
            <NativeEngineLink
              href={nativeComponentsRoute.build({
                engine: DEFAULT_NATIVE_ENGINE,
              })}
              className={buttonVariants()}
            >
              Browse components
            </NativeEngineLink>
            <NativeEngineLink
              href={nativeDocsPageRoute.build({ slug: 'installation' })}
              className={buttonVariants({ variant: 'outline' })}
            >
              Get started
            </NativeEngineLink>
          </div>
          <div className="animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-backwards w-full text-left delay-200 duration-200 ease-out motion-reduce:animate-none">
            <SourceCodeCard code={NATIVE_HOME_INSTALL_COMMAND} language="bash" />
          </div>
        </div>
      </section>

      <section aria-labelledby="native-home-items" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6">
        <h2 id="native-home-items" className="text-2xl font-semibold tracking-tight">
          Components
        </h2>
        <HomeGrid>
          {items.map((item) => (
            <ComponentPreview key={item.name} className="h-full">
              {/* Takes the row's height, so every caption in a row sits on one line. */}
              <div className="flex-1">
                <NativePreviewFrame engine={DEFAULT_NATIVE_ENGINE} demo={`${item.name}-demo`} />
              </div>
              <ComponentPreviewCaption>
                <NativeEngineLink href={item.url} className="underline underline-offset-4">
                  {item.title}
                </NativeEngineLink>
              </ComponentPreviewCaption>
            </ComponentPreview>
          ))}
        </HomeGrid>
      </section>

      <section aria-labelledby="native-home-install" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6">
        <h2 id="native-home-install" className="text-2xl font-semibold tracking-tight">
          How it installs
        </h2>
        <ol className="flex flex-col gap-6">
          <li className="flex flex-col gap-3">
            <h3 className="font-medium">1. Add the @zui registry to components.json</h3>
            <EngineTabs className="mt-6">
              <EngineTabsItem engine="nativewind">
                <NativeRegistryEntry engine="nativewind" origin={origin} />
              </EngineTabsItem>
              <EngineTabsItem engine="uniwind">
                <NativeRegistryEntry engine="uniwind" origin={origin} />
              </EngineTabsItem>
            </EngineTabs>
          </li>
          <li className="flex flex-col gap-3">
            <h3 className="font-medium">2. Add an item with the shadcn CLI</h3>
            <SourceCodeCard code={NATIVE_HOME_INSTALL_COMMAND} language="bash" />
          </li>
          <li className="flex flex-col gap-3">
            <h3 className="font-medium">3. The CLI writes it into your app</h3>
            <SourceCodeCard code="components/data-entry/password-input.tsx" language="text" />
          </li>
          <li className="flex flex-col gap-3">
            <h3 className="font-medium">4. Import it and compose</h3>
            <SourceCodeCard
              code={[
                "import { PasswordInput, PasswordInputInput, PasswordInputToggle } from '@/components/data-entry/password-input';",
                "import { InputGroupAddon } from '@/components/ui/input-group';",
                '',
                '<PasswordInput>',
                '  <PasswordInputInput aria-label="Password" autoComplete="current-password" />',
                '  <InputGroupAddon align="inline-end">',
                '    <PasswordInputToggle />',
                '  </InputGroupAddon>',
                '</PasswordInput>',
              ].join('\n')}
              language="tsx"
            />
          </li>
        </ol>
      </section>
    </div>
  );
}

export { NativeHomePage };
