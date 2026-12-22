import { topicRows, type Topic } from "@/features/notifications/topics";

/**
 * What a person will be told about (Notifications N.5, DECISIONS C144), read-only: one plain row per
 * topic they can hear about (boards Sm). `heldBack` are topics whose section they have but which stay
 * silent until the owner also gives them Reminders. It only draws; the page works the topics out from
 * the person's grants.
 */
export function TopicsLine({ topics, owner, paused, heldBack = [] }: { topics: readonly Topic[]; owner: boolean; paused: boolean; heldBack?: readonly Topic[] }) {
  const needReminders =
    heldBack.length > 0 ? (
      <p className="text-xs text-status-soon">
        Due dates for {heldBack.map((t) => t.label.toLowerCase()).join(", ")} stay quiet until you also have Reminders. Ask the owner.
      </p>
    ) : null;

  if (topics.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-2xl border bg-card px-4 py-3.5 text-sm text-muted-foreground">
          {heldBack.length > 0 ? "Nothing is sent yet." : "Nothing yet. Once the owner gives you a section, what comes due in it will reach you here."}
        </p>
        {needReminders}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">
        {topicRows(topics, owner).map((words) => (
          <li key={words} className="flex min-h-14 items-center py-2 text-sm">
            {words}
          </li>
        ))}
      </ul>
      {needReminders}
      {paused ? (
        <p role="status" className="text-xs text-status-soon">
          Paused by the owner: nothing is sent to you for now.
        </p>
      ) : null}
    </div>
  );
}
