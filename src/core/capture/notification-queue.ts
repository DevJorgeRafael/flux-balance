export type CaptureEventOutcome =
  | 'inserted'
  | 'linked'
  | 'duplicate'
  | 'discarded'
  | 'failed';

export interface CaptureOutcomeEntry {
  id: string;
  outcome: CaptureEventOutcome;
}

export interface CaptureAcknowledgementPlan {
  ackIds: string[];
  retryIds: string[];
}

export function planCaptureAcknowledgements(
  entries: readonly CaptureOutcomeEntry[]
): CaptureAcknowledgementPlan {
  const ackIds: string[] = [];
  const retryIds: string[] = [];
  entries.forEach((entry) => {
    if (entry.outcome === 'failed') retryIds.push(entry.id);
    else ackIds.push(entry.id);
  });
  return { ackIds, retryIds };
}
