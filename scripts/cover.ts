/** Renders the listing cover (1280x720 layout) from the screenshots. Run `npm run screenshots` first. */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const img = (file: string) => `data:image/png;base64,${readFileSync(file).toString("base64")}`;
const icon = (d: string, color: string, label: string) => `<div class="tile" style="border-color:${color}55;background:${color}14">
<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg></div><b>${label}</b>`;

const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:1280px;height:720px;overflow:hidden;font-family:"Segoe UI",Inter,system-ui,sans-serif;color:#fff;
background:radial-gradient(900px 500px at 85% 0%,#3b1d6e,transparent),radial-gradient(700px 500px at 100% 100%,#0a3d62,transparent),#070a18}
.a{position:absolute}.logo{left:64px;top:44px;display:flex;gap:14px;align-items:center;font-size:28px;font-weight:800}.logo img{width:46px;border-radius:12px}
.tag{left:64px;top:118px;font-size:13px;font-weight:700;letter-spacing:1px;color:#a78bfa;border-bottom:2px solid #7c5cff;padding-bottom:6px}
h1{left:62px;top:162px;font-size:52px;line-height:1.3}h1 span{background:linear-gradient(90deg,#a78bfa,#38bdf8);-webkit-background-clip:text;color:transparent}
p{left:64px;top:322px;width:500px;font-size:18px;line-height:1.6;color:#b8bfd8}
.tiles{left:64px;top:452px;display:flex;gap:30px}.tiles>div{display:flex;flex-direction:column;align-items:center;gap:20px;width:108px;font-size:15px}
.tile{width:96px;height:96px;border:2px solid;border-radius:20px;display:flex;align-items:center;justify-content:center}.tile svg{width:46px}
.foot{left:64px;top:652px;font-size:14px;color:#7d85a3}
.badge{right:48px;top:34px;background:#f5f6fb;color:#12162b;padding:13px 28px;border-radius:14px;font-weight:700;font-size:19px}.badge i{color:#7c3aed;font-style:normal}
.laptop{left:604px;top:150px;width:658px;height:420px;border:2px solid #38415f;border-radius:18px;background:#0e1426;padding:16px}
.laptop img{width:100%;height:100%;object-fit:cover;object-position:left top;border-radius:8px}
.base{left:598px;top:584px;width:670px;height:15px;background:#1a2138;border:1px solid #38415f;border-radius:4px 4px 14px 14px}
.phone{left:1052px;top:322px;width:184px;height:382px;border:6px solid #222b47;border-radius:30px;overflow:hidden;background:#f5f6fb;box-shadow:-20px 20px 50px #000a}
.phone img{width:100%}
</style>
<div class="a logo"><img src="${img("public/icon-192.png")}">BusinessERP</div>
<div class="a tag">FINANCE · SALES · PURCHASING · INVENTORY · HR</div>
<h1 class="a">Enterprise Resource<br><span>Planning Platform.</span></h1>
<p class="a">Orders, stock, money and people in one place, with approvals, department-level access and two-step sign-in. BDT and Asia/Dhaka by default.</p>
<div class="a tiles">
<div>${icon('<path d="M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6"/>', "#8b5cf6", "AI Analysis")}</div>
<div>${icon('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', "#38bdf8", "6 Modules")}</div>
<div>${icon('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>', "#34d399", "Approvals")}</div>
<div>${icon('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', "#fbbf24", "2FA Secure")}</div>
</div>
<div class="a foot">Forecasts and alerts · Optional AI assistant · PIN or SMS codes · 4 user roles · CSV export</div>
<div class="a badge">Available on <i>Vibe96</i>.com</div>
<div class="a laptop"><img src="${img("screenshots/6-dashboard-dark.png")}"></div>
<div class="a base"></div>
<div class="a phone"><img src="${img("screenshots/all/phone-dashboard.png")}"></div>`;

async function main() {
  mkdirSync("screenshots/cover", { recursive: true });
  const browser = await chromium.launch();
  for (const [scale, name] of [[1, "cover-1280x720"], [1.5, "wallpaper-1920x1080"]] as const) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: scale });
    await page.setContent(html, { waitUntil: "load" });
    await page.screenshot({ path: `screenshots/cover/${name}.png` });
  }
  await browser.close();
}
main();
