function toMutationError(error) {
  if (error && typeof error === 'object' && 'message' in error) {
    return { message: String(error.message) };
  }
  return { message: error instanceof Error ? error.message : String(error ?? 'Error desconocido') };
}

/**
 * Convert Supabase mutation errors and rejected network requests into a handled result.
 * The callback is invoked once; this helper never retries or changes the mutation.
 */
export async function resolveEditorialMutation(mutation) {
  try {
    const result = await mutation();
    if (!result || typeof result !== 'object') {
      return { error: { message: 'La operación editorial no devolvió una respuesta válida.' } };
    }
    return { error: result.error ? toMutationError(result.error) : null };
  } catch (error) {
    return { error: toMutationError(error) };
  }
}
