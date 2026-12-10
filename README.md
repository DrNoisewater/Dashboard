# Noisewater Labs HQ

A one-page dashboard for every Noisewater Labs project and GitHub repo, laid out like a periodic table. Each tile is a project, and its water level shows its stage: Idea, Planning, Building, Testing, Shipped (or Shelved).

## Run it

It's a single static file with no build step and no dependencies:

- Open `index.html` in a browser
- Serve the folder: `npx serve .` or `python -m http.server`
- Host it free with GitHub Pages: Settings → Pages → Deploy from branch → `main` / root

Outside requests: Google Fonts (falls back to system fonts) and the public GitHub API.

## What's on it

- **Stage counters**: tap one to filter by stage, tap again to clear
- **Recently pushed** and **Repos by language**, from GitHub
- **New on GitHub**: public repos that aren't on the board yet show up here; tap one to add it
- **Group chips, search** (`/`) and **Arrange by** (group, stage, recent, A–Z)
- **Tap a tile** to change its stage, set the next step, link repos, add a link and notes, pin it to Focus, or remove it
- **Previews**: the detail panel shows a live, playable preview for projects on GitHub Pages, and screenshots for the rest. Paste one (Win+Shift+S, then Ctrl+V), drop an image or pick a file; up to 6 per project, saved in this browser. To make a screenshot show on every device, commit it as `shots/<project id>.png` (or `.jpg` / `.webp`), e.g. `shots/stagehand.png`.
- **+ New project** (`N`) and a light/dark/auto theme switch

## GitHub sync

On load the page fetches `api.github.com/users/DrNoisewater/repos` (no token, so public repos only) and caches it for 15 minutes; the header pill shows the sync state and refreshes on tap. Private repos keep the details in the `REPOS` table in `index.html`. If GitHub can't be reached, or the 60-requests-an-hour limit is hit, the saved details are shown.

## Data

- Edits are saved in the browser's `localStorage` under `nw-hq-v2`, so each browser or device keeps its own copy. A board saved by the old version (`nw-hq-v1`) is carried over, with the new projects added.
- **Back up or move your board** (at the bottom) copies the board as JSON to paste into another device
- The starting board is the `SEED` array in `index.html`. Edit it to change what a fresh browser or "Reset to starting board" loads.

```js
{ id: 'stagehand', sym: 'Sh', name: 'Stagehand', cat: 'desk',   // desk | games | tools | hw | classics
  stage: 4,                                                        // 0 Idea … 4 Shipped, -1 Shelved
  repos: ['Stagehand', 'Stagehand-Experimental'],                  // GitHub repo names
  tag: 'One-liner', facts: ['…'], next: 'Next step', link: 'https://…', notes: '', touched: '2026-11-15' }
```
