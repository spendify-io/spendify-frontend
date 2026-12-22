import type { z } from "zod";
import type { WorkspaceSummary } from "@/lib/contracts/auth";
import type { UpdateWorkspaceInput } from "@/lib/contracts/workspaces";
import { api } from "./client";

export const workspacesApi = {
  /** Changes the active workspace's home currency or time zone. */
  updateCurrent: (input: z.input<typeof UpdateWorkspaceInput>) =>
    api<WorkspaceSummary>("/api/workspaces/current", { method: "PATCH", json: input }),
};
