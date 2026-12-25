"use client";

import { useActionState, useLayoutEffect, useRef, useState } from "react";
import type { SavePhase } from "@/components/shared/save-button";
import { initialActionState, type ActionState } from "@/features/shared/types";
import { useKeepValuesOnError } from "./use-keep-values-on-error";

/** What the form would send, to tell whether anything was changed. */
export const written = (form: HTMLFormElement) => JSON.stringify([...new FormData(form)].map(([name, value]) => [name, String(value).trim()]));

/**
 * A form that saves with the green button (`SaveButton`, C418, C434): it keeps what was typed while the button
 * says "Saved" and after a save that failed, and when `editing` there is nothing to save until something differs
 * from what is stored (C425). `onSaved` runs once "Saved" has been read. A form that is still there afterwards
 * passes `stays`, and can then be saved again; `stays: "empty"` is for adding one thing after another.
 *
 *   const { formRef, formProps, phase, error, ready, finish } = useSaveForm(action, { editing, onSaved });
 *   <form ref={formRef} {...formProps}> … <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={finish}>
 */
export function useSaveForm(
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>,
  { editing = false, stays = false, onSaved }: { editing?: boolean; stays?: boolean | "empty"; onSaved?: (state: ActionState) => void },
) {
  const [state, formAction, saving] = useActionState(action, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state, true);
  const [read, setRead] = useState<ActionState | null>(null);
  const [changed, setChanged] = useState(false);
  const phase: SavePhase = saving ? "saving" : state.ok && read !== state ? "saved" : "idle";

  // Before the sheet puts an unsaved draft back (it does so around the form, so after this): a draft is a change.
  const stored = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (formRef.current) stored.current ??= written(formRef.current);
  }, [formRef]);
  // After React has drawn what the change brings (another field, a date picked in the calendar).
  const check = () =>
    setTimeout(() => {
      if (formRef.current) setChanged(written(formRef.current) !== stored.current);
    });

  return {
    formRef,
    state,
    phase,
    error: phase === "idle" ? state.error : undefined,
    ready: !editing || changed,
    finish: () => {
      if (stays) {
        setRead(state);
        setChanged(false);
        if (stays === "empty") formRef.current?.reset();
        if (formRef.current) stored.current = written(formRef.current);
      }
      onSaved?.(state);
    },
    formProps: {
      action: formAction,
      onInput: check,
      onChange: check,
      onClick: check,
      onSubmit: (e: React.FormEvent<HTMLFormElement>) => {
        if (phase !== "idle") e.preventDefault();
        else onSubmit(e);
      },
    },
  };
}
