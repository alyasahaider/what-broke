#!/usr/bin/env node
// What broke? — free status updater. No API keys, no dependencies. Node 18+.
// Reads public status feeds listed in scripts/feeds.json and writes data/status.json.
// Run: node scripts/update-status.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const feeds = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/feeds.json"), "utf8"));
const NOW = Date.now();
const H = 3600e3;
const UA = "what-broke-status-bot/2 (+https://github.com)";

let get = async function (url, accept = "application/json", ua = UA) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { headers: { "user-agent": ua, accept }, signal: ctl.signal, redirect: "follow" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const _get = get;
get = async (url, accept, ua) => { try { return await _get(url, accept, ua); } catch (e) { await sleep(1500); return _get(url, accept, ua); } };
const getJSON = async (u, a) => JSON.parse(await get(u, a));
const ago = ts => NOW - new Date(ts).getTime();
const tag = (xml, name) => { const m = xml.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)</" + name + ">", "i")); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim() : ""; };
const items = xml => (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []);
const strip = s => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
const ok = (label = "No problems reported") => ({ status: "ok", label });

// ---- Atlassian Statuspage (summary.json + incidents.json) ----
async function statuspage(f) {
  const sum = await getJSON(f.base + "/api/v2/summary.json");
  const open = (sum.incidents || []).filter(i => !["resolved", "postmortem", "completed"].includes(i.status));
  const rank = { critical: 3, major: 2, minor: 1, none: 0 };
  open.sort((a, b) => (rank[b.impact] || 0) - (rank[a.impact] || 0));
  const out = { page: f.base, source_name: (sum.page && sum.page.name ? sum.page.name : "Official") + " status page" };
  if (open.length) {
    const top = open[0];
    const st = top.impact === "critical" ? "down" : top.impact === "major" ? "dis" : "ok";
    return { ...out, status: st, label: (st === "ok" ? "Minor issue: " : "") + top.name, since: top.started_at || top.created_at, url: top.shortlink || f.base, incidents: open.slice(0, 3).map(i => ({ name: i.name, impact: i.impact, status: i.status })) };
  }
  // recently fixed?
  try {
    const inc = await getJSON(f.base + "/api/v2/incidents.json");
    const rec = (inc.incidents || []).find(i => ["major", "critical"].includes(i.impact) && i.resolved_at && ago(i.resolved_at) < 24 * H);
    if (rec) return { ...out, status: "rec", label: "Fixed: " + rec.name, since: rec.resolved_at, url: rec.shortlink || f.base };
  } catch {}
  const ind = sum.status && sum.status.indicator;
  if (ind === "critical") return { ...out, status: "down", label: sum.status.description };
  if (ind === "major") return { ...out, status: "dis", label: sum.status.description };
  return { ...out, ...ok(ind === "minor" ? "Small issue on some parts: " + sum.status.description : "All systems operational") };
}

const handlers = {
  statuspage,
  async slack(f) {
    const j = await getJSON(f.url);
    const real = (j.active_incidents || []).filter(i => (i.type || "").toLowerCase() !== "notice");
    const out = { page: f.page, source_name: "Slack status page" };
    if (!real.length) return { ...out, ...ok() };
    const outage = real.some(i => /outage/i.test(i.type));
    return { ...out, status: outage ? "down" : "dis", label: real[0].title, since: real[0].date_created, url: real[0].url || f.page };
  },
  async aws_rss(f) {
    const xml = await get(f.url, "application/rss+xml, text/xml");
    const out = { page: f.page, source_name: "AWS Health Dashboard" };
    for (const it of items(xml)) {
      const d = tag(it, "pubDate"), title = tag(it, "title");
      if (d && ago(d) < 12 * H) {
        if (/resolved|operating normally/i.test(title)) return { ...out, status: "rec", label: "Fixed: " + strip(title), since: d };
        return { ...out, status: "dis", label: strip(title), since: d };
      }
    }
    return { ...out, ...ok("No new posts on AWS's status feed in the last 12 hours") };
  },
  async azure_rss(f) {
    const xml = await get(f.url, "application/rss+xml, text/xml");
    const its = items(xml);
    const out = { page: f.page, source_name: "Azure status page" };
    if (!its.length) return { ...out, ...ok("No active Azure incidents") };
    return { ...out, status: "dis", label: strip(tag(its[0], "title")), since: tag(its[0], "pubDate") };
  },
  async apple(f) {
    let t = await get(f.url, "*/*", "Mozilla/5.0 (compatible; what-broke-status-bot/2)");
    t = t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1);
    const j = JSON.parse(t);
    const out = { page: f.page, source_name: "Apple System Status" };
    const open = [], recent = [];
    for (const s of j.services || []) for (const e of s.events || []) {
      const st = (e.eventStatus || "").toLowerCase();
      if (st && st !== "resolved" && st !== "completed") open.push(s.serviceName + ": " + (e.statusType || "issue"));
      else if (e.endDate && ago(e.endDate) < 24 * H && /outage/i.test(e.statusType || "")) recent.push(s.serviceName);
    }
    if (open.length) return { ...out, status: open.some(x => /outage/i.test(x)) ? "dis" : "ok", label: open.slice(0, 3).join(" · ") };
    if (recent.length) return { ...out, status: "rec", label: "Fixed: " + recent.slice(0, 3).join(", ") };
    return { ...out, ...ok() };
  },
  async m365(f) {
    const j = await getJSON(f.url);
    const arr = Array.isArray(j) ? j : (j.value || j.posts || []);
    const bad = arr.filter(p => p && p.Status && !/operational|resolved|restored/i.test(p.Status));
    const out = { page: f.page, source_name: "Microsoft 365 status page" };
    if (!bad.length) return { ...out, ...ok() };
    return { ...out, status: "dis", label: strip(bad[0].Title || bad[0].ImpactDescription || bad[0].Status) };
  },
  async psn(f) {
    const j = await getJSON(f.url);
    const out = { page: f.page, source_name: "PlayStation Network status" };
    const n = (j.countries || []).reduce((a, c) => a + (c.status || []).length + (c.services || []).reduce((b, s) => b + (s.status || []).length, 0), 0);
    return n ? { ...out, status: "dis", label: "PlayStation reports " + n + " active issue(s)" } : { ...out, ...ok() };
  },
  async xbox(f) {
    const j = await getJSON(f.url, "application/json");
    const st = j && j.Status && j.Status.Overall && j.Status.Overall.State;
    const out = { page: f.page, source_name: "Xbox status page" };
    if (!st || st === "None") return { ...out, ...ok() };
    return { ...out, status: /impacted|major/i.test(st) ? "dis" : "ok", label: "Xbox reports: " + st };
  },
  async meta_orgs(f) {
    const j = await getJSON(f.url);
    const mine = [];
    for (const org of j) if (f.match.some(m => String(org.id).toLowerCase().includes(m))) for (const s of org.services || []) mine.push({ ...s, org: org.name });
    const bad = mine.filter(s => !/no known issues|resolved/i.test(String(s.status)));
    const res = mine.filter(s => /resolved/i.test(String(s.status)));
    const out = { page: f.page, source_name: "Meta status (business tools)" };
    if (!mine.length) throw new Error("no matching Meta services");
    if (!bad.length && res.length) return { ...out, status: "rec", label: "Meta marked an issue resolved: " + res[0].name };
    if (!bad.length) return { ...out, ...ok("Meta's business status page: no known issues") };
    const major = bad.some(s => /major|outage|disruption/i.test(String(s.status)));
    return { ...out, status: major ? "dis" : "ok", label: bad[0].org + " · " + bad[0].name + ": " + String(bad[0].status) };
  },
  async google_ws(f) {
    const j = await getJSON(f.url);
    const out = { page: f.page, source_name: "Google Workspace status" };
    const mine = j.filter(i => (i.affected_products || []).some(p => f.match.includes(p.title)));
    const open = mine.find(i => !i.end);
    if (open) return { ...out, status: open.severity === "high" ? "down" : "dis", label: strip(open.external_desc), since: open.begin };
    const rec = mine.find(i => i.end && ago(i.end) < 24 * H);
    if (rec) return { ...out, status: "rec", label: "Fixed: " + strip(rec.external_desc), since: rec.end };
    return { ...out, ...ok() };
  },
  async google_cloud(f) {
    const j = await getJSON(f.url);
    const out = { page: f.page, source_name: "Google Cloud status" };
    const open = j.find(i => !i.end);
    if (open) return { ...out, status: open.severity === "high" ? "dis" : "ok", label: (open.severity === "high" ? "" : "Minor issue: ") + strip(open.external_desc), since: open.begin };
    return { ...out, ...ok() };
  }
};

