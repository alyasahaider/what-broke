// Test harness (not needed on GitHub). Uses playwright-core + system Chrome from ../_build
import { createRequire } from "module";
import fs from "fs";
const require = createRequire("/workspace/outage-tracker/_build/x.js");
const { chromium } = require("playwright-core");
const V2 = "/workspace/outage-tracker/v2";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const res = {};
fs.mkdirSync(V2 + "/screenshots", { recursive: true });

async function run(name, url, opts) {
  const ctx = await browser.newContext({ viewport: opts.vp, deviceScaleFactor: opts.dpr || 1, offline: !!opts.offline, isMobile: !!opts.mobile, hasTouch: !!opts.mobile, serviceWorkers: opts.sw ? "allow" : "block" });
  const ext = [], errs = [], reqs = [];
  if (opts.block) await ctx.route(/^(?!file:|data:).*/, r => { ext.push(r.request().url()); r.abort(); });
  const page = await ctx.newPage();
  page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", e => errs.push("PAGEERROR " + e.message));
  page.on("request", r => reqs.push(r.url()));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(opts.wait || 1500);
  const info = await page.evaluate(() => ({
    tiles: document.querySelectorAll("#grid .tile").length, regional: document.querySelectorAll("#rgrid .tile").length,
    events: document.querySelectorAll("#tl .ev").length, tlcnt: document.getElementById("tlcnt").textContent,
    mapRegs: document.querySelectorAll("#map .reg").length, markers: document.querySelectorAll("#map .mk").length,
    live: document.getElementById("liveTime").textContent, snap: document.getElementById("snapTime").textContent, sum: document.getElementById("sumNow").textContent,
    liveNotes: document.querySelectorAll("#grid .live").length, overflowX: document.documentElement.scrollWidth > window.innerWidth,
    note: document.getElementById("modeNote").textContent.slice(0, 60)
  }));
  if (opts.filter) {
    await page.selectOption("#place", opts.filter);
    await page.waitForTimeout(300);
    info.filtered = await page.evaluate(() => ({ events: document.getElementById("tlcnt").textContent, regional: document.getElementById("rcnt").textContent, regs: document.querySelectorAll("#map .reg").length + document.querySelectorAll("#map .mk").length, fsum: document.getElementById("fsum").textContent }));
    await page.selectOption("#place", "ALL");
  }
  if (opts.tip) { await page.click("#grid .tile details summary"); info.tipOpen = await page.evaluate(() => document.querySelector("#grid .tile details").open); }
  if (opts.sw) { await page.waitForTimeout(1500); info.sw = await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.controller ? "controlling" : (navigator.serviceWorker ? "registered? " : "none")); 
    info.swReg = await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()));
    // go offline and reload: should still render from cache
    await ctx.setOffline(true); await page.reload({ waitUntil: "load" }).catch(e => info.offlineReloadErr = e.message);
    await page.waitForTimeout(800);
    info.offlineReloadTiles = await page.evaluate(() => document.querySelectorAll("#grid .tile").length).catch(() => -1);
  }
  if (opts.shot) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: V2 + "/screenshots/" + opts.shot + "-top.png" });
    if (opts.full) await page.screenshot({ path: V2 + "/screenshots/" + opts.shot + "-full.png", fullPage: true });
  }
  res[name] = { ...info, externalBlocked: [...new Set(ext)], nonLocalRequests: [...new Set(reqs.filter(u => !/^(file:|data:|http:\/\/127\.0\.0\.1)/.test(u)))], consoleErrors: errs };
  await ctx.close();
}
const file = "file://" + V2 + "/what-broke-offline.html";
await run("offline_file_desktop", file, { vp: { width: 1366, height: 900 }, offline: true, block: true, filter: "R:Asia", tip: true, shot: "offline-desktop", full: true });
await run("offline_file_mobile", file, { vp: { width: 390, height: 844 }, dpr: 2, mobile: true, offline: true, block: true, filter: "C:IN", shot: "offline-mobile", full: true });
await run("hosted_local", "http://127.0.0.1:8765/index.html", { vp: { width: 1366, height: 900 }, sw: true, wait: 2500, filter: "R:Americas", shot: "hosted-desktop" });
await run("hosted_mobile", "http://127.0.0.1:8765/index.html", { vp: { width: 390, height: 844 }, dpr: 2, mobile: true, wait: 2000, shot: "hosted-mobile" });
await browser.close();
fs.writeFileSync(V2 + "/tools/test-result.json", JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
