import { House, Search, User } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  TabBar,
  TabBarIcon,
  TabBarIndicator,
  TabBarItem,
  TabBarLabel,
} from '@/registry/bases/base-ui/components/navigation/tab-bar';
import { Card } from '@/registry/bases/base-ui/ui/card';

const DESTINATIONS = [
  { id: 'home', label: 'Home', icon: <House /> },
  { id: 'search', label: 'Search', icon: <Search /> },
  { id: 'profile', label: 'Profile', icon: <User /> },
];

/** A tab bar with `labels="none"`: only the icons show, and each label still names its link. */
function TabBarIconsOnlyDemo(): ReactNode {
  return (
    <Card className="relative h-40 w-full max-w-sm contain-layout">
      <div className="fixed inset-x-0 bottom-0 z-50">
        <TabBar aria-label="Sections" labels="none">
          {DESTINATIONS.map((destination, index) => (
            <TabBarItem key={destination.id} href={`#${destination.id}`} active={index === 0}>
              <TabBarIndicator>
                <TabBarIcon>{destination.icon}</TabBarIcon>
              </TabBarIndicator>
              <TabBarLabel>{destination.label}</TabBarLabel>
            </TabBarItem>
          ))}
        </TabBar>
      </div>
    </Card>
  );
}

export { TabBarIconsOnlyDemo };
