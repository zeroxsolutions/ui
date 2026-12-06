'use client';

import {
  AudioWaveform,
  BadgeCheck,
  Bell,
  BookOpen,
  Bot,
  ChevronRight,
  ChevronsUpDown,
  Command,
  CreditCard,
  Folder,
  Forward,
  Frame,
  GalleryVerticalEnd,
  LogOut,
  Map as MapIcon,
  MoreHorizontal,
  PieChart,
  Plus,
  Settings2,
  Sparkles,
  SquareTerminal,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/registry/bases/base-ui/ui/avatar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/registry/bases/base-ui/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/registry/bases/base-ui/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/registry/bases/base-ui/ui/sidebar';

const data = {
  user: {
    name: 'shadcn',
    email: 'm@example.com',
    avatar: 'https://github.com/shadcn.png',
  },
  teams: [
    { name: 'Acme Inc', logo: GalleryVerticalEnd, plan: 'Enterprise' },
    { name: 'Acme Corp.', logo: AudioWaveform, plan: 'Startup' },
    { name: 'Evil Corp.', logo: Command, plan: 'Free' },
  ],
  navMain: [
    {
      title: 'Playground',
      icon: SquareTerminal,
      isActive: true,
      items: [{ title: 'History' }, { title: 'Starred' }, { title: 'Settings' }],
    },
    {
      title: 'Models',
      icon: Bot,
      items: [{ title: 'Genesis' }, { title: 'Explorer' }, { title: 'Quantum' }],
    },
    {
      title: 'Documentation',
      icon: BookOpen,
      items: [{ title: 'Introduction' }, { title: 'Get Started' }, { title: 'Tutorials' }, { title: 'Changelog' }],
    },
    {
      title: 'Settings',
      icon: Settings2,
      items: [{ title: 'General' }, { title: 'Team' }, { title: 'Billing' }, { title: 'Limits' }],
    },
  ],
  projects: [
    { name: 'Design Engineering', icon: Frame },
    { name: 'Sales & Marketing', icon: PieChart },
    { name: 'Travel', icon: MapIcon },
  ],
};

interface Team {
  name: string;
  logo: LucideIcon;
  plan: string;
}

/** The header's menu of teams, which picks the team the sidebar shows. */
function SidebarDemoTeamSwitcher({ teams }: { teams: Team[] }): ReactNode {
  const { isMobile } = useSidebar();
  const [activeTeam, setActiveTeam] = useState(teams[0]);

  if (!activeTeam) return null;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
            <activeTeam.logo />
            <div className="grid flex-1 text-left">
              <span className="truncate leading-tight font-medium">{activeTeam.name}</span>
              <span className="truncate text-xs leading-tight">{activeTeam.plan}</span>
            </div>
            <ChevronsUpDown className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-56" align="start" side={isMobile ? 'bottom' : 'right'}>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Teams</DropdownMenuLabel>
              {teams.map((team, index) => (
                <DropdownMenuItem key={team.name} onClick={() => setActiveTeam(team)}>
                  <team.logo />
                  {team.name}
                  <DropdownMenuShortcut>{'\u2318' + String(index + 1)}</DropdownMenuShortcut>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <Plus />
                Add team
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

interface NavItem {
  title: string;
  icon: LucideIcon;
  isActive?: boolean;
  items: { title: string }[];
}

/** One section of the main navigation, which opens on its pages. */
function SidebarDemoNavMainItem({ item }: { item: NavItem }): ReactNode {
  const [open, setOpen] = useState(item.isActive === true);
  return (
    <Collapsible open={open} onOpenChange={setOpen} render={<SidebarMenuItem />}>
      <CollapsibleTrigger render={<SidebarMenuButton tooltip={item.title} />}>
        <item.icon />
        <span>{item.title}</span>
        <ChevronRight className={open ? 'ml-auto rotate-90' : 'ml-auto'} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {item.items.map((subItem) => (
            <SidebarMenuSubItem key={subItem.title}>
              <SidebarMenuSubButton href="#">{subItem.title}</SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** The Platform group: the main navigation's sections. */
function SidebarDemoNavMain({ items }: { items: NavItem[] }): ReactNode {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarDemoNavMainItem key={item.title} item={item} />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

/** The Projects group, each project with a menu of its actions; hidden while the sidebar is a rail of icons. */
function SidebarDemoNavProjects({ projects }: { projects: { name: string; icon: LucideIcon }[] }): ReactNode {
  const { isMobile, state } = useSidebar();

  if (state === 'collapsed' && !isMobile) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Projects</SidebarGroupLabel>
      <SidebarMenu>
        {projects.map((item) => (
          <SidebarMenuItem key={item.name}>
            <SidebarMenuButton>
              <item.icon />
              <span>{item.name}</span>
            </SidebarMenuButton>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuAction showOnHover aria-label="More" />}>
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-48"
                side={isMobile ? 'bottom' : 'right'}
                align={isMobile ? 'end' : 'start'}
              >
                <DropdownMenuItem>
                  <Folder />
                  View Project
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Forward />
                  Share Project
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Trash2 />
                  Delete Project
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        ))}
        <SidebarMenuItem>
          <SidebarMenuButton>
            <MoreHorizontal />
            <span>More</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}

/** The user's picture, or their initials while it loads. */
function SidebarDemoUserAvatar({ name, avatar }: { name: string; avatar: string }): ReactNode {
  return (
    <Avatar size="sm">
      <AvatarImage src={avatar} alt={name} />
      <AvatarFallback>CN</AvatarFallback>
    </Avatar>
  );
}

/** The user who is signed in, and the menu of their account. */
function SidebarDemoNavUser({ user }: { user: typeof data.user }): ReactNode {
  const { isMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
            <SidebarDemoUserAvatar name={user.name} avatar={user.avatar} />
            <div className="grid flex-1 text-left">
              <span className="truncate leading-tight font-medium">{user.name}</span>
              <span className="truncate text-xs leading-tight">{user.email}</span>
            </div>
            <ChevronsUpDown className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-56" side={isMobile ? 'bottom' : 'right'} align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <div className="flex items-center gap-2 text-left">
                  <SidebarDemoUserAvatar name={user.name} avatar={user.avatar} />
                  <div className="grid flex-1">
                    <span className="truncate leading-tight font-medium">{user.name}</span>
                    <span className="truncate text-xs leading-tight">{user.email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <Sparkles />
                Upgrade to Pro
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <BadgeCheck />
                Account
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CreditCard />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Bell />
                Notifications
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <LogOut />
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/**
 * A workspace's sidebar that folds to a rail of icons: a team switcher, the main navigation's sections, the
 * projects and the signed-in user, beside a page whose header holds the trigger.
 */
function SidebarDemo(): ReactNode {
  return (
    // Upstream's sidebar is fixed to the viewport; in the preview it sits in a frame of its own, beside the page.
    <SidebarProvider className="relative h-[560px] min-h-0">
      <Sidebar collapsible="icon" className="absolute h-full">
        <SidebarHeader>
          <SidebarDemoTeamSwitcher teams={data.teams} />
        </SidebarHeader>
        <SidebarContent>
          <SidebarDemoNavMain items={data.navMain} />
          <SidebarDemoNavProjects projects={data.projects} />
        </SidebarContent>
        <SidebarFooter>
          <SidebarDemoNavUser user={data.user} />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 px-4 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <SidebarTrigger />
        </header>
      </SidebarInset>
    </SidebarProvider>
  );
}

export { SidebarDemo };
