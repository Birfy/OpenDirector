/** Helpers for confirming pending canvas references without dropping concurrent typing (#949). */

/** Keep the composer typeable while references are prepared or added. */
export function composerEditorLocked(state: {
  readOnly: boolean;
  browsing: boolean;
  loaded: boolean;
  sending: boolean;
  started: boolean;
}): boolean {
  return (
    state.readOnly ||
    state.browsing ||
    !state.loaded ||
    (state.sending && !state.started)
  );
}

/**
 * Pending confirmation may continue after the user types into the draft.
 * Conversation switches, cancellation, adapt locks and selection changes still abort.
 */
export function pendingConfirmStillValid(state: {
  aborted: boolean;
  open: boolean;
  isCurrentBatch: boolean;
  adaptLocked: boolean;
  sameStaged: boolean;
}): boolean {
  return (
    !state.aborted &&
    state.open &&
    state.isCurrentBatch &&
    !state.adaptLocked &&
    state.sameStaged
  );
}

/** Clamp the click caret into the live draft after concurrent typing or deletion. */
export function confirmInsertCaret(
  originalEnd: number,
  textLength: number,
): { start: number; end: number } {
  const at = Math.max(0, Math.min(originalEnd, Math.max(0, textLength)));
  return { start: at, end: at };
}

/**
 * After inserting references at `insertAt`, map a live caret that advanced
 * through concurrent typing so the caret stays where the user was typing.
 */
export function confirmRestoreCaret(
  insertAt: number,
  insertedCount: number,
  liveCaret: { start: number; end: number },
  fallback: { start: number; end: number },
): { start: number; end: number } {
  if (liveCaret.start >= insertAt && liveCaret.end >= insertAt) {
    return {
      start: liveCaret.start + insertedCount,
      end: liveCaret.end + insertedCount,
    };
  }
  return fallback;
}

/** Restore focus after insert only when the user did not move it elsewhere. */
export function shouldRestoreEditorFocus(
  active: Element | null,
  editor: Element | null,
): boolean {
  if (!editor) return false;
  if (active === editor) return true;
  // Temporary loss while contentEditable flips or paint replaces children.
  const doc = editor.ownerDocument;
  if (!active || active === doc.body) return true;
  return false;
}