async function main() {
  const services = {}, errors = {};
  const entries = Object.entries(feeds).filter(([k]) => !k.startsWith("_"));
  await Promise.all(entries.map(async ([id, f]) => {
    try {
      const r = await handlers[f.type](f);
      services[id] = { ...r, checked_at: new Date().toISOString(), feed: f.type };
    } catch (e) { errors[id] = String(e && e.message || e).slice(0, 120); }
  }));
  const outFile = path.join(ROOT, "data/status.json");
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(outFile, "utf8")); } catch {}
  // keep the last good reading for a feed that failed this time (marked stale)
  for (const id of Object.keys(errors)) if (prev.services && prev.services[id]) services[id] = { ...prev.services[id], stale: true };
  const sorted = Object.fromEntries(Object.keys(services).sort().map(k => [k, services[k]]));
  const data = { generated_at: new Date().toISOString(), services: sorted, errors };
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(data, null, 1) + "\n");
  const n = Object.keys(services).length;
  console.log("status.json: " + n + " services, " + Object.keys(errors).length + " errors");
  for (const [k, v] of Object.entries(sorted)) console.log("  " + k.padEnd(11) + (v.stale ? " (stale) " : " ") + v.status.padEnd(5) + v.label);
  for (const [k, v] of Object.entries(errors)) console.log("  ERROR " + k + ": " + v);
}
main();
