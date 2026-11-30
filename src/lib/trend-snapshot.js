export async function getLatestTrendSnapshot(query) {
  const { data, error } = await query();
  if (error) throw error;
  return data;
}
