function normalizeBaseUrl(rawUrl, port) {
  const value = (rawUrl || `http://localhost:${port}`).trim();
  return value.replace(/\/+$/, '');
}

const port = Number.parseInt(process.env.PORT ?? '8080', 10) || 8080;

export const config = {
  port,
  baseUrl: normalizeBaseUrl(process.env.BASE_URL, port),
  db: {
    host: process.env.DB_HOST ?? 'db',
    port: Number.parseInt(process.env.DB_PORT ?? '5432', 10) || 5432,
    database: process.env.POSTGRES_DB ?? 'shortener_db',
    user: process.env.POSTGRES_USER ?? 'shortener',
    password: process.env.POSTGRES_PASSWORD ?? '',
  },
};
