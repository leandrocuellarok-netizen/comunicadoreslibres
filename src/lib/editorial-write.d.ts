export function resolveEditorialMutation(
  mutation: () => Promise<{ error?: unknown | null } | null | undefined>
): Promise<{ error: { message: string } | null }>;
