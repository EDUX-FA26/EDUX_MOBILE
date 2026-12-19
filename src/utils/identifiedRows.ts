type Row = Record<string, unknown>;

// Keep the API identifier identical for React keys and detail routes.
export function identifiedRows(value: unknown, field = 'id') {
  const rows: (Row & { id: string })[] = [];
  const seen = new Set<string>();
  if (!Array.isArray(value)) return rows;
  for (const row of value) {
    const raw = row?.[field] ?? row?.id;
    if (typeof raw !== 'string' && typeof raw !== 'number') continue;
    const id = String(raw).trim();
    if (!id || id === 'undefined' || id === 'null' || seen.has(id)) continue;
    seen.add(id);
    rows.push({ ...row, id });
  }
  return rows;
}

export function forumPosts(payload: unknown) {
  const page = payload as { data?: unknown; posts?: unknown; items?: unknown } | null;
  return identifiedRows(page?.data ?? page?.posts ?? page?.items ?? payload);
}
