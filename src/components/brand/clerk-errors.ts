/** The code of a Clerk error, wherever this SDK version puts it. */
export function clerkErrorCode(error: unknown): string {
  const e = error as { code?: string; errors?: { code?: string }[] } | null | undefined;
  return e?.errors?.[0]?.code ?? e?.code ?? "";
}

/** What to show for a Clerk error: its own long sentence when it has one. */
export function clerkErrorText(error: unknown): string {
  const e = error as { longMessage?: string; message?: string; errors?: { longMessage?: string; message?: string }[] } | null | undefined;
  return e?.errors?.[0]?.longMessage ?? e?.errors?.[0]?.message ?? e?.longMessage ?? e?.message ?? "Something went wrong. Try again.";
}
