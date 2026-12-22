"use client";

import { NoteForm } from "@/components/shared/note-form";
import { SheetButton } from "@/components/shared/sheet-button";
import { TaskForm } from "@/components/shared/task-form";
import { createNote, createTask } from "@/features/shared/actions";
import type { OwnerRef } from "@/lib/owners";

/**
 * The "add" forms for tasks and notes as bottom sheets (R.5b; board HTasksNotes).
 * Client wrappers, because a sheet closes itself after saving and the panels render on the server.
 */

export function AddTaskSheet({ owner, itemName = "task" }: { owner: OwnerRef | null; itemName?: string }) {
  return (
    <SheetButton label={`Add a ${itemName}`} title={`Add a ${itemName}`} crumb={`/ Tasks / New ${itemName}`} variant="default">
      {(close) => <TaskForm action={createTask} owner={owner} addLabel={`Save ${itemName}`} onDone={close} />}
    </SheetButton>
  );
}

export function AddNoteSheet({ owner, quiet = false }: { owner: OwnerRef | null; quiet?: boolean }) {
  return (
    <SheetButton label="Add a note" title="Add a note" crumb="/ Notes / New note" variant={quiet ? "outline" : "default"}>
      {(close) => <NoteForm action={createNote} owner={owner} onDone={close} />}
    </SheetButton>
  );
}
