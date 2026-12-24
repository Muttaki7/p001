import { logoutAction } from "../actions/auth";
import { Nav } from "../../components/Nav";
import { ThemeToggle } from "../../components/ThemeToggle";
import { can } from "../../lib/permissions";
import { requireUser } from "../../lib/session";
import { getSettings } from "../../lib/settings";
import { RESOURCES } from "../../modules";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { companyName } = await getSettings();
  const links = [
    { href: "/", label: "Dashboard" },
    { href: "/insights", label: "AI Analysis" },
    ...RESOURCES.filter((r) => can(user, r.key, "view")).map((r) => ({ href: `/m/${r.key}`, label: r.title })),
    ...(user.role === "OWNER" ? [{ href: "/admin/users", label: "Users" }, { href: "/admin/settings", label: "Settings" }] : []),
    ...(user.role === "OWNER" || user.role === "AUDITOR" ? [{ href: "/admin/audit", label: "Audit log" }] : []),
    { href: "/account", label: "My account" },
  ];
  return (
    <div className="shell">
      <aside>
        <div className="brand"><img src="/icon-192.png" alt="" width={32} height={32} /><span>{companyName}</span></div>
        <Nav links={links} />
      </aside>
      <div>
        <header className="top">
          <span>{user.name} <span className="badge">{user.role}</span></span>
          <div className="row">
            <ThemeToggle />
            <form action={logoutAction}><button className="ghost">Sign out</button></form>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
