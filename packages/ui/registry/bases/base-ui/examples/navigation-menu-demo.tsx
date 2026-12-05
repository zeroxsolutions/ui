import { CircleAlert, CircleCheck, CircleDashed } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/registry/bases/base-ui/ui/navigation-menu';

const COMPONENTS = [
  {
    title: 'Alert Dialog',
    description: 'A modal dialog that interrupts the user with important content and expects a response.',
  },
  {
    title: 'Hover Card',
    description: 'For sighted users to preview content available behind a link.',
  },
  {
    title: 'Progress',
    description:
      'Displays an indicator showing the completion progress of a task, typically displayed as a progress bar.',
  },
  {
    title: 'Scroll-area',
    description: 'Visually or semantically separates content.',
  },
  {
    title: 'Tabs',
    description: 'A set of layered sections of content, known as tab panels, that are displayed one at a time.',
  },
  {
    title: 'Tooltip',
    description:
      'A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.',
  },
] as const;

/** One link of a menu's list: its title over a description cut to two lines. */
function NavigationMenuDemoListItem({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <li>
      <NavigationMenuLink href="#">
        <div className="flex flex-col gap-1">
          <div className="leading-none font-medium">{title}</div>
          <div className="text-muted-foreground line-clamp-2">{children}</div>
        </div>
      </NavigationMenuLink>
    </li>
  );
}

/** A site's menu: Getting started, Components and With Icon open lists of links, and Docs is a link of its own. */
function NavigationMenuDemo(): ReactNode {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Getting started</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="w-96 max-w-full">
              <NavigationMenuDemoListItem title="Introduction">
                Re-usable components built with Tailwind CSS.
              </NavigationMenuDemoListItem>
              <NavigationMenuDemoListItem title="Installation">
                How to install dependencies and structure your app.
              </NavigationMenuDemoListItem>
              <NavigationMenuDemoListItem title="Typography">
                Styles for headings, paragraphs, lists...etc
              </NavigationMenuDemoListItem>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem className="hidden md:flex">
          <NavigationMenuTrigger>Components</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-[400px] max-w-full gap-2 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
              {COMPONENTS.map((component) => (
                <NavigationMenuDemoListItem key={component.title} title={component.title}>
                  {component.description}
                </NavigationMenuDemoListItem>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>With Icon</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="w-[200px]">
              <li>
                <NavigationMenuLink href="#">
                  <CircleAlert />
                  Backlog
                </NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#">
                  <CircleDashed />
                  To Do
                </NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#">
                  <CircleCheck />
                  Done
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#" className={navigationMenuTriggerStyle()}>
            Docs
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

export { NavigationMenuDemo };
