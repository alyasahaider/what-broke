#!/usr/bin/env node
// Builds index.html (hosted site) and what-broke-offline.html (single offline file).
// No dependencies. Run: node tools/build.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const SC = "<" + "/script>";
// safe to drop inside a <script> tag
const js = v => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const content = JSON.parse(rd("src/content.json"));
const map = JSON.parse(rd("src/map.json"));
let status = null;
try { status = JSON.parse(rd("data/status.json")); } catch { console.warn("no data/status.json yet; building without live data"); }

// sanity checks so a typo in content.json fails loudly
const errs = [];
for (const e of content.events) {
  for (const k of e.src) if (!content.sources[k]) errs.push("event " + e.id + ": unknown source " + k);
  for (const c of e.countries) if (c !== "WORLD" && !content.countries[c]) errs.push("event " + e.id + ": unknown country " + c);
}
for (const t of content.services) {
  if (t.src && !content.sources[t.src]) errs.push("service " + t.id + ": unknown source " + t.src);
  for (const c of t.countries || []) if (!content.countries[c]) errs.push("service " + t.id + ": unknown country " + c);
  if (!t.tip) errs.push("service " + t.id + ": missing tip");
}
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }

const tpl = rd("src/template.html").split("<\\/script>").join(SC);
const css = rd("src/base.css") + "\n" + rd("src/extra.css");
const make = mode => tpl
  .replace("/*__CSS__*/", () => css)
  .replace("/*__CONTENT__*/null", () => js(content))
  .replace("/*__STATUS__*/null", () => js(status))
  .replace("/*__MAP__*/null", () => js(map))
  .replace("/*__MODE__*/", mode);

for (const [file, mode] of [["index.html", "hosted"], ["what-broke-offline.html", "file"]]) {
  const out = make(mode);
  if (out.includes("/*__")) { console.error("placeholder left in " + file); process.exit(1); }
  fs.writeFileSync(path.join(ROOT, file), out);
  console.log(file + ": " + Math.round(out.length / 1024) + " KB");
}
