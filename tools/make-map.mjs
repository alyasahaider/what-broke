
// One-off: builds src/map.json from world-atlas (Natural Earth, public domain). Needs: npm i world-atlas topojson-client
import fs from "fs";
import { createRequire } from "module"; const topojson = createRequire(process.argv[2] + "/x.js")("topojson-client");
const topo = JSON.parse(fs.readFileSync(process.argv[2] + "/world-atlas/countries-110m.json", "utf8"));
const W = 1000, H = Math.round(1000 * 142 / 360);
const px = (lon, lat) => [(lon + 180) / 360 * W, (84 - Math.max(-58, Math.min(84, lat))) / 142 * H];
const f = n => (Math.round(n * 10) / 10).toString();
const ring = r => { let prev = null, out = [], pl = null; for (let [lo, la] of r) { if (pl !== null) { while (lo - pl > 180) lo -= 360; while (pl - lo > 180) lo += 360; } pl = lo; const [x, y] = px(lo, la); const k = f(x) + "," + f(y); if (k !== prev) { out.push(f(x) + " " + f(y)); prev = k; } } return out.length < 3 ? "" : "M" + out.join("L") + "Z"; };
const gp = g => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map(p => p.map(ring).join("")).join("");
const want = { "840":"US","124":"CA","076":"BR","600":"PY","170":"CO","604":"PE","862":"VE","332":"HT","214":"DO","756":"CH","826":"GB","804":"UA","643":"RU","031":"AZ","404":"KE","710":"ZA","384":"CI","818":"EG","788":"TN","368":"IQ","400":"JO","364":"IR","784":"AE","356":"IN","586":"PK","392":"JP","608":"PH","104":"MM","036":"AU","554":"NZ" };
const land = [], hi = {};
for (const ft of topojson.feature(topo, topo.objects.countries).features) { if (ft.id === "010") continue; const d = gp(ft.geometry); if (want[ft.id]) hi[want[ft.id]] = d; else land.push(d); }
fs.writeFileSync("src/map.json", JSON.stringify({ W, H, land: land.join(""), hi }));
console.log("ok", Object.keys(hi).length, "of", Object.keys(want).length, fs.statSync("src/map.json").size);
