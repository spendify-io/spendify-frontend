"use client";

import { LayoutGroup } from "motion/react";
import { ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { AccountMenu, UserAvatar } from "@/components/account-menu";
import { SlidingPill } from "@/components/motion/sliding-pill";
import { useSession } from "@/components/session-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useApprovalInbox } from "@/hooks/use-agent-chat";
import { appNav, isActivePath, settingsNav, type AppNavLink } from "@/lib/site";
import { displayName } from "@/lib/user";
import { WorkspaceSwitcher } from "./workspace-switcher";

/** The selected item draws no background of its own: the pill behind it does. */
const navButtonClass =
  "isolate data-active:bg-transparent data-active:hover:bg-transparent data-active:[&_svg]:text-primary";

function NavItem({
  item,
  active,
  onNavigate,
  count,
}: {
  item: AppNavLink;
  active: boolean;
  onNavigate: () => void;
  /** Shown beside the title when above zero, e.g. actions waiting in the inbox. */
  count?: number;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={active}
        tooltip={item.title}
        className={navButtonClass}
        render={<Link href={item.href} onClick={onNavigate} />}
      >
        {active && (
          <SlidingPill
            layoutId="sidebar-active"
            className="bg-card shadow-[0_0_0_1px_var(--sidebar-border)]"
          />
        )}
        <item.icon />
        <span>{item.title}</span>
      </SidebarMenuButton>
      {count ? (
        <SidebarMenuBadge>
          {count}
          <span className="sr-only"> waiting</span>
        </SidebarMenuBadge>
      ) : null}
    </SidebarMenuItem>
  );
}

function SidebarUser() {
  const { user } = useSession();
  const { isMobile } = useSidebar();
  return (
    <AccountMenu
      user={user}
      side={isMobile ? "top" : "right"}
      align="end"
      trigger={
        <SidebarMenuButton size="lg" className="data-popup-open:bg-sidebar-accent">
          <UserAvatar user={user} className="rounded-lg after:rounded-lg *:rounded-lg" />
          <span className="grid min-w-0 flex-1 leading-tight">
            <span className="truncate font-medium">{displayName(user)}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
          <ChevronsUpDown className="ml-auto text-muted-foreground" />
        </SidebarMenuButton>
      }
    />
  );
}

const settings = settingsNav[0];

export function AppSidebar() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const inbox = useApprovalInbox();
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <Suspense fallback={<SidebarMenuSkeleton showIcon className="h-12" />}>
              <WorkspaceSwitcher />
            </Suspense>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      {/* One group, so the pill slides between the main pages and Settings. */}
      <LayoutGroup id="sidebar-nav">
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {appNav.map((item) => (
                  <NavItem
                    key={item.href}
                    item={item}
                    active={isActivePath(pathname, item.href)}
                    onNavigate={closeOnMobile}
                    count={item.href === "/dashboard/inbox" ? inbox.data?.total : undefined}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <NavItem
              item={settings}
              active={isActivePath(pathname, settings.href)}
              onNavigate={closeOnMobile}
            />
            <SidebarMenuItem>
              <Suspense fallback={<SidebarMenuSkeleton showIcon className="h-12" />}>
                <SidebarUser />
              </Suspense>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </LayoutGroup>
      <SidebarRail />
    </Sidebar>
  );
}
