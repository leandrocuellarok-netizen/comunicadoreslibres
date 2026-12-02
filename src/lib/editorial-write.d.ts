export function resolveEditorialMutation(
  mutation: () => PromiseLike<{ error?: unknown | null } | null | undefined>
): Promise<{ error: { message: string } | null }>;
