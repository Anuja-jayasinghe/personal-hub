"use client";

import { useEffect, useRef, useState } from "react";

/** Holds the drawing's entrance (never the tile itself) until it is scrolled to, so what sits below the fold on a phone is still seen to move. */
export function InView({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The bottom margin keeps the phone's menu pill from counting as in view.
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setSeen(true);
    }, { rootMargin: "0px 0px -96px 0px", threshold: 0.5 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={ref} data-wait={seen ? undefined : true} className={className}>
      {children}
    </div>
  );
}
