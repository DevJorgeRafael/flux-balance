export function shouldRefreshPending(seenRevision: number, currentRevision: number): boolean {
  return currentRevision !== seenRevision;
}
