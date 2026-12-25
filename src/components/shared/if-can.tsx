import { Suspense, type ReactNode } from "react";
import { can, type Requirement } from "@/lib/auth";

async function Checked({ need, children }: { need: Requirement[]; children: ReactNode }) {
  const met = await Promise.all(need.map(can));
  return met.some(Boolean) ? children : null;
}

/** On a loading screen: a part for who meets any of `need`, without the rest waiting for the answer. `meanwhile` stands there until it is known. */
export function IfCan({ need, meanwhile = null, children }: { need: Requirement[]; meanwhile?: ReactNode; children: ReactNode }) {
  return (
    <Suspense fallback={meanwhile}>
      <Checked need={need}>{children}</Checked>
    </Suspense>
  );
}
