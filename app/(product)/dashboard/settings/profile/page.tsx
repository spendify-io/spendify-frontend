import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileDetails } from "@/components/profile-details";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Profile settings</h1>
      <Card>
        <CardContent>
          <Suspense
            fallback={
              <div className="flex flex-col gap-6">
                <Skeleton className="size-24 rounded-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            }
          >
            <ProfileDetails />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
