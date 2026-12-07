export type AnalyticsChoiceFailure = "grant" | "denial" | null;
type AnalyticsDecision = "granted" | "denied";

// An older async result must not overwrite feedback or move focus after
// another explicit choice or after the component has unmounted.
export async function applyAnalyticsChoice(
  attempt: { current: number },
  next: AnalyticsDecision,
  save: (next: AnalyticsDecision) => Promise<boolean>,
  showFailure: (failure: AnalyticsChoiceFailure) => void,
  onSaved: () => void,
  setPending: (pending: boolean) => void,
) {
  const version = ++attempt.current;
  setPending(true);
  let saved = false;
  try {
    saved = await save(next);
  } catch {
    // Unexpected promise rejection is also a failed choice, not a grant.
  }
  if (attempt.current !== version) return;
  showFailure(saved ? null : next === "granted" ? "grant" : "denial");
  setPending(false);
  if (saved) onSaved();
}
