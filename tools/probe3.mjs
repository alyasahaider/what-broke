
const H = { "user-agent": "what-broke-status-bot/1.0", accept: "application/json, text/xml, */*" };
const j = async u => { const r = await fetch(u, { headers: H }); return r.text(); };
const xb = JSON.parse(await j("https://xnotify.xboxlive.com/servicestatusv6/US/en-US"));
console.log("XBOX", JSON.stringify(xb.Status), Object.keys(xb));
const gw = JSON.parse(await j("https://www.google.com/appsstatus/dashboard/incidents.json"));
console.log("GWS", gw.length, JSON.stringify(gw.slice(0,3).map(i => ({ b: i.begin, e: i.end, d: i.external_desc, sev: i.severity, st: i.status_impact, prods: (i.affected_products||[]).map(p=>p.title) }))));
const gc = JSON.parse(await j("https://status.cloud.google.com/incidents.json"));
console.log("GCP", gc.length, JSON.stringify(gc.slice(0,2).map(i => ({ b: i.begin, e: i.end, d: i.external_desc, sev: i.severity }))));
const aws = await j("https://status.aws.amazon.com/rss/all.rss");
console.log("AWS items", (aws.match(/<item>/g)||[]).length, aws.slice(aws.indexOf("<item>"), aws.indexOf("<item>") + 500).replace(/\s+/g, " "));
const az = await j("https://azure.status.microsoft/en-us/status/feed/");
console.log("AZURE items", (az.match(/<item>/g)||[]).length, az.slice(az.indexOf("<item>"), az.indexOf("<item>")+600).replace(/\s+/g, " "));
const sl = JSON.parse(await j("https://slack-status.com/api/v2.0.0/current"));
console.log("SLACK", JSON.stringify(sl).slice(0, 400));
for (const u of ["https://www.cloudflarestatus.com","https://status.openai.com","https://www.githubstatus.com","https://status.anthropic.com"]) {
  const s = JSON.parse(await j(u + "/api/v2/summary.json"));
  console.log("SP", u, s.status.indicator, s.status.description, "|", s.incidents.map(i => i.name + " [" + i.impact + "/" + i.status + "]").join(" ; ").slice(0,300));
}
const ps = JSON.parse(await j("https://status.playstation.com/data/statuses/region/SCEA.json"));
console.log("PSN top status", JSON.stringify(ps.status), "countries", ps.countries.length, "US status", JSON.stringify(ps.countries[0].status).slice(0,200));
