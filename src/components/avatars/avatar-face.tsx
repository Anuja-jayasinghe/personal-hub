import type { StaticImageData } from "next/image";
import meter from "./faces/meter.svg";
import bulb from "./faces/bulb.svg";
import bill from "./faces/bill.svg";
import car from "./faces/car.svg";
import plug from "./faces/plug.svg";
import shield from "./faces/shield.svg";
import cheque from "./faces/cheque.svg";
import fuel from "./faces/fuel.svg";
import tyre from "./faces/tyre.svg";
import carKey from "./faces/key.svg";
import calendar from "./faces/calendar.svg";
import helmet from "./faces/helmet.svg";
import hub from "./faces/hub.svg";
import type { AvatarKey } from "@/features/people/avatars";

/** Each drawing, 200 by 200, and the square around its face (left, top, side) for the small round button. */
const FACES: Record<AvatarKey, { art: StaticImageData; face: readonly [number, number, number] }> = {
  meter: { art: meter, face: [28, 28, 144] },
  bulb: { art: bulb, face: [26, 8, 150] },
  bill: { art: bill, face: [30, 28, 140] },
  car: { art: car, face: [14, 24, 172] },
  plug: { art: plug, face: [26, 24, 148] },
  shield: { art: shield, face: [32, 24, 136] },
  cheque: { art: cheque, face: [28, 34, 136] },
  fuel: { art: fuel, face: [24, 20, 142] },
  tyre: { art: tyre, face: [32, 28, 136] },
  key: { art: carKey, face: [32, 6, 142] },
  calendar: { art: calendar, face: [28, 32, 144] },
  helmet: { art: helmet, face: [14, 12, 172] },
  hub: { art: hub, face: [20, 12, 160] },
};

/** A person's character in a circle (C466). `near` looks closer at the face, for small sizes. */
export function AvatarFace({ avatar, near, className = "" }: { avatar: AvatarKey; near?: boolean; className?: string }) {
  const { art, face } = FACES[avatar];
  const [x, y, side] = near ? face : [0, 0, 200];
  return (
    <span aria-hidden className={`relative block shrink-0 overflow-hidden rounded-full bg-raised ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing of our own; the image optimiser does not resize SVGs */}
      <img
        src={art.src}
        alt=""
        draggable={false}
        decoding="sync"
        className="absolute max-w-none"
        style={{ width: `${20000 / side}%`, height: `${20000 / side}%`, left: `${(-100 * x) / side}%`, top: `${(-100 * y) / side}%` }}
      />
    </span>
  );
}
