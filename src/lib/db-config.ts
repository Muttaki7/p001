export function dbConfig() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not set (see .env.example)");
  const u = new URL(raw);
  return {
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.slice(1),
    allowPublicKeyRetrieval: true,
    // Managed databases usually require TLS with their own CA certificate.
    ...(process.env.DATABASE_CA_CERT && { ssl: { ca: process.env.DATABASE_CA_CERT } }),
  };
}
