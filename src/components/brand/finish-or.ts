/** Runs the last step of signing in. If it fails, `undo` brings the form back before the error is shown. */
export async function finishOr(work: () => Promise<unknown>, undo: () => void): Promise<void> {
  try {
    await work();
  } catch (err) {
    undo();
    throw err;
  }
}
