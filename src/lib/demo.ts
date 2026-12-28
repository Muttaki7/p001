/**
 * The first administrator and the public demo switch.
 * These sign-in values are published on purpose. Outside DEMO_MODE they must be
 * replaced at the first sign-in before anything else can be opened.
 */
export const INITIAL_ADMIN = { email: "admin@example.com", password: "Admin123", pin: "123456" };

export const demoMode = () => process.env.DEMO_MODE === "true";

/** The shared account of a public demo: visitors may use it but not change or lock it. */
export const isDemoAdmin = (email: string) => demoMode() && email === INITIAL_ADMIN.email;
