"use client";

import { UndoToastProvider } from "@/components/shared/undo-toast";
import { FieldErrors } from "@/components/shell/field-errors";

/** App-wide client providers: the Undo message (R.3b) and the words under a wrong field (C436). The app is dark only (C357), so there is no theme provider. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <UndoToastProvider>
      {children}
      <FieldErrors />
    </UndoToastProvider>
  );
}
