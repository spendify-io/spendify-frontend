"use client";

import { ChevronsUpDown, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { AccountMenu, UserAvatar } from "@/components/account-menu";
import { Logo } from "@/components/logo";
import { useSession } from "@/components/session-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { appNav, isActivePath } from "@/lib/site";
import { displayName } from "@/lib/user";

const activeClass =
  "data-active:bg-accent data-active:text-accent-foreground data-active:hover:bg-accent";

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
          <ChevronsUpDown className="ml-auto" />
        </SidebarMenuButton>
      }
    />
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="group-data-[collapsible=icon]:p-1!"
              render={<Link href="/app/dashboard" onClick={closeOnMobile} />}
            >
              <Logo className="h-6! w-auto! shrink-0 group-data-[collapsible=icon]:h-5!" />
              <span className="text-lg font-bold tracking-tight">Spendify</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {appNav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActivePath(pathname, item.href)}
                    tooltip={item.title}
                    className={activeClass}
                    render={<Link href={item.href} onClick={closeOnMobile} />}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={isActivePath(pathname, "/app/settings")}
              tooltip="Settings"
              className={activeClass}
              render={<Link href="/app/settings" onClick={closeOnMobile} />}
            >
              <Settings />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <Suspense fallback={<SidebarMenuSkeleton showIcon />}>
              <SidebarUser />
            </Suspense>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
