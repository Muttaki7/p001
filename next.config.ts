import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Loaded from node_modules at run time, never bundled (mariadb is LGPL).
  serverExternalPackages: ["mariadb", "@prisma/adapter-mariadb"],
};
export default config;
