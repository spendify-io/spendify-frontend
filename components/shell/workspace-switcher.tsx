"use client";

import { Check, ChevronsUpDown, Plus, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/session-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import type { WorkspaceSummary } from "@/lib/contracts/auth";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<WorkspaceSummary["kind"], string> = {
  PERSONAL: "Personal",
  TEAM: "Team",
};

function WorkspaceMark({ workspace, className }: { workspace: WorkspaceSummary; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground",
        className,
      )}
    >
      {workspace.name.trim().charAt(0).toUpperCase() || "S"}
    </span>
  );
}

/**
 * The workspace this session works in, with the others the user belongs to.
 * Everyone has one personal workspace today; switching arrives with teams.
 */
export function WorkspaceSwitcher() {
  const { workspaces, activeWorkspace } = useSession();
  const { isMobile, setOpenMobile } = useSidebar();
  const router = useRouter();

  const openPreferences = () => {
    if (isMobile) setOpenMobile(false);
    router.push("/dashboard/settings/preferences");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            size="lg"
            className="data-popup-open:bg-sidebar-accent"
            aria-label={`Workspace: ${activeWorkspace.name}`}
          />
        }
      >
        <WorkspaceMark workspace={activeWorkspace} />
        <span className="grid min-w-0 flex-1 text-left leading-tight">
          <span className="truncate font-medium">{activeWorkspace.name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {KIND_LABEL[activeWorkspace.kind]} workspace
          </span>
        </span>
        <ChevronsUpDown className="ml-auto text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={isMobile ? "bottom" : "right"}
        align="start"
        sideOffset={4}
        className="w-64"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
          {workspaces.map((workspace) => {
            const active = workspace.id === activeWorkspace.id;
            return (
              <DropdownMenuItem key={workspace.id} disabled={!active} className="gap-2 p-2">
                <WorkspaceMark workspace={workspace} className="size-6 rounded-md text-xs" />
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate">{workspace.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {workspace.baseCurrency}, {workspace.timezone}
                  </span>
                </span>
                {active && <Check className="text-primary" aria-label="Current workspace" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="gap-2 p-2" onClick={openPreferences}>
          <SlidersHorizontal />
          Currency and time zone
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 p-2" disabled>
          <Plus />
          <span className="grid leading-tight">
            New team workspace
            <span className="text-xs text-muted-foreground">Not available yet</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
