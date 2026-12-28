import { toCsv } from "../../../../lib/csv";
import { day } from "../../../../lib/format";
import { can } from "../../../../lib/permissions";
import { currentUser } from "../../../../lib/session";
import { audit } from "../../../../lib/audit";
import { resourceFor } from "../../../../modules";
import { listRecords } from "../../../../services/records";

export async function GET(request: Request, { params }: { params: Promise<{ resource: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });
  if (user.mustChangePassword) return new Response("Change your initial password first.", { status: 403 });
  const resource = resourceFor((await params).resource);
  if (!resource || !can(user, resource.key, "export")) return new Response("Not allowed.", { status: 403 });
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const { rows } = await listRecords(user, resource, query, true);
  const extra = [
    ...(resource.refPrefix ? [["Reference", "ref"]] : []),
    ...(resource.lines ? [["Total", "total"]] : []),
    ...(resource.key === "inventory" ? [["In stock", "quantity"]] : []),
    ...(resource.workflow ? [["Status", "status"]] : []),
  ];
  const header = [...resource.fields.map((f) => f.label), ...extra.map((e) => e[0]), "Department"];
  const body = rows.map((row) => [
    ...resource.fields.map((f) => {
      const value = row[f.name];
      if (f.type === "employee") return row.employee.name;
      return f.type === "date" && value ? day(value) : value;
    }),
    ...extra.map((e) => row[e[1]]),
    row.department.name,
  ]);
  await audit(user, "EXPORT", resource.singular, "-", `${rows.length} rows`);
  return new Response("\uFEFF" + toCsv(header, body), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${resource.key}.csv"`, "cache-control": "no-store" },
  });
}
