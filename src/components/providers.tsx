"use client";

import { UndoToastProvider } from "@/components/shared/undo-toast";

/** App-wide client providers: the Undo message (R.3b). The app is dark only (C357), so there is no theme provider. */
export function Providers({ children }: { children: React.ReactNode }) {
  return <UndoToastProvider>{children}</UndoToastProvider>;
}
