export type TrendSnapshot = {
  captured_at: string;
  source: string;
  trends: unknown;
};

type SnapshotQueryResult = {
  data: TrendSnapshot | null;
  error: { message: string } | null;
};

export function getLatestTrendSnapshot(
  query: () => PromiseLike<SnapshotQueryResult>
): Promise<TrendSnapshot | null>;
