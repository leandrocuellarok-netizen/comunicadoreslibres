function toQueryError(error) {
  if (error && typeof error === 'object' && 'message' in error) {
    return { message: String(error.message) };
  }
  return { message: error instanceof Error ? error.message : String(error ?? 'Error desconocido') };
}

/**
 * Resolve a Supabase query without leaving the editorial dashboard in a loading state
 * when the request rejects instead of returning a provider error.
 */
export async function resolveCmsQuery(query) {
  try {
    const result = await query();
    if (!result || typeof result !== 'object') {
      return { data: null, error: { message: 'La consulta editorial no devolvió una respuesta válida.' } };
    }
    if (result.error) return { data: null, error: toQueryError(result.error) };
    if (result.data == null) {
      return { data: null, error: { message: 'La consulta editorial no devolvió datos.' } };
    }
    return { data: result.data, error: null };
  } catch (error) {
    return { data: null, error: toQueryError(error) };
  }
}
