import { Skeleton } from "@/components/ui/skeleton";

/** Keeps the form card stable while Clerk prepares the sign-in or sign-up form. */
export function AuthFormFallback() {
  return (
    <div role="status" aria-label="Loading account form" className="flex flex-col gap-4">
      <Skeleton className="h-11 w-full rounded-lg" />
      <div className="flex items-center gap-3" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        <span className="font-mono text-xs text-label">OR</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}
