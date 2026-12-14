
const H = { "user-agent": "what-broke-status-bot/1.0", accept: "application/json" };
const sp = { cloudflare:"https://www.cloudflarestatus.com", github:"https://www.githubstatus.com", discord:"https://discordstatus.com", openai:"https://status.openai.com", anthropic:"https://status.claude.com", zoom:"https://status.zoom.us", reddit:"https://www.redditstatus.com", shopify:"https://www.shopifystatus.com", dropbox:"https://status.dropbox.com", twitch:"https://status.twitch.tv", epic:"https://status.epicgames.com", coinbase:"https://status.coinbase.com", linkedin:"https://www.linkedin-status.com", pinterest:"https://status.pinterest.com", canva:"https://www.canvastatus.com", atlassian:"https://status.atlassian.com", vercel:"https://www.vercel-status.com", figma:"https://status.figma.com", mistral:"https://status.mistral.ai", duolingo:"https://status.duolingo.com" };
const since = Date.parse("2026-11-01T00:00:00Z");
for (const [k, b] of Object.entries(sp)) {
  try { const j = await (await fetch(b + "/api/v2/incidents.json", { headers: H })).json();
    const inc = (j.incidents || []).filter(i => Date.parse(i.created_at) >= since && ["major","critical"].includes(i.impact));
    console.log(k, "major/critical since Nov1:", inc.length, inc.slice(0,6).map(i => i.created_at.slice(0,16) + " [" + i.impact + "] " + i.name + " -> " + (i.resolved_at||"open").slice(0,16) + " " + i.shortlink).join(" || "));
  } catch (e) { console.log(k, "ERR", e.message); }
}
const gw = await (await fetch("https://www.google.com/appsstatus/dashboard/incidents.json", { headers: H })).json();
console.log("GWS in window:", gw.filter(i => Date.parse(i.begin) >= since).map(i => i.begin.slice(0,16) + " sev=" + i.severity + " " + (i.affected_products||[]).map(p=>p.title).join("/") + " :: " + (i.external_desc||"").replace(/\*\*[^*]+\*\*/g,"").replace(/\s+/g," ").slice(0,140) + " end=" + (i.end||"open")).join("\n"));
const ap = await (await fetch("https://www.apple.com/support/systemstatus/data/system_status_en_US.js")).text();
const apj = JSON.parse(ap.replace(/^[^{]*/, "").replace(/\);?\s*$/, ""));
console.log("APPLE events:", apj.services.flatMap(s => s.events.map(e => s.serviceName + " " + e.startDate + "->" + e.endDate + " " + e.eventStatus + " " + e.usersAffected)).join("\n"));
const aws = await (await fetch("https://status.aws.amazon.com/rss/all.rss")).text();
const items = [...aws.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => ({ t: (m[1].match(/<title><!\[CDATA\[(.*?)\]\]>/)||[])[1], d: (m[1].match(/<pubDate>(.*?)<\/pubDate>/)||[])[1], g: (m[1].match(/<guid[^>]*>(.*?)<\/guid>/)||[])[1] }));
console.log("AWS items since Nov:", items.filter(i => Date.parse(i.d) >= since).map(i => i.d + " " + i.t + " " + i.g).join("\n"));
