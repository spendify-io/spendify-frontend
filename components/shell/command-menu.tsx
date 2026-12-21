"use client";

import {
  Moon,
  Plus,
  Search,
  SquarePen,
  Sun,
  MessagesSquare,
} from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  useAgentChatContext,
  useAgentPanel,
  useAgentSelectionValue,
} from "@/components/agent/agent-provider";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { pendingApprovals } from "@/lib/agent/chat-state";
import { MAX_MESSAGE, pageContext } from "@/lib/agent/page-context";
import { appNav, settingsNav, type AppNavLink } from "@/lib/site";
import { cn } from "@/lib/utils";

const noSubscribe = () => () => {};

interface Action {
  id: string;
  label: string;
  keywords: string;
  icon: ReactNode;
  shortcut?: string;
  disabled?: boolean;
  perform: () => void;
}

/** ⌘K on Apple devices, Ctrl K elsewhere. */
function useShortcutLabel(): string {
  const mac = useSyncExternalStore(
    noSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => true,
  );
  return mac ? "⌘K" : "Ctrl K";
}

const pages: AppNavLink[] = [...appNav, ...settingsNav];

/**
 * Search or ask, from anywhere in the product: jump to a page, run an
 * action, or hand what was typed to the assistant. ⌘K or Ctrl+K opens it.
 */
export function CommandMenu({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const shortcut = useShortcutLabel();
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const panel = useAgentPanel();
  const chat = useAgentChatContext();
  const selection = useAgentSelectionValue();

  const busy =
    chat.state.phase !== "idle" || pendingApprovals(chat.state).length > 0;
  const question = query.trim().slice(0, MAX_MESSAGE);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery("");
  };

  /** Closes the menu, then runs the command. */
  const run = (command: () => void) => () => {
    onOpenChange(false);
    command();
  };

  const ask = run(() => {
    panel.setOpen(true);
    void chat.send(question, pageContext(pathname, selection));
  });

  const actions: Action[] = [
    {
      id: "add-transaction",
      label: "Add a transaction",
      keywords: "new expense income spend",
      icon: <Plus />,
      perform: () => router.push("/dashboard/transactions?new=1"),
    },
    {
      id: "new-chat",
      label: "New assistant chat",
      keywords: "conversation",
      icon: <SquarePen />,
      disabled: chat.state.phase === "streaming",
      perform: () => {
        chat.newChat();
        panel.setOpen(true);
      },
    },
    {
      id: "open-assistant",
      label: "Open the assistant",
      keywords: "chat panel copilot",
      icon: <MessagesSquare />,
      shortcut: shortcut.replace("K", "J"),
      perform: () => panel.setOpen(true),
    },
    {
      id: "toggle-theme",
      label: resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode",
      keywords: "theme appearance dark light",
      icon: resolvedTheme === "dark" ? <Sun /> : <Moon />,
      perform: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
    },
  ];
  const needle = question.toLowerCase();
  const matches = (text: string) => !needle || text.toLowerCase().includes(needle);
  const matchingPages = pages.filter((page) => matches(page.title));
  const matchingActions = actions.filter((action) => matches(`${action.label} ${action.keywords}`));

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="Meta+K Control+K"
        className={cn(
          "justify-start gap-2 bg-card text-muted-foreground shadow-none max-sm:size-8 max-sm:px-0 max-sm:justify-center sm:w-56 lg:w-72",
          className,
        )}
      >
        <Search />
        <span className="max-sm:sr-only">Search or ask…</span>
        <Kbd className="ml-auto max-sm:hidden">{shortcut}</Kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Search or ask"
        description="Go to a page, run an action, or ask the assistant"
        className="sm:max-w-xl"
      >
        {/* Filtered here, not by cmdk, so matches come first and asking comes last. */}
        <Command shouldFilter={false} loop>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Go to a page, run an action, or ask…"
          />
          <CommandList className="max-h-96">
            {matchingPages.length > 0 && (
              <CommandGroup heading="Go to">
                {matchingPages.map((page) => (
                  <CommandItem
                    key={page.href}
                    value={`go ${page.href}`}
                    onSelect={run(() => router.push(page.href))}
                  >
                    <page.icon />
                    {page.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {matchingActions.length > 0 && (
              <>
                {matchingPages.length > 0 && <CommandSeparator />}
                <CommandGroup heading="Actions">
                  {matchingActions.map((action) => (
                    <CommandItem
                      key={action.id}
                      value={action.id}
                      disabled={action.disabled}
                      onSelect={run(action.perform)}
                    >
                      {action.icon}
                      {action.label}
                      {action.shortcut && <CommandShortcut>{action.shortcut}</CommandShortcut>}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
            {question && (
              <>
                {(matchingPages.length > 0 || matchingActions.length > 0) && <CommandSeparator />}
                <CommandGroup heading="Assistant">
                  <CommandItem value="ask-assistant" disabled={busy} onSelect={ask}>
                    <MessagesSquare />
                    <span className="min-w-0 flex-1 truncate">
                      Ask: <span className="text-muted-foreground">{question}</span>
                    </span>
                    {busy && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        Busy with a reply
                      </span>
                    )}
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
