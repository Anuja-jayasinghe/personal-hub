/** The drawn switch (boards Sm); the button around it carries the state and the click. */
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`relative block h-7 w-[46px] shrink-0 rounded-full border border-input transition-colors ${on ? "bg-[#2A2C30]" : "bg-raised"}`}>
      <span className={`absolute top-[3px] left-[3px] size-5 rounded-full transition-transform motion-reduce:transition-none ${on ? "translate-x-[18px] bg-foreground" : "bg-muted-foreground"}`} />
    </span>
  );
}
