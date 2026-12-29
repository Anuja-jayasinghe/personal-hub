import { MarkRing } from "./mark-ring";

export const statePrimary =
  "flex min-h-13 w-full items-center justify-center rounded-[0.875rem] bg-primary px-6 text-base font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto";
export const stateSecondary =
  "flex min-h-13 w-full items-center justify-center rounded-[0.875rem] border border-white/30 bg-white/5 px-6 text-base font-semibold outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring sm:w-auto";

/** A centred page round the unlit mark (boards No-*, Iv-*). */
export function StateScreen({ ring, title, children, actions }: { ring: "orbit" | "fuse"; title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center gap-3.5 px-6 py-10 text-center">
      <MarkRing kind={ring} />
      <h1 className="text-[1.875rem] leading-tight font-semibold tracking-tight text-balance md:text-4xl">{title}</h1>
      <div className="max-w-[21.6rem] text-base leading-normal text-muted-foreground">{children}</div>
      {actions ? <div className="mt-2.5 flex w-full max-w-sm flex-col gap-2.5 sm:w-auto sm:max-w-none sm:flex-row sm:[&>*]:min-w-50 sm:[&>*:only-child]:min-w-60">{actions}</div> : null}
    </main>
  );
}
