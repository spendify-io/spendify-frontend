import { AgentPanel } from "@/components/agent/agent-panel";
import { AgentProvider } from "@/components/agent/agent-provider";
import { AgentToggle } from "@/components/agent/agent-toggle";
import { QueryProvider } from "@/components/query-provider";
import { SessionProvider } from "@/components/session-provider";
import { AppBreadcrumb } from "@/components/shell/app-breadcrumb";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { CommandMenu } from "@/components/shell/command-menu";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getSession } from "@/lib/session";

export default function ProductLayout({ children }: LayoutProps<"/dashboard">) {
  // Not awaited: the shell renders now and session consumers stream in
  // behind their own <Suspense> boundaries.
  const sessionPromise = getSession();

  return (
    <SessionProvider sessionPromise={sessionPromise}>
      <QueryProvider>
        <AgentProvider>
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
              <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-md md:px-6">
                <SidebarTrigger className="-ml-1" />
                <Separator orientation="vertical" className="mr-1 data-vertical:h-4 data-vertical:self-center" />
                <AppBreadcrumb />
                <div className="ml-auto flex items-center gap-2">
                  <CommandMenu />
                  <AgentToggle />
                </div>
              </header>
              <div className="flex flex-1">
                <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10">{children}</div>
                <AgentPanel />
              </div>
            </SidebarInset>
          </SidebarProvider>
        </AgentProvider>
      </QueryProvider>
    </SessionProvider>
  );
}
