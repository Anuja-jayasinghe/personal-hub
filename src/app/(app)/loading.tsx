import { Suspense } from "react";
import { PageShape } from "@/components/settings/settings-shape";

/** For Home, Settings and any route without its own loading screen; the sections each have one with their own title and places. */
export default function Loading() {
  return (
    <Suspense>
      <PageShape />
    </Suspense>
  );
}
