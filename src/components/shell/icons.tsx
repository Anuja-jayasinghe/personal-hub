/**
 * The hub's own icon set (the redesign, C322 to C325): one thin line with rounded ends on a 24px grid,
 * drawn from the hub's own objects. They take the current text colour. Home has no icon: it is the mark.
 *
 * App config refers to icons by name (`icon: "zap"`); getIcon() turns a name into a component.
 * Add a name here when a new module needs one.
 */
/** A path, plus rings (circles) and filled dots. */
type IconDef = { d: string; rings?: [number, number, number][]; dots?: [number, number, number][] };

const defs = {
  home: { d: "M4 11l8-7 8 7M6 9.5V20h12V9.5" },
  car: {
    d: "M3 15v-3l2.3-.7L7.5 7h6.2l3.5 4 3.3.9V15M3 15h1.8M10.2 15h3.6M19.2 15H21M8.6 11H14",
    rings: [[7.5, 16, 2.2], [16.5, 16, 2.2]],
  },
  zap: { d: "M13.2 2.5L5.5 13.4h5.9l-1.1 8.1 8.2-11.4h-6z" },
  receipt: { d: "M6 3h9l3 3v14l-2.25-1.5L13.5 20l-2.25-1.5L9 20l-2.25-1.5L6 20zM15 3v3h3M9 9.5h6M9 13h6M9 16.5h3" },
  cheque: { d: "M3 6.5h14.5L21 10v7.5H3zM6 11h6M6 14.5h3.5M13.5 16c.9-2.2 1.9-1.6 2.4-.4s1.4.6 2.1-1" },
  shield: { d: "M12 2.8l8 3v5.7c0 4.6-3.3 8.2-8 9.7-4.7-1.5-8-5.1-8-9.7V5.8zM12 6.2l4.8 1.8v3.7c0 2.9-1.9 5.2-4.8 6.4-2.9-1.2-4.8-3.5-4.8-6.4V8zM9.6 12l1.8 1.8 3.2-3.5" },
  bell: { d: "M7 17.5V11a5 5 0 0 1 10 0v6.5l1.5 1.5h-13zM10.2 21h3.6" },
  tasks: { d: "M4 7l2 2 3.5-3.5M4 16l2 2 3.5-3.5M13 7.5h7M13 16.5h7" },
  notes: { d: "M5 4h14v11l-5 5H5zM14 20v-5h5" },
  documents: { d: "M6 3h8l4 4v14H6zM14 3v4h4" },
  settings: { d: "M3 8h4M12 8h9M3 16h9M17 16h4", rings: [[9.5, 8, 2.4], [14.5, 16, 2.4]] },
  more: { d: "", dots: [[5.5, 12, 1.3], [12, 12, 1.3], [18.5, 12, 1.3]] },
  signout: { d: "M10 4H5v16h5M15 8l5 4-5 4M20 12H9" },
  help: { d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7", dots: [[12, 17, 1]] },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof defs;

export type IconProps = { className?: string; strokeWidth?: number };
export type IconComponent = (props: IconProps) => React.ReactElement;

function make(def: IconDef): IconComponent {
  function LineIcon({ className, strokeWidth = 1.7 }: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={24}
        height={24}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className ?? "size-5"}
        aria-hidden="true"
        focusable="false"
      >
        {def.d ? <path d={def.d} /> : null}
        {def.rings?.map(([x, y, r]) => (
          <circle key={`ring-${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
        {def.dots?.map(([x, y, r]) => (
          <circle key={`dot-${x}-${y}`} cx={x} cy={y} r={r} fill="currentColor" stroke="none" />
        ))}
      </svg>
    );
  }
  return LineIcon;
}

const components = Object.fromEntries(Object.entries(defs).map(([name, def]) => [name, make(def)])) as Record<IconName, IconComponent>;

/** The icon for a name from app.config.ts; an unknown name gets the help icon. */
export function getIcon(name: string): IconComponent {
  return (components as Record<string, IconComponent>)[name] ?? components.help;
}
