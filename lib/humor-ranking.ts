type RankedHumor = { id: string; score: number; upvotes: number; created_at: string };

export function compareHumors(a: RankedHumor, b: RankedHumor) {
  return b.score - a.score || b.upvotes - a.upvotes ||
    Date.parse(b.created_at) - Date.parse(a.created_at) || a.id.localeCompare(b.id);
}
