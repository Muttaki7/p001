export function dbConfig(raw?: string, includeCaCert = true) {
  const url = raw ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.slice(1),
    allowPublicKeyRetrieval: true,
    // Managed databases usually require TLS with their own CA certificate.
    // Hyperdrive handles TLS to the origin itself, so skip it for that proxy.
    ...(includeCaCert && process.env.DATABASE_CA_CERT && { ssl: { ca: process.env.DATABASE_CA_CERT } }),
  };
}
