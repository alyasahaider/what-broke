
const sp = {
 cloudflare:"https://www.cloudflarestatus.com", github:"https://www.githubstatus.com", discord:"https://discordstatus.com",
 openai:"https://status.openai.com", anthropic:"https://status.anthropic.com", claude:"https://status.claude.com", zoom:"https://status.zoom.us", reddit:"https://www.redditstatus.com",
 shopify:"https://www.shopifystatus.com", signal:"https://status.signal.org", x_api:"https://api.twitterstat.us", dropbox:"https://status.dropbox.com",
 twitch:"https://status.twitch.tv", epic:"https://status.epicgames.com", coinbase:"https://status.coinbase.com", kraken:"https://status.kraken.com",
 atlassian:"https://status.atlassian.com", notion:"https://status.notion.so", figma:"https://status.figma.com", canva:"https://www.canvastatus.com",
 vercel:"https://www.vercel-status.com", digitalocean:"https://status.digitalocean.com", twilio:"https://status.twilio.com", paypal:"https://www.paypal-status.com",
 stripe:"https://status.stripe.com", spotify:"https://status.spotify.dev", netflix:"https://status.netflix.com", telegram:"https://status.telegram.org",
 tiktok:"https://status.tiktok.com", steam:"https://status.steampowered.com", linkedin:"https://www.linkedin-status.com", pinterest:"https://status.pinterest.com",
 duolingo:"https://status.duolingo.com", fastly:"https://www.fastlystatus.com", akamai:"https://www.akamaistatus.com", npm:"https://status.npmjs.org", gitlab:"https://status.gitlab.com",
 binance:"https://www.binance.com", roblox:"https://status.roblox.com", wise:"https://status.wise.com", revolut:"https://status.revolut.com", grab:"https://status.grab.com", uber:"https://status.uber.com",
 mistral:"https://status.mistral.ai", perplexity:"https://status.perplexity.com", huggingface:"https://status.huggingface.co", yahoo:"https://status.yahoo.com", meta:"https://metastatus.com"
};
const other = {
 slack:"https://slack-status.com/api/v2.0.0/current",
 google_ws:"https://www.google.com/appsstatus/dashboard/incidents.json",
 google_cloud:"https://status.cloud.google.com/incidents.json",
 aws_rss:"https://status.aws.amazon.com/rss/all.rss",
 aws_health:"https://health.aws.amazon.com/health/status",
 azure_rss:"https://azure.status.microsoft/en-us/status/feed/",
 apple:"https://www.apple.com/support/systemstatus/data/system_status_en_US.js",
 apple_dev:"https://www.apple.com/support/systemstatus/data/developer/system_status_en_US.js",
 psn:"https://status.playstation.com/data/statuses/region/SCEA.json",
 xbox:"https://xnotify.xboxlive.com/servicestatusv6/US/en-US",
 m365_consumer:"https://status.cloud.microsoft/api/posts/m365Consumer",
 meta_api:"https://metastatus.com/data/orgs.json",
 steam_unofficial:"https://crowbar.steamstat.us/gravity.json",
 stripe_json:"https://status.stripe.com/current/full",
 x_api_sp:"https://api.twitterstat.us/api/v2/summary.json",
};
const H = { "user-agent": "what-broke-status-bot/1.0 (+https://github.com)", accept: "application/json, text/xml, */*" };
async function get(u){ const c = new AbortController(); const t = setTimeout(()=>c.abort(), 15000);
  try { const r = await fetch(u, { headers: H, signal: c.signal, redirect: "follow" }); const b = await r.text(); return { s: r.status, ct: r.headers.get("content-type"), b, url: r.url }; } catch(e){ return { s: "ERR", b: String(e.cause?.code || e.message) }; } finally { clearTimeout(t); } }
const out = {};
await Promise.all(Object.entries(sp).map(async ([k, base]) => {
  const r = await get(base + "/api/v2/summary.json");
  let info = r.s + " ";
  try { const j = JSON.parse(r.b); info += "OK page=" + j.page?.name + " ind=" + j.status?.indicator + " comps=" + (j.components||[]).length + " inc=" + (j.incidents||[]).length; out[k] = { ok: true, url: base + "/api/v2/summary.json", name: j.page?.name }; }
  catch { info += "notjson " + (r.ct||"") + " " + r.b.slice(0, 60).replace(/\s+/g," "); out[k] = { ok: false }; }
  console.log("SP", k.padEnd(14), info);
}));
await Promise.all(Object.entries(other).map(async ([k, u]) => {
  const r = await get(u);
  console.log("OT", k.padEnd(16), r.s, (r.ct||"").slice(0,40), (r.url||"").slice(0,70), "|", (r.b||"").slice(0, 160).replace(/\s+/g, " "));
}));
const fs = await import("fs"); fs.writeFileSync(new URL("./probe-result.json", import.meta.url), JSON.stringify(out, null, 1));
