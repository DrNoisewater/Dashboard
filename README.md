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
- **Needs attention**: failing builds, open PRs and issues, projects that have gone quiet
- **Focus**: the projects you've pinned, right at the top
- **New on GitHub**: public repos that aren't on the board yet show up here; tap one to add it
- **Group chips, search** (`/`) and **Arrange by** (group, stage, recent, A–Z)
- **Recently pushed** (with the last commit and build status) and **Repos by language**, below the projects
- **Tap a tile** to change its stage, set the next step, link repos (by name, `owner/name` or a GitHub link), add a link and notes, rename it or edit its key facts, pin it to Focus, or remove it. <kbd>Ctrl</kbd>+<kbd>Enter</kbd> saves; closing with unsaved changes asks first (close again to discard)
- **Previews**: the detail panel shows a live, playable preview for projects on GitHub Pages, and screenshots for the rest. Paste one (Win+Shift+S, then Ctrl+V), drop an image or pick a file; up to 6 per project, saved in this browser. To make a screenshot show on every device, commit it as `shots/<project id>.png` (or `.jpg` / `.webp`), e.g. `shots/stagehand.png`.
- **+ New project** (`N`) and a light/dark/auto theme switch
- While the page stays open it picks up new GitHub data on its own (when you come back to the tab, and every few minutes)

## GitHub data

A scheduled job, **Collect GitHub data** (`.github/workflows/collect.yml`, which runs `scripts/collect.mjs`), checks every repo every 3 hours and writes `data.json`. It records, for each repo:

- the latest release (tag, date, downloads)
- whether the latest build (GitHub Actions run) passed or failed
- open issues and pull requests
- the last commit
- 52 weeks of commit activity

The page reads `data.json`; the pill at the top says when that data last changed. If it isn't there (for example, when you open `index.html` as a local file), the page falls back to GitHub's public API, then to the `REPOS` table saved in `index.html`.

Each data commit is itself a push to this repo, so for the dashboard's own repo the job uses the last commit a person made (its date, message, build and weekly activity). Otherwise every run would see a change and commit again. `data.json` is only committed when something real changed.

The job also moves a project's stage forward on its own: a 1.0+ release → Shipped, a 0.x release → Testing, commits in the last 30 days → Building. It never moves a project back, and never changes a stage you picked yourself. Projects that are Building or Testing but haven't had a push in 45 days show up under **Needs attention**, with failing builds, open PRs and issues. A project is only called quiet when the job can see all of its repos, so private ones need the token below.

### One-time setup

1. **Turn on Pages:** Settings → Pages → Deploy from a branch → `main` / root.
2. **Include private repos (optional).** Without this step the job uses GitHub's built-in token and sees public repos only.
   - Go to GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
   - Repository access: **All repositories**.
   - Permissions (all **Read-only**): Actions, Contents, Issues, Pull requests. Metadata is added automatically.
   - In this repo, go to Settings → Secrets and variables → Actions → New repository secret. Name it `NW_TOKEN` and paste the token.
3. Go to Actions → **Collect GitHub data** → **Run workflow** to run it right away.

Because this repo is public, `data.json` is public too. Private repos appear with their name, language, dates, release tag and build status, but without their description or commit messages (`PRIVATE: basic` in the workflow). Set it to `hide` to leave private repos out, or `full` to include everything.

## Data

- Edits are saved in the browser's `localStorage` under `nw-hq-v2`, so each browser or device keeps its own copy. Tabs open in the same browser stay in step. If the browser's storage is full (screenshots take the most room), Save says so instead of losing the edit. A board saved by the old version (`nw-hq-v1`) is carried over, with the new projects added. When projects are added to the starting board later, a saved board gets each of them once; nothing you've edited or removed is changed.
- **Back up or move your board** (at the bottom) copies the board as JSON to paste into another device
- The starting board is the `SEED` array in `index.html`. Edit it to change what a fresh browser or "Reset to starting board" loads.

```js
{ id: 'stagehand', sym: 'Sh', name: 'Stagehand', cat: 'desk',   // desk | games | tools | hw | classics
  stage: 4,                                                        // 0 Idea … 4 Shipped, -1 Shelved
  repos: ['Stagehand', 'Stagehand-Experimental'],                  // GitHub repo names
  tag: 'One-liner', facts: ['…'], next: 'Next step', link: 'https://…', notes: '', touched: '2026-11-15' }
```
