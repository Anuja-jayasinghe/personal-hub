/** Result returned by form Server Actions to `useActionState`: `error` when it failed, `notice` for something to say after it worked, `id` for the record a create action just saved (so a form can attach a file to it), `path` for the page to open next. */
export type ActionState = { ok: boolean; error?: string; notice?: string; id?: string; path?: string };

export const initialActionState: ActionState = { ok: false };
