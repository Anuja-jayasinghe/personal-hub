"use client";

import { Shapes } from "@/components/shared/arrival";
import { useLastShown } from "@/components/shared/last-shown";
import { Slot } from "@/components/shared/slot";
import { MORE_LIST, MORE_ROW } from "@/components/shell/more-shape";

/** The rows of More while it is known who is looking: as many as last time, and no names, since not everyone has the same ones. */
export function MoreRowsLoading() {
  const rows = useLastShown("more") ?? 2;
  return (
    <Shapes label="Loading More" told={false} className={MORE_LIST}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={MORE_ROW}>
          <Slot w={1.25} inset="0px" className="block h-5" />
          <span className="text-[0.9375rem] font-medium"><Slot w={5} /></span>
        </div>
      ))}
    </Shapes>
  );
}
