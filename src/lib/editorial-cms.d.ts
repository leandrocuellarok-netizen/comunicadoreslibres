export function resolveCmsQuery<T>(
  query: () => PromiseLike<{ data: T | null; error: unknown | null }>
): Promise<{ data: T | null; error: { message: string } | null }>;
