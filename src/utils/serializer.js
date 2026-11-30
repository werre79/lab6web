export function serializeLink(row, baseUrl) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    code: row.code,
    originalUrl: row.original_url,
    shortUrl: `${normalizedBase}/${row.code}`,
    clicks: Number(row.clicks),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}
