export function runExclusive(
  lock: { current: boolean },
  action: () => Promise<void> | void
): Promise<boolean>;
