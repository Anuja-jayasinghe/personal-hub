import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { TasksPanel } from "@/components/shared/tasks-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePage } from "@/lib/auth";

export const metadata: Metadata = { title: "Tasks" };

function PanelSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}

async function TasksContent() {
  await requirePage({ area: "tasks_notes", level: "see" });
  return (
    <>
      <PageHeader title="Tasks" description="Things to do, with files kept alongside them." />
      <Suspense fallback={<PanelSkeleton />}>
        <TasksPanel scope={{ kind: "all" }} />
      </Suspense>
    </>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <TasksContent />
    </Suspense>
  );
}
