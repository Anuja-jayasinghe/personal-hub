"use client";

import { Fragment, useLayoutEffect, useState } from "react";

/**
 * Next keeps a page you leave, hidden, with its state (cache components). A form that was saved or a film that
 * was ripped off must not come back like that, so what is inside starts again each time it is hidden.
 */
export function Fresh({ children }: { children: React.ReactNode }) {
  const [round, setRound] = useState(0);
  useLayoutEffect(() => () => setRound((n) => n + 1), []);
  return <Fragment key={round}>{children}</Fragment>;
}
