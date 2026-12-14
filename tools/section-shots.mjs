
import { createRequire } from "module";
const require = createRequire("/workspace/outage-tracker/_build/x.js");
const { chromium } = require("playwright-core");
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const V2="/workspace/outage-tracker/v2";
for (const [n, vp, dpr] of [["desktop", {width:1366,height:900}, 1], ["mobile", {width:390,height:844}, 2]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, offline: true });
  await ctx.route(/^(?!file:|data:).*/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto("file://" + V2 + "/what-broke-offline.html"); await p.waitForTimeout(800);
  await p.locator("#map-sec").screenshot({ path: V2 + "/screenshots/offline-" + n + "-map.png" });
  await p.locator("#reg-sec").screenshot({ path: V2 + "/screenshots/offline-" + n + "-regional.png" });
  if (n==="mobile") await p.locator("#grid").screenshot({ path: V2 + "/screenshots/offline-mobile-grid.png", clip: undefined });
  await ctx.close();
}
await b.close();
