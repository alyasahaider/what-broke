# What broke?

A free website that shows which big apps, banks, airlines and countries' internet went down, in plain English. It **keeps working with no internet**.

- **index.html**: the website. When it's online it refreshes "official status page" tiles every 5 minutes from `data/status.json`.
- **what-broke-offline.html**: one file holding everything. Save it on a phone, send it over WhatsApp or AirDrop, and open it in airplane mode.
- **data/status.json**: live readings from public status pages (GitHub, Cloudflare, ChatGPT, Claude, Slack, Zoom, AWS, Azure, Microsoft 365, Gmail, Apple, PlayStation, Xbox and more). A free GitHub robot updates it every 15 minutes.

Everything here is free: GitHub Pages hosts the site and GitHub Actions does the updates. You don't need API keys, a server or a credit card.

---

## Put it online for free (about 10 minutes, no coding)

1. **Make a GitHub account** at https://github.com/signup (free).
2. **Create a repository:** click **+** (top right) → **New repository**. Name it, e.g. `what-broke`, choose **Public**, then click **Create repository**.
   (Pages and Actions are free on public repos.)
3. **Upload the files:** on the new repo page click **uploading an existing file**. Drag in **everything inside this folder**, keeping the folders (`data`, `scripts`, `src`, `tools`, `.github`), then click **Commit changes**.
   - Hidden items that start with a dot (`.github`, `.nojekyll`) can be skipped by drag-and-drop on some computers. If `.github/workflows/update-status.yml` is missing after the upload, click **Add file → Create new file**, type `.github/workflows/update-status.yml` as the name, paste in the file's contents and commit. Do the same for an empty `.nojekyll`.
   - The `screenshots` folder and `tools/probe*.mjs` / `tools/test*.mjs` are only for testing, so you can leave them out.
4. **Turn on the website:** go to **Settings → Pages**. Under *Build and deployment*, set **Source: Deploy from a branch**, **Branch: main**, **Folder: / (root)**, then **Save**. After a minute or two your site is live at `https://YOUR-NAME.github.io/what-broke/`.
5. **Turn on auto-updates:**
   - **Settings → Actions → General**: allow actions, and under *Workflow permissions* pick **Read and write permissions**, then **Save**.
   - Open the **Actions** tab. If asked, click **I understand my workflows, go ahead and enable them**.
   - Click **Update status → Run workflow** once to test it. A green tick means it worked, and `data/status.json` will show a new commit.
6. (Optional) Put your site address in `src/content.json` as `"site_url": "https://YOUR-NAME.github.io/what-broke/"`. Then a downloaded offline file that is opened while online can also pull the latest live status. Leave it empty (`""`) if you want the offline file to never touch the network.

### Good to know
- GitHub runs scheduled jobs on a "best effort" basis, so they can be 5–20 minutes late at busy times.
- **GitHub pauses scheduled jobs after 60 days with no activity in the repo.** If updates stop, open the Actions tab and re-enable the workflow, or make any small edit.
- Each update that changes something makes a small commit and a Pages rebuild. Pages allows about 10 builds an hour, and the 15-minute schedule stays under that. Don't set it faster than every 10 minutes.
- If a status page is unreachable during an update, the last good reading is kept and marked as stale. Readings older than 3 hours stop overriding the hand-checked status.

---

## Edit or add things

All the words on the page live in **`src/content.json`**. You can edit it on GitHub: open the file, click the pencil, make your change, then **Commit changes**. The robot rebuilds the pages automatically (that's the `push` trigger in the workflow).

**Change a service's status or text**: find it under `"services"`:

```json
{ "id": "kotak", "n": "Kotak Mahindra Bank", "a": "Ko", "c": "#d3202b", "group": "regional", "countries": ["IN"],
  "st": "down", "line": "App, net banking, UPI and ATMs failing...", "stype": "news", "src": "theweek",
  "tip": "Use a different bank's UPI app or card, or cash..." }
```

- `st`: `down`, `dis` (disrupted), `rec` (fixed), `unc` (unclear) or `ok`.
- `stype` (source type badge): `official`, `news`, `network`, `users`, `rights` or `none`.
- `src`: a key from `"sources"`. Add the source there first as `"key": ["Title", "https://link"]`.
- `group`: `global` for the main grid, or `regional` (then add `countries` using codes from `"countries"`).
- `a` is the 1–3 letter badge and `c` its colour.

**Add an event** to `"events"`. `start` (YYYY-MM-DD) sets the order. `kind` is `service`, `network` or `shutdown`. `st` is `rec`, `down`, `unc` or `ongoing`. `countries` can include `"WORLD"`. Every event needs at least one `src`.

**Add a country** to `"countries"` as `"XX": ["Name", ["Region"], [lon, lat]]`. The `[lon, lat]` part draws a dot. Countries that are already outlined on the map are listed in `src/map.json`. A new outline needs `node tools/make-map.mjs <node_modules>` with `world-atlas` and `topojson-client` installed. Otherwise give a dot position.

**Give a service a live feed:** add it to `scripts/feeds.json` using the same `id` as in content.json. Most company status pages ending in `/api/v2/summary.json` work with `{ "type": "statuspage", "base": "https://status.example.com" }`.

**Update the "stories checked" time** with `snapshot_utc` in content.json, whenever you re-check the hand-written stories.

### Run it on your own computer (optional)
Install Node.js 18+ and run:
```
node scripts/update-status.mjs   # fetch live status → data/status.json
node tools/build.mjs             # rebuild index.html and what-broke-offline.html
python3 -m http.server 8000      # then open http://localhost:8000
```

## Where the data comes from
- **Official status pages:** read automatically by `scripts/update-status.mjs`.
- **News reports** (Reuters, CNN, BBC, The Week and others), **network data** (Cloudflare Radar, IODA), **user reports** (Downdetector, GeoBlackout) and **rights trackers** (PrivacyAffairs, SFLC.in, Access Now #KeepItOn) are checked by hand. Each is linked on the page.
- Map: Natural Earth via `world-atlas` (public domain).

Not affiliated with any company named here. Names are used only to identify services.
