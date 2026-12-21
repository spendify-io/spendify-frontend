import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkspacePreferences } from "@/components/settings/workspace-preferences";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Preferences" };

export default function PreferencesPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Preferences</h1>
      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Workspace</h2>
          </CardTitle>
          <CardDescription>Shared by everyone in this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={
              <div className="flex flex-col gap-6" aria-busy>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            }
          >
            <WorkspacePreferences />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
