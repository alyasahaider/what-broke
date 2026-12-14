
const H = { "user-agent": "what-broke-status-bot/1.0" };
const j = async u => { const r = await fetch(u, { headers: H }); return r.text(); };
const orgs = JSON.parse(await j("https://metastatus.com/data/orgs.json"));
console.log("META orgs:", orgs.map(o => o.id + ":" + (o.rss_file_paths||[]).join("|")).join(" ; ").slice(0, 1500));
console.log("META keys sample:", JSON.stringify(orgs[0]).slice(0, 500));
for (const f of ["outage-events-feed-whatsapp.rss","outage-events-feed-instagram.rss","outage-events-feed-facebook.rss"]) {
  try { const t = await j("https://metastatus.com/" + f); console.log("META", f, t.length, t.slice(0, 900).replace(/\s+/g, " ")); } catch(e) { console.log("META", f, "ERR", e.message); }
}
const m = JSON.parse(await j("https://status.cloud.microsoft/api/posts/m365Consumer"));
console.log("M365", m.length, JSON.stringify(m[0]).slice(0, 700));
const ap = await j("https://www.apple.com/support/systemstatus/data/system_status_en_US.js");
const apj = JSON.parse(ap.replace(/^[^{]*/, "").replace(/\);?\s*$/, ""));
console.log("APPLE services", apj.services.length, "with events:", JSON.stringify(apj.services.filter(s => s.events.length).slice(0,2)).slice(0, 800));
const ps = JSON.parse(await j("https://status.playstation.com/data/statuses/region/SCEA.json"));
console.log("PSN", JSON.stringify(ps).slice(0, 600));
const xb = JSON.parse(await j("https://xnotify.xboxlive.com/servicestatusv6/US/en-US"));
console.log("XBOX", JSON.stringify(xb).slice(0, 600));
const gw = JSON.parse(await j("https://www.google.com/appsstatus/dashboard/incidents.json"));
console.log("GWS", gw.length, JSON.stringify(gw.slice(0,2).map(i => ({ b: i.begin, e: i.end, d: i.external_desc, sev: i.severity, st: i.status_impact, prods: (i.affected_products||[]).map(p=>p.title) }))));
const aws = await j("https://status.aws.amazon.com/rss/all.rss");
console.log("AWS items", (aws.match(/<item>/g)||[]).length, aws.slice(aws.indexOf("<item>"), aws.indexOf("<item>") + 600).replace(/\s+/g, " "));
const az = await j("https://azure.status.microsoft/en-us/status/feed/");
console.log("AZURE items", (az.match(/<item>/g)||[]).length, az.slice(0, 900).replace(/\s+/g, " "));
const sl = JSON.parse(await j("https://slack-status.com/api/v2.0.0/current"));
console.log("SLACK", JSON.stringify(sl).slice(0, 500));
for (const u of ["https://www.cloudflarestatus.com","https://status.openai.com","https://www.githubstatus.com"]) {
  const s = JSON.parse(await j(u + "/api/v2/summary.json"));
  console.log("SP", u, s.status.indicator, s.status.description, "|", s.incidents.map(i => i.name + " [" + i.impact + "/" + i.status + "]").join(" ; "));
}
