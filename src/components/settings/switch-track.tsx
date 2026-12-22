/** The drawn switch; the button around it carries the state and the click. */
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`relative block h-[26px] w-11 shrink-0 rounded-full transition-colors ${on ? "bg-primary" : "bg-raised ring-1 ring-border"}`}>
      <span className={`absolute top-[3px] size-5 rounded-full transition-[left] ${on ? "left-[21px] bg-primary-foreground" : "left-[3px] bg-quiet"}`} />
    </span>
  );
}
