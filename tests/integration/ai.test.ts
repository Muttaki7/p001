import { createServer } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetDatabase } from "./setup";
import { db } from "../../src/lib/db";
import { seed } from "../../prisma/seed";
import { askAssistant } from "../../src/services/assistant";
import { insightsFor } from "../../src/services/insights";
import type { CurrentUser } from "../../src/services/auth-service";

/** Stands in for a model, and records what it was sent. */
const sent: string[] = [];
const model = createServer((req, res) => {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    sent.push(body);
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content: "Reorder the stapler." } }] }));
  });
});

const userFor = async (email: string): Promise<CurrentUser> => {
  const u = await db.user.findUniqueOrThrow({ where: { email }, include: { grant_user: true } });
  return { ...u, grants: u.grant_user };
};

beforeAll(async () => {
  await resetDatabase();
  await seed("Test-password-only", "135790");
  await new Promise<void>((done) => model.listen(0, "127.0.0.1", done));
  const { port } = model.address() as { port: number };
  process.env.AI_BASE_URL = `http://127.0.0.1:${port}/v1`;
  process.env.AI_MODEL = "test-model";
});
afterAll(async () => {
  model.close();
  await db.$disconnect();
});

describe("analysis", () => {
  it("finds the unusual entry and the stock at risk", async () => {
    const result = await insightsFor(await userFor("owner@example.com"), "Asia/Dhaka");
    expect(result.finance!.unusual.map((e) => e.category)).toEqual(["Rent"]);
    expect(result.finance!.income).not.toBeNull();
    expect(result.stock!.length).toBeGreaterThan(0);
  });
  it("gives staff no finance figures", async () => {
    expect((await insightsFor(await userFor("staff@example.com"), "Asia/Dhaka")).finance).toBeNull();
  });
});

describe("assistant", () => {
  it("sends only figures the user may see, and no personal details", async () => {
    expect(await askAssistant(await userFor("staff@example.com"), "What should I reorder?")).toBe("Reorder the stapler.");
    const body = sent.at(-1)!;
    expect(body).not.toMatch(/Income this month|Demo Employee|salary|Acme Traders|example\.com/);
  });
  it("limits how often a user can ask", async () => {
    const owner = await userFor("owner@example.com");
    for (let i = 0; i < 10; i++) await askAssistant(owner, "Summary please");
    await expect(askAssistant(owner, "Summary please")).rejects.toThrow("Too many");
  });
  it("is off without configuration", async () => {
    process.env.AI_MODEL = "";
    await expect(askAssistant(await userFor("auditor@example.com"), "Hello there")).rejects.toThrow("not configured");
  });
});
