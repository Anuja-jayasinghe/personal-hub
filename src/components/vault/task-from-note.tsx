"use client";

import { SheetButton } from "@/components/shared/sheet-button";
import { TaskForm } from "@/components/shared/task-form";
import { createTask } from "@/features/shared/actions";
import { vaultHref } from "@/features/vault/notes";

export function VaultTaskFromNote({ name }: { name: string }) {
  return (
    <SheetButton label="Create Hub task" title="Create a task from this note" crumb="/ Vault / Task" variant="outline">
      {(close) => (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Anyone with Tasks access can read the title and details you save here. Remove the note reference if you want to keep its title private.
          </p>
          <TaskForm action={createTask} initialTitle={name} initialDetails={`Vault note: ${vaultHref(name)}`} onDone={close} />
        </div>
      )}
    </SheetButton>
  );
}
