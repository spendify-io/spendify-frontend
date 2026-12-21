"use client";

import { ChevronRight, MessagesSquare } from "lucide-react";
import { useAgentPanel } from "@/components/agent/agent-provider";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";

/** A first-steps row that opens the assistant panel. */
export function AskAssistantItem() {
  const { setOpen } = useAgentPanel();
  return (
    <Item
      variant="outline"
      className="bg-card"
      render={<button type="button" className="text-left" onClick={() => setOpen(true)} />}
    >
      <ItemMedia variant="icon">
        <MessagesSquare />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>Ask the assistant</ItemTitle>
        <ItemDescription>
          Ask about your spending, or have it add and tidy transactions for you.
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <ChevronRight className="size-4 text-muted-foreground" />
      </ItemActions>
    </Item>
  );
}
